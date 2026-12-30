// Horn OK Pune: who wants to go where, what they are carrying, and how well the ride is going.
// Pure logic, no rendering. Trip.update() is fed the car once per physics step.
import { SURFACE } from './car.js';
import { clamp, clamp01, damp } from './util.js';
import { roads, waterAt } from './worlddef.js';

// --- places ------------------------------------------------------------------------------------------
// Real spots in Pune, put on the map with the same projection as the coast and rivers (tools/make-map.py)
// and then moved to the nearest clear bit of kerb.
const KX = (111320 * Math.cos((18.643 * Math.PI) / 180)) / 32, KZ = 110700 / 32;
export const project = (lat, lon) => [(lon - 74.243) * KX, (18.643 - lat) * KZ];

/** Where the fort gate stands: the nearest open ground to the real one. */
export const WADA = [-1262, 512];
const SPOTS = [
  ['wada', 'Shaniwar Wada', ...WADA], ['station', 'Pune Station', 18.5286, 73.8743], ['swargate', 'Swargate', 18.5018, 73.8636],
  ['fc', 'FC Road', 18.5236, 73.841], ['camp', 'MG Road, Camp', 18.5158, 73.8797], ['kothrud', 'Kothrud', 18.5074, 73.8077],
  ['aundh', 'Aundh', 18.558, 73.8075], ['vimannagar', 'Viman Nagar', 18.5679, 73.9143], ['koregaon', 'Koregaon Park', 18.5362, 73.894],
  ['hadapsar', 'Hadapsar', 18.5089, 73.926], ['kharadi', 'Kharadi', 18.5515, 73.9345], ['katraj', 'Katraj', 18.4529, 73.8655], ['sadashiv', 'Sadashiv Peth', 18.5085, 73.848],
];

function kerb(x, z, used) {
  let best = null, bd = Infinity;
  for (const r of roads) {
    if (r.kind !== 'street' || r.surface !== 'asphalt') continue;
    const p = r.path;
    for (let i = 8; i < p.n - 8; i++) {
      const d = Math.hypot(p.X[i] - x, p.Z[i] - z);
      if (d >= bd || Math.abs(p.K[i]) > 0.012 || used.some((u) => Math.hypot(u.x - p.X[i], u.z - p.Z[i]) < 46)) continue;
      if (r.onBridge[i] || waterAt(p.X[i], p.Z[i], {}).edge < 20) continue;
      // Not in a junction: no other road within reach.
      if (roads.some((q) => q !== r && q.path.X.some((X, j) => Math.abs(X - p.X[i]) < 19 && Math.abs(q.path.Z[j] - p.Z[i]) < 19))) continue;
      bd = d; best = { r, i };
    }
  }
  return best;
}

/** Places to stop. x, z is the kerbside spot for the car; wx, wz is on the pavement beside it. */
export const STOPS = (() => {
  const out = [];
  for (const [id, name, lat, lon] of SPOTS) {
    const [x, z] = id === 'wada' ? WADA : project(lat, lon), k = kerb(x, z, out);
    if (!k) throw new Error(`No kerb near ${name}`);
    const p = k.r.path, s = k.i * p.ds, at = (l) => [p.X[k.i] + p.TZ[k.i] * l, p.Z[k.i] - p.TX[k.i] * l];
    const [cx, cz] = at(p.hw * 0.5), [wx, wz] = at(p.hw + 1.5);
    out.push({ id, name, type: 'stop', road: k.r.id, s, x: cx, z: cz, wx, wz, h: Math.atan2(p.TX[k.i], p.TZ[k.i]), r: 7, real: [x, z] });
  }
  return out;
})();
export const STOP = Object.fromEntries(STOPS.map((s) => [s.id, s]));

// --- passengers --------------------------------------------------------------------------------------
/*
 * Passenger numbers
 *   time   how many times the expected ride they can stand before patience runs out by itself
 *   sway   cornering and braking, m/s², that they put up with
 *   upset  patience lost per second for each m/s² over that
 *   hit    patience lost in a full-speed crash
 *   fast   km/h above which they get nervous (0 = never)
 *   thrill patience won back by near misses and slides
 */
export const PEOPLE = {
  student: {
    name: 'Omkar', who: 'Late student', look: 'student', wants: 'Fast!', color: '#4aa3ff',
    time: 1.75, sway: 99, upset: 0, hit: 9, fast: 0, thrill: 5, horn: 0,
    say: {
      hail: 'Exam in ten minutes! Jaaycha ka?', start: 'Chala, lavkar! Fast!', near: ['Ek number, dada!', 'So close!', 'Best driver in Pune!'], slide: ['Wooohoo!', 'Do that again!'],
      hit: ['Arre! My notes!', 'Never mind, keep going!'], slow: ['Dada, my grandmother walks faster.', 'Is this the scenic route?'], low: 'I will fail. I will actually fail.', horn: ['Louder!'],
      3: 'Made it! You are a legend.', 2: 'Just in time. Thanks, dada!', 1: 'The exam has started…', 0: 'Forget it, I will run!',
    },
  },
  aaji: {
    name: 'Sushila Aaji', who: 'Everybody\'s grandmother', look: 'aaji', wants: 'Smooth and slow', color: '#7fd06a',
    time: 7, sway: 4.4, upset: 4, hit: 34, fast: 62, thrill: 0, horn: 3,
    say: {
      hail: 'Beta, will you drive nicely?', start: 'Savkash, hā. No hurry at all.', sway: ['Savkash!', 'Aga bai! My bangles!', 'Is this a rickshaw or a swing?'], bump: ['Oof! My back!', 'Did you find every pothole?'],
      hit: ['Are bapre!', 'Who gave you a licence?'], fast: ['Is something chasing us?', 'Slowly, beta, slowly!'], low: 'I am telling your mother.', horn: ['Why the noise? Nobody is deaf.'], calm: ['Now this is driving.', 'Such a good boy.'],
      3: 'Very nice! Here, take a laddu.', 2: 'Fine, fine. Eat something, you look thin.', 1: 'Next time I take the bus.', 0: 'Stop! I will walk!',
    },
  },
  office: {
    name: 'Mr. Kulkarni', who: 'On an important call', look: 'office', wants: 'Quick but quiet', color: '#ffb03a',
    time: 2.5, sway: 7, upset: 3.5, hit: 20, fast: 0, thrill: 0, horn: 7,
    say: {
      hail: 'Yes, yes, I am nearly there… Jaaycha ka?', start: 'Two minutes away, boss. (Drive!)', sway: ['Sorry sir, it is the network.', 'I dropped my phone!'], bump: ['That noise? Construction, sir.'],
      hit: ['No sir, that was not a crash.', 'Careful! This is my good shirt!'], slow: ['They have started without me.'], near: ['I saw nothing.'], low: 'I am emailing the taxi union.', horn: ['Shh! I am on a call!'],
      3: 'On time! Keep the change.', 2: 'Hmm. Acceptable.', 1: 'My boss heard everything.', 0: 'Enough! I will book an app cab.',
    },
  },
};

// --- cargo -------------------------------------------------------------------------------------------
/*
 * Cargo numbers
 *   rim   how far the liquid may swing before it goes over the side (0 = not a liquid)
 *   sway  m/s² of cornering and braking it does not mind
 *   shake damage per second for a rough road
 *   hit   damage in a full-speed crash
 *   cool  condition won back per second while the ride is calm
 */
export const CARGO = {
  misal: { name: 'Hot misal', meter: 'Misal left', who: 'Kaku\'s misal stall', look: 'cook', wants: 'No hard corners: it sloshes', color: '#ff6a3a', rim: 0.27, spill: 100, sway: 99, upset: 0, shake: 1.6, hit: 26, cool: 0,
    say: { hail: 'Forty plates of misal. Full to the top!', start: 'Take the corners gently!', sway: ['The rassa is going over!', 'Splash!', 'My shirt! My misal!'], bump: ['Slosh, slosh…'], hit: ['There goes the farsan!'], low: 'Is there any misal left?',
      3: 'Every drop! Have a plate, extra spicy.', 2: 'A bit spilt. Add more pav.', 1: 'That is dry bhaji now.', 0: 'You have delivered an empty pot.' } },
  idol: { name: 'Ganpati idol', meter: 'Idol safe', who: 'Tambe the sculptor', look: 'artist', wants: 'No bumps: mind cobbles and kerbs', color: '#ffc83d', rim: 0, spill: 0, sway: 4.9, upset: 3.6, shake: 9, hit: 46, cool: 0,
    say: { hail: 'Three months of work. Please, no bumps.', start: 'Bappa is on board. Savkash!', sway: ['Hold him steady!', 'The garland is slipping!'], bump: ['Not over the bumps!', 'Go round it!'], hit: ['Careful with Bappa!'], low: 'I can hardly look.',
      3: 'Perfect! Ganpati Bappa Morya!', 2: 'A small touch-up and he is ready.', 1: 'I will be painting all night.', 0: 'He needs to go back to the workshop.' } },
  crackers: { name: 'Diwali firecrackers', meter: 'Calm', who: 'Fataka shop', look: 'shop', wants: 'Jolts light the fuse. Calm driving cools it', color: '#ff4b2b', rim: 0, spill: 0, sway: 3.7, upset: 11, shake: 7, hit: 62, cool: 5, boom: true,
    say: { hail: 'Ten thousand rockets. What could go wrong?', start: 'Do not shake them. Really.', sway: ['What is that hissing?', 'Easy! EASY!'], bump: ['Something is ticking!'], hit: ['Why is it glowing?!'], low: 'It is going to blow! Slow down!', calm: ['Good, it is cooling down.'],
      3: 'Not one spark! Happy Diwali!', 2: 'A little smoky, but fine.', 1: 'Why are they warm?', 0: 'I told you. Savkash.' } },
  kadhi: { name: 'Pot of kadhi', meter: 'Kadhi left', look: 'aaji', wants: 'Do not spill it', color: '#ffe08a', rim: 0.44, spill: 55, sway: 99, upset: 0, shake: 1, hit: 24, cool: 0,
    say: { sway: ['Mr. Kulkarni, hold the lid!', 'Kadhi on the seat!'], bump: ['Mind my kadhi!'], hit: ['My kadhi!'], low: 'Now it is only a spoonful.', 0: 'My poor kadhi.' } },
};

/** The jobs of a shift. The first group is offered together; the mixed trip closes a people shift. */
export const JOBS = {
  people: [
    { id: 'student', person: 'student', from: 'fc', to: ['vimannagar', 'hadapsar', 'katraj'], base: 60 },
    { id: 'aaji', person: 'aaji', from: 'sadashiv', to: ['aundh', 'kharadi', 'hadapsar'], base: 70 },
    { id: 'office', person: 'office', from: 'station', to: ['kothrud', 'aundh', 'katraj'], base: 70 },
    { id: 'mixed', person: 'office', cargo: 'kadhi', last: true, title: 'Shared ride', from: 'swargate', to: ['vimannagar', 'aundh', 'kothrud'], base: 120,
      hail: 'Mr. Kulkarni is late, and Aaji has a full pot of kadhi. They will share.', wants: 'Quick for him, gentle for the kadhi' },
  ],
  cargo: [
    { id: 'misal', cargo: 'misal', from: 'sadashiv', to: ['vimannagar', 'hadapsar', 'aundh'], base: 160 },
    { id: 'idol', cargo: 'idol', from: 'swargate', to: ['aundh', 'vimannagar', 'kothrud'], base: 220 },
    { id: 'crackers', cargo: 'crackers', from: 'wada', to: ['kharadi', 'aundh', 'vimannagar'], base: 260 },
  ],
};
export const jobTitle = (j) => j.title || (j.person ? PEOPLE[j.person].name : CARGO[j.cargo].name);
export const jobColor = (j) => (j.cargo && !j.person ? CARGO[j.cargo] : j.cargo ? CARGO[j.cargo] : PEOPLE[j.person]).color;
export const jobWants = (j) => j.wants || (j.person ? PEOPLE[j.person] : CARGO[j.cargo]).wants;
export const jobHail = (j) => j.hail || (j.person ? PEOPLE[j.person] : CARGO[j.cargo]).say.hail;

/** Seconds a good, unhurried driver needs. */
export const parTime = (dist, truck = false) => 8 + dist / (truck ? 9 : 11.5);

const pick = (v) => (Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v);

export class Trip {
  /** @param dist length of the route in metres */
  constructor(job, dist) {
    this.job = job; this.dist = dist;
    this.p = job.person ? PEOPLE[job.person] : null;
    this.c = job.cargo ? CARGO[job.cargo] : null;
    this.par = parTime(dist, !this.p);
    this.t = 0;
    this.patience = 100; this.load = 100;
    this.sx = this.sz = this.wx = this.wz = 0; // where the liquid has swung to, and how fast
    this.over = null; // 'quit' | 'ruined' | 'boom'
    this.style = 0; // rupees earned by showing off
    this.horns = 0;
    this.quiet = 0; this.calm = 0; this.lowSaid = false; this.said = {};
    this.lines = []; // things to say, taken by the display
    this.say('start', true);
  }

  /** The two halves of a mixed trip both comment; the cargo's owner speaks for the cargo. */
  say(key, now = false) {
    if (!now && this.quiet > 0) return false;
    const src = [this.p, this.c].filter((q) => q?.say[key]);
    if (!src.length) return false;
    const q = src[Math.floor(Math.random() * src.length)];
    this.lines.push({ who: q === this.c && this.p ? 'Sushila Aaji' : q.who && !this.p ? q.who : q.name, text: pick(q.say[key]) });
    this.quiet = 3.6;
    return true;
  }

  /** How shaky the ride is right now: rough road under turning wheels. 0 = smooth, 1 = off road at speed. */
  static shake(car) {
    const s = SURFACE[car.surface] || SURFACE.asphalt;
    return car.gap > 0 ? 0 : clamp01((s.rough - 0.002) / 0.024) * clamp01((car.speed - 2.5) / 11);
  }

  update(dt, car) {
    if (this.over) return;
    const { p, c } = this;
    this.t += dt; this.quiet = Math.max(0, this.quiet - dt);
    this.horns = Math.max(0, this.horns - dt * 0.35);
    // What people feel is the push that lasts, not one twitch.
    this.push = damp(this.push || 0, Math.hypot(car.ax, car.ay), 6, dt);
    const force = this.push, shake = Trip.shake(car), kmh = car.speed * 3.6;
    this.force = force; this.shaking = shake;
    this.calm = force < 2.6 && shake < 0.12 ? this.calm + dt : 0;

    if (p) {
      let d = 100 / (this.par * p.time);
      if (p.thrill && kmh > 58) d *= 0.55; // flying along feels like getting there
      if (force > p.sway) { d += (force - p.sway) * p.upset; if (force > p.sway + 1.2) this.say('sway'); }
      if (p.fast && kmh > p.fast) { d += 3 + (kmh - p.fast) * 0.2; this.say('fast'); }
      if (shake > 0.25 && p.upset) { d += shake * p.upset * 0.8; this.say('bump'); }
      if (p.thrill && Math.abs(car.slip) > 0.3 && kmh > 30) { d -= p.thrill * 1.6; this.style += 6 * dt; this.say('slide'); }
      if (p.fast && this.calm > 5 && kmh > 12) { d -= 1.6; if (this.calm > 9 && this.calm < 9.1) this.say('calm'); }
      if (kmh < 9 && this.t > 8) this.idle = (this.idle || 0) + dt; else this.idle = 0;
      if (this.idle > 5) this.say('slow');
      this.patience = clamp(this.patience - d * dt, 0, 100);
      if (this.patience <= 0) this.over = 'quit';
    }
    if (c) {
      let d = shake * c.shake;
      if (shake > 0.25) this.say('bump');
      if (c.rim) {
        // The liquid swings like a pendulum: it lags behind the car and overshoots.
        const n = 4, h = dt / n, k = 20, f = 2.6;
        for (let i = 0; i < n; i++) {
          this.wx += (-car.ay - k * this.sx - f * this.wx) * h; this.wz += (-car.ax - k * this.sz - f * this.wz) * h;
          this.sx += this.wx * h; this.sz += this.wz * h;
        }
        // A fuller pot spills sooner.
        const over = Math.hypot(this.sx, this.sz) - c.rim * (1 + (100 - this.load) * 0.006);
        this.spilling = over > 0;
        if (over > 0) { d += c.spill * over * (0.35 + this.load / 150); if (over > 0.03) this.say('sway'); }
      } else if (force > c.sway) { d += (force - c.sway) * c.upset; if (force > c.sway + 0.8) this.say('sway'); }
      if (c.cool && this.calm > 0.6) { d -= c.cool; if (this.calm > 4 && this.calm < 4.05 && this.load < 80) this.say('calm'); }
      this.load = clamp(this.load - d * dt, 0, 100);
      if (this.load <= 0) this.over = c.boom ? 'boom' : 'ruined';
    }
    if (!this.lowSaid && Math.min(p ? this.patience : 100, c ? this.load : 100) < 28) { this.lowSaid = true; this.say('low', true); }
    if (this.over) this.say(0, true);
  }

  /** A crash. power is 0 to 1. */
  hit(power) {
    if (this.over || power < 0.04) return;
    // One knock counts once, even if the car then scrapes along the wall.
    if (this.t - (this.knock ?? -9) < 1.2) return;
    this.knock = this.t;
    const k = clamp01(0.06 + power * 1.15);
    if (this.p) this.patience = Math.max(0, this.patience - this.p.hit * k);
    if (this.c) this.load = Math.max(0, this.load - this.c.hit * k);
    this.calm = 0;
    this.say('hit', power > 0.3);
  }
  nearMiss() {
    if (this.over || !this.p) return 0;
    this.say('near');
    if (!this.p.thrill) return 0;
    this.patience = Math.min(100, this.patience + this.p.thrill);
    this.style += 10;
    return 10;
  }
  /** One toot is manners, a tune is a nuisance. */
  horn() {
    if (this.over || !this.p) return;
    this.horns++;
    if (this.p.horn && this.horns > 2) { this.patience = Math.max(0, this.patience - this.p.horn); this.say('horn'); } else if (!this.p.horn && this.horns > 2) this.say('horn');
  }

  get score() { return this.p && this.c ? Math.min(this.patience, this.load) : this.p ? this.patience : this.load; }
  get stars() {
    if (this.over) return 0;
    const grade = (v, a, b) => (v >= a ? 3 : v >= b ? 2 : 1);
    // Patience runs down with time even on a perfect ride, so it is judged more kindly than the load.
    return Math.min(this.p ? (this.p.fast ? grade(this.patience, 72, 40) : grade(this.patience, 48, 22)) : 3, this.c ? grade(this.load, 80, 48) : 3);
  }
  /** Share of the quick-delivery bonus still to be had: cargo is not on a clock, but dawdling costs. */
  get prompt() { return clamp01(1 - (this.t - this.par * 1.1) / (this.par * 1.1)); }

  /** What the customer pays. */
  pay() {
    if (this.over) return { fare: 0, tip: 0, quick: 0, style: 0, total: 0 };
    const fare = Math.round((this.job.base + this.dist * 0.12) / 5) * 5;
    const tip = Math.round((fare * [0, 0, 0.3, 0.8][this.stars]) / 5) * 5;
    const quick = this.c ? Math.round((fare * 0.5 * this.prompt) / 5) * 5 : 0;
    const style = Math.round(this.style / 5) * 5;
    return { fare, tip, quick, style, total: fare + tip + quick + style };
  }
}

/** Where a job goes this time: somewhere far enough from the pick-up. `n` varies it from shift to shift. */
export function destination(job, n = 0) { return STOP[job.to[n % job.to.length]]; }
