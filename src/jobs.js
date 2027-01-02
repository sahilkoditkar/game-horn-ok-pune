// Horn OK Pune: who wants to go where, what they are carrying, and how well the ride is going.
// Pure logic, no rendering. Trip.update() is fed the car once per physics step.
import { SURFACE, BITE, PULL } from './car.js';
import { clamp, clamp01, damp } from './util.js';
import { roads, waterAt, inland, cityDist, FAIR } from './worlddef.js';
import { PEOPLE, CARGO } from './folk.js';

export { PEOPLE, CARGO };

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

/*
 * Places out of town, each on the nearest straight bit of road to the real one.
 *   sells  the stall every second trader has (see SIGNS in citylife.js)
 *   sight  what stands by the road (see towns.js)
 */
const OUTSIDE = [
  ['sinhagad', 'Sinhagad', 'सिंहगड', 18.3663, 73.7559, { sells: 8, sight: 'fort' }],
  ['lonavala', 'Lonavala', 'लोणावळा', 18.7546, 73.4062, { sells: 6, sight: 'hill' }],
  ['jejuri', 'Jejuri', 'जेजुरी', 18.2766, 74.1606, { sells: 7, sight: 'temple' }],
  ['alandi', 'Alandi', 'आळंदी', 18.677, 73.8977, { sells: 3, sight: 'temple' }],
  ['chakan', 'Chakan', 'चाकण', 18.7606, 73.8636, { sells: 9, sight: 'market' }],
  ['saswad', 'Saswad', 'सासवड', 18.343, 74.031, { sells: 11, sight: 'pandal' }],
];
export const SPAN = 58; // half the length of a town along its road

function roadside(x, z, used) {
  let best = null, bd = 420;
  for (const r of roads) {
    if (!['highway', 'lane'].includes(r.kind) || r.surface !== 'asphalt') continue;
    const p = r.path, n = Math.ceil(SPAN / p.ds) + 2;
    for (let i = n; i < p.n - n; i += 2) {
      const d = Math.hypot(p.X[i] - x, p.Z[i] - z);
      if (d >= bd || used.some((u) => Math.hypot(u.x - p.X[i], u.z - p.Z[i]) < 260)) continue;
      let ok = true;
      for (let k = i - n; ok && k <= i + n; k += 2) ok = Math.abs(p.K[k]) < 0.006 && !r.onBridge[k] && waterAt(p.X[k], p.Z[k], {}).edge > 22 && inland(p.X[k], p.Z[k]) > 60 && cityDist(p.X[k], p.Z[k]) > 40;
      if (!ok || roads.some((q) => q !== r && q.path.X.some((X, k) => Math.abs(X - p.X[i]) < 62 && Math.abs(q.path.Z[k] - p.Z[i]) < 62))) continue;
      bd = d; best = { r, i };
    }
  }
  return best;
}

/** The stop is on the left when coming from the city. */
export const TOWNS = (() => {
  const out = [];
  for (const [id, name, local, lat, lon, more] of OUTSIDE) {
    const [x, z] = project(lat, lon), k = roadside(x, z, out);
    if (!k) throw new Error(`No room for ${name}`);
    const p = k.r.path, i = k.i, away = p.TX[i] * (p.X[i] - STOP.swargate.x) + p.TZ[i] * (p.Z[i] - STOP.swargate.z) > 0 ? 1 : -1;
    const at = (l) => [p.X[i] + p.TZ[i] * l * away, p.Z[i] - p.TX[i] * l * away], [cx, cz] = at(p.hw - Math.min(3.4, p.hw * 0.5)), [wx, wz] = at(p.hw + 1.6);
    out.push({ id, name, local, type: 'stop', town: true, road: k.r.id, s: i * p.ds, side: away, x: cx, z: cz, wx, wz, h: Math.atan2(p.TX[i] * away, p.TZ[i] * away), r: 7.5, real: [x, z], ...more });
  }
  // The fair has its own field.
  const r = roads.find((q) => q.id === FAIR.road), p = r.path, q = p.point(FAIR.s, 0, {}), side = (FAIR.x - q.x) * q.tz - (FAIR.z - q.z) * q.tx > 0 ? 1 : -1, a = p.point(FAIR.s, side * (p.hw - 3), {}), b = p.point(FAIR.s, side * (p.hw + 1.6), {});
  out.push({ id: 'jatra', name: 'The jatra', local: 'जत्रा', type: 'stop', town: true, road: r.id, s: FAIR.s, side, x: a.x, z: a.z, wx: b.x, wz: b.z, h: a.h + (side > 0 ? 0 : Math.PI), r: 7.5, real: [FAIR.x, FAIR.z], sells: 1, sight: 'fair' });
  return out;
})();
for (const t of TOWNS) STOP[t.id] = t;

// --- jobs --------------------------------------------------------------------------------------------
/*
 * Every shift has a board of twenty different jobs. Four of them, drawn at random, are the driver's: two in the
 * city, one out of town, and one that wants to come back from there, in any order. The other sixteen are not
 * for show: autos and trucks drive them, see others.js. Who, where, for where, for how much and with what twist
 * is new every time; `recent` remembers whom the driver has just had, so that they stay away for a while.
 */
export const JOBS = {
  people: {
    city: [['student', 60], ['aaji', 70], ['office', 70], ['rules', 75], ['vlogger', 65], ['sleeper', 80], ['team', 75], ['shopper', 80], ['dancer', 85], ['doctor', 95], ['couple', 75], ['guruji', 80], ['cousin', 75]],
    out: [['family', 140, ['sinhagad', 'jatra', 'lonavala', 'alandi']], ['groom', 160, ['saswad', 'alandi', 'jejuri', 'chakan']], ['band', 170, ['saswad', 'jejuri', 'chakan', 'jatra']], ['warkari', 130, ['alandi', 'jejuri', 'saswad']], ['newlyweds', 170, ['lonavala', 'sinhagad']]],
    back: [['trekkers', 110, ['sinhagad', 'lonavala']], ['farmer', 120, ['saswad', 'alandi', 'chakan', 'jejuri', 'sinhagad']], ['dholi', 110, ['jatra', 'jejuri', 'alandi']], ['fair', 120, ['jatra']], ['guests', 130, ['saswad', 'chakan', 'lonavala', 'jatra']], ['warkari', 110, ['alandi', 'jejuri']]],
    share: ['office', 'student', 'rules', 'sleeper', 'shopper', 'vlogger'],
  },
  cargo: {
    city: [['misal', 160], ['crackers', 260], ['idol', 220], ['cake', 250], ['bangles', 210], ['speakers', 200], ['milk', 170], ['flowers', 170], ['house', 190], ['hens', 180], ['books', 180], ['cycles', 200], ['ice', 210], ['sugarcane', 170]],
    out: [['pots', 240], ['speakers', 250, ['jatra', 'alandi', 'jejuri', 'saswad']], ['cake', 300, ['saswad', 'alandi', 'jatra', 'chakan']], ['house', 250], ['hens', 240, ['chakan', 'jatra', 'saswad', 'lonavala']], ['idol', 280, ['jatra', 'saswad', 'chakan', 'jejuri']], ['bangles', 260, ['jatra', 'jejuri', 'alandi']], ['milk', 230], ['flowers', 230, ['jejuri', 'alandi', 'jatra', 'saswad']], ['crackers', 320, ['jatra', 'chakan', 'saswad', 'lonavala']], ['books', 240, ['alandi', 'chakan', 'saswad']], ['cycles', 260, ['sinhagad', 'lonavala', 'saswad', 'chakan']]],
    back: [['goats', 220, ['chakan', 'jatra']], ['onions', 220, ['chakan', 'saswad']], ['haldi', 230, ['jejuri']], ['fruit', 230, ['saswad', 'jejuri']], ['dahi', 220, ['sinhagad']], ['chikki', 240, ['lonavala']], ['balloons', 210, ['jatra']], ['flowers', 210, ['alandi', 'jejuri']], ['pots', 220, ['sinhagad', 'alandi']], ['hens', 220, ['lonavala']], ['sugarcane', 210, ['saswad', 'jejuri', 'chakan']]],
  },
};
export const BOARD = 20, MINE = 4; // jobs in a shift, and how many of them are the player's

/*
 * Twists. pay and tip multiply the money, quick the bonus for a prompt delivery; fix() changes the customer.
 * fits() keeps them to people and loads that they make sense for.
 */
export const TWISTS = {
  people: [
    { id: 'rush', text: 'In a real hurry: pays half as much again', pay: 1.5, fix: (p) => ({ time: p.time * 0.85 }) },
    { id: 'haggle', text: 'Bargained the fare down, but tips well', pay: 0.75, tip: 2.2 },
    { id: 'lucky', text: 'Won the office lottery: double tips today', tip: 2 },
    { id: 'head', text: 'Has a headache: no horn, please', pay: 1.25, fits: (p) => p.horn >= 0, fix: () => ({ horn: 14 }) },
    { id: 'vada', text: 'Just ate six vada pavs: careful in the bends', pay: 1.35, fits: (p) => p.thrill < 2 && p.sway < 90, fix: (p) => ({ sway: p.sway * 0.88, upset: p.upset * 1.15 }) },
    { id: 'pothole', text: 'Bad back: a knock costs double', pay: 1.3, fits: (p) => p.hit > 15, fix: (p) => ({ hit: p.hit * 1.7 }) },
    { id: 'chatty', text: 'In a very good mood: forgives a lot', fix: (p) => ({ time: p.time * 1.25, hit: p.hit * 0.7 }) },
  ],
  cargo: [
    { id: 'high', text: 'Stacked too high: pays extra for steady hands', pay: 1.4, fix: (c) => (c.rim ? { rim: c.rim * 0.9 } : { sway: c.sway * 0.9 }) },
    { id: 'opening', text: 'The shop opens soon: double bonus for being quick', quick: 2 },
    { id: 'ropes', text: 'Old ropes: a knock costs double', pay: 1.3, fix: (c) => ({ hit: c.hit * 1.7 }) },
    { id: 'half', text: 'Only half a load: easy work, smaller fare', pay: 0.75, fix: (c) => (c.rim ? { rim: c.rim * 1.25 } : { sway: c.sway * 1.2, hit: c.hit * 0.7 }) },
    { id: 'vip', text: 'For a very important wedding: double tip', tip: 2 },
  ],
};

const crow = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Neither a hop nor a trek. */
export const inTown = (a, b) => { const d = crow(a, b); return d > 190 && d < 480; };
/** One at random of those not seen since the last shift began; failing that, of the half seen longest ago. */
function draw(list, name, recent, rnd) {
  const age = list.map((q) => [q, recent.lastIndexOf(name(q))]).sort((a, b) => a[1] - b[1]), last = recent.lastIndexOf('|', recent.lastIndexOf('|') - 1), fresh = age.filter((a) => a[1] < Math.max(0, last)), from = fresh.length ? fresh.slice(0, Math.max(2, Math.ceil(fresh.length * 0.5))) : age.slice(0, Math.max(1, Math.ceil(list.length / 2)));
  return from[Math.floor(rnd() * from.length)][0];
}

/** Fills in one job: who exactly, what they say, how much, and what is different about them today. */
function makeJob(kind, group, id, base, from, to, recent, rnd) {
  const one = (v) => (Array.isArray(v) ? v[Math.floor(rnd() * v.length)] : v), j = { id: `${group}-${id}`, group, base, from, to, rate: 0.9 + rnd() * 0.35 };
  if (kind === 'people') { j.person = id; const f = draw(PEOPLE[id].faces, (q) => 'is:' + q[0], recent, rnd); j.name = f[0]; j.looks = f.slice(1); j.hail = draw([].concat(PEOPLE[id].say.hail), (q) => q, [], rnd); } else { j.cargo = id; const f = one(CARGO[id].from); j.giver = f; j.hail = one(CARGO[id].say.hail); }
  if (rnd() < 0.5) {
    const S = kind === 'people' ? PEOPLE[id] : CARGO[id], t = draw(TWISTS[kind].filter((q) => !q.fits || q.fits(S)), (q) => 'twist:' + q.id, recent, rnd);
    j.twist = t.id; recent.push('twist:' + t.id);
  }
  recent.push(id); if (j.name) recent.push('is:' + j.name);
  return j;
}

const name = (q) => q[0], goes = (q, town) => !q[2] || q[2].includes(town);

/**
 * The board of a new shift: { mine, rest }. `recent` is a list of names, oldest first; it is added to.
 * No two of the player's customers wait at the same corner, and nobody is on the board twice.
 */
export function newShift(kind, recent = [], rnd = Math.random) {
  const J = JOBS[kind], mine = [], taken = new Set(), spots = new Set(); recent.push('|');
  const place = (list, tag) => { const p = draw(list, (s) => tag + s.id, recent, rnd); recent.push(tag + p.id); return p; };
  const who = (list) => { const q = draw(list.filter((v) => !taken.has(v[0])), name, recent, rnd); taken.add(q[0]); return q; };
  const add = (group, [id, base], from, to) => { spots.add(from.id); const j = makeJob(kind, group, id, base, from.id, to.id, recent, rnd); mine.push(j); return j; };
  const free = () => STOPS.filter((s) => !spots.has(s.id)), open = (s) => STOPS.filter((t) => inTown(s, t) && !mine.some((j) => j.to === t.id));
  for (let n = 0; n < 2; n++) { const q = who(J.city), from = place(free().filter((s) => open(s).length > 1), 'at:'); add('city', q, from, place(open(from), 'to:')); }
  // Whoever wants to come back decides which town it is, so nobody drives home empty.
  const home = who(J.back), town = place(TOWNS.filter((t) => home[2].includes(t.id) && J.out.some((q) => !taken.has(q[0]) && goes(q, t.id))), 'to:');
  add('out', who(J.out.filter((q) => goes(q, town.id))), place(free(), 'at:'), town);
  add('back', home, town, place(STOPS.filter((s) => !mine.some((j) => j.to === s.id)), 'to:')).back = true;
  // Now and then somebody has to share with Aaji and her kadhi.
  const s = rnd() < 0.5 && J.share && mine.find((j) => j.group === 'city' && J.share.includes(j.person));
  if (s) Object.assign(s, { twist: undefined, cargo: 'kadhi', base: 130, title: 'Shared ride', hail: `${s.name} will share with Sushila Aaji. She has a full pot of kadhi.`, wants: `${PEOPLE[s.person].wants.replace(/[.!]$/, '')}. And do not spill the kadhi` });
  if (recent.length > 300) recent.splice(0, recent.length - 300);
  return { mine, rest: others(kind, BOARD - MINE, taken, spots, rnd) };
}

/** Jobs for the other drivers: n kinds that are not in `taken`, away from the player's corners where there is room. */
export function others(kind, n, taken = new Set(), spots = new Set(), rnd = Math.random) {
  const J = JOBS[kind], all = ['city', 'out', 'back'].flatMap((g) => J[g].map((q) => [g, q])), ids = [...new Set(all.map(([, q]) => q[0]))].filter((id) => !taken.has(id)), used = {}, out = [];
  const any = (l) => l[Math.floor(rnd() * l.length)], least = (l) => { const m = Math.min(...l.map((s) => used[s.id] || 0)); const s = any(l.filter((q) => (used[q.id] || 0) === m)); used[s.id] = m + 1; return s; };
  for (const id of spots) used[id] = 2;
  while (out.length < n && ids.length) {
    const id = ids.splice(Math.floor(rnd() * ids.length), 1)[0], [group, q] = any(all.filter((a) => a[1][0] === id));
    const from = least(group === 'back' ? TOWNS.filter((t) => goes(q, t.id)) : STOPS.filter((s) => STOPS.some((t) => inTown(s, t))));
    const to = any(group === 'out' ? TOWNS.filter((t) => goes(q, t.id)) : STOPS.filter((s) => group === 'back' || inTown(from, s)));
    out.push({ ...makeJob(kind, group, id, q[1], from.id, to.id, [], rnd), kind });
  }
  return out;
}
export const twistOf = (j) => (j.twist ? TWISTS[j.person ? 'people' : 'cargo'].find((t) => t.id === j.twist) : null);
export const jobTitle = (j) => j.title || (j.person ? j.name : CARGO[j.cargo].name);
export const jobColor = (j) => (j.cargo ? CARGO[j.cargo] : PEOPLE[j.person]).color;
export const jobWants = (j) => j.wants || (j.person ? PEOPLE[j.person] : CARGO[j.cargo]).wants;

/** The customer and the load of a job with today's twist applied: { p, c }, either of which may be null. */
function dressed(job) {
  const t = twistOf(job), dress = (q) => ({ ...q, ...(t?.fix ? t.fix(q) : null) });
  return { p: job.person ? dress(PEOPLE[job.person]) : null, c: job.cargo ? (job.person ? CARGO[job.cargo] : dress(CARGO[job.cargo])) : null };
}
/**
 * How to drive for somebody, in plain words. It is worked out from the numbers that count, so it is always true:
 * { pace: 'fast' | 'steady' | 'slow', max, min: km/h or 0, rules: [[id, words]] }. The ids are those of Trip.alert.
 */
export function needs(job) {
  const { p, c } = dressed(job), rules = [], max = Math.min(p?.fast || 999, c?.wind || 999) % 999, sway = Math.min(p?.sway ?? 99, c?.sway ?? 99);
  const soft = (max && max <= 75) || sway <= 4.2, fast = !soft && ((p && p.time <= 3.2) || c?.melt);
  if (c?.rim) rules.push(['hard', 'No spilling']); else if (sway <= 8) rules.push(['hard', sway <= 5.6 ? 'Gentle corners and brakes' : 'No hard corners']);
  if (p?.horn >= 5 || c?.horn) rules.push(['horn', 'No horn']); else if (p?.horn < 0) rules.push(['', 'Honk a lot']);
  if (c?.shake >= 5) rules.push(['bumps', 'No bumps']);
  if (p?.thrill >= 3 && !c) rules.push(['', 'Close calls and slides pay']);
  if ((p?.hit >= 26 && !p.fast) || c?.hit >= 40) rules.push(['hit', 'No knocks']);
  return { pace: soft ? 'slow' : fast ? 'fast' : 'steady', max, min: fast && p?.thrill ? 60 : 0, rules: rules.slice(0, 3) };
}
/** What cost the stars, in words. */
/** What they say on arrival when they pay less. */
const GRUMBLE = ['I pay for the road, not for the ride.', 'No tip. You know why.', 'Here. Count it, it is less.', 'We are here. Let us never talk about this.'];
const BLAME = { time: 'took too long', hard: 'braked or turned too hard', fast: 'went too fast', bumps: 'too many bumps', hit: 'too many knocks', horn: 'too much horn' };

/** What a job pays for a route of dist metres, before tips. */
export const fareFor = (j, dist) => Math.round(((j.base + dist * 0.12) * j.rate * (twistOf(j)?.pay || 1)) / 5) * 5;

/** Seconds a good, unhurried driver needs. Long trips are mostly open road, where they go faster. */
const parTime = (dist, truck = false) => 8 + Math.min(dist, 700) / (truck ? 9 : 11.5) + Math.max(0, dist - 700) / (truck ? 13 : 17);

const pick = (v) => (Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v);

export class Trip {
  /** @param dist length of the route in metres */
  constructor(job, dist) {
    this.job = job; this.dist = dist;
    const { p, c } = dressed(job);
    this.twist = twistOf(job); this.needs = needs(job);
    this.lost = { time: 0, hard: 0, fast: 0, bumps: 0, hit: 0, horn: 0 }; // where patience and load went
    this.alert = null; // what the driver is doing wrong at this moment: a key of BLAME
    this.p = p ? { ...p, name: job.name || p.name } : null;
    this.c = c ? { ...c, who: (job.giver || CARGO[job.cargo].from[0])[0] } : null;
    this.par = parTime(dist, !this.p);
    this.t = 0;
    this.patience = 100; this.load = 100;
    this.sx = this.sz = this.wx = this.wz = 0; // where the liquid has swung to, and how fast
    this.over = null; // 'boom': the truck is in no state to go on
    this.way = 0; // share of the way behind them
    this.cut = 0; // once patience or load has run out: the share of the fare they still pay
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
    // Not the same words twice running.
    let text = pick(q.say[key]); if (text === this.said[key]) text = pick(q.say[key]); this.said[key] = text;
    this.lines.push({ who: q === this.c ? q.who : q.name, text });
    this.quiet = 3.6;
    return true;
  }

  /** The last word, on arrival. */
  farewell() { if (this.cut) this.lines.push({ who: this.p?.name || this.c.who, text: pick(GRUMBLE) }); else this.say(this.stars, true); }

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
    // Engine and brakes are stronger than real ones; nobody on board holds that against the driver.
    const ax = (car.ax * car.vf < 0 ? car.ax / BITE : car.ax) / PULL;
    this.push = damp(this.push || 0, Math.hypot(ax, car.ay), 6, dt);
    const force = this.push, shake = Trip.shake(car), kmh = car.speed * 3.6;
    this.force = force; this.shaking = shake;
    this.calm = force < 2.6 && shake < 0.12 ? this.calm + dt : 0;

    const { lost } = this, cost = (why, n) => { lost[why] += n * dt; return n; }, { needs: N } = this;
    this.dawdle = N.pace === 'fast' && kmh < 26 && this.t > 5 ? (this.dawdle || 0) + dt : 0;
    this.alert = this.dawdle > 2.5 ? 'time' : null;
    if (p) {
      let d = 100 / (this.par * p.time);
      if (p.thrill && kmh > 58) d *= 0.55; // flying along feels like getting there
      cost('time', d);
      if (shake > 0.25 && p.upset) this.alert = 'bumps';
      if (force > p.sway) { d += cost('hard', (force - p.sway) * p.upset); if (p.upset && force > p.sway + 0.35) this.alert = 'hard'; if (force > p.sway + 1.2) this.say('sway'); }
      if (p.fast && kmh > p.fast) { d += cost('fast', 3 + (kmh - p.fast) * 0.2); this.alert = 'fast'; this.say('fast'); }
      if (shake > 0.25 && p.upset) { d += cost('bumps', shake * p.upset * 0.8); this.say('bump'); }
      if (p.thrill && Math.abs(car.slip) > 0.3 && kmh > 30) { d -= p.thrill * 1.6; this.style += 6 * dt; this.say('slide'); }
      if (p.fast && this.calm > 5 && kmh > 12) { d -= 1.6; if (this.calm > 9 && this.calm < 9.1) this.say('calm'); }
      if (kmh < 9 && this.t > 8) this.idle = (this.idle || 0) + dt; else this.idle = 0;
      if (this.idle > 5) this.say('slow');
      this.patience = clamp(this.patience - d * dt, 0, 100);
      if (this.patience <= 0) this._fed(p);
    }
    if (c) {
      let d = cost('bumps', shake * c.shake);
      if (shake > 0.25) { this.say('bump'); if (c.shake >= 3) this.alert ||= 'bumps'; }
      if (c.rim) {
        // The liquid swings like a pendulum: it lags behind the car and overshoots.
        const n = 4, h = dt / n, k = 20, f = 2.6;
        for (let i = 0; i < n; i++) {
          this.wx += (-car.ay - k * this.sx - f * this.wx) * h; this.wz += (-ax - k * this.sz - f * this.wz) * h;
          this.sx += this.wx * h; this.sz += this.wz * h;
        }
        // A fuller pot spills sooner.
        const over = Math.hypot(this.sx, this.sz) - c.rim * (1 + (100 - this.load) * 0.006);
        this.spilling = over > 0;
        if (over > 0) { d += cost('hard', c.spill * over * (0.35 + this.load / 150)); this.alert = 'hard'; if (over > 0.03) this.say('sway'); }
      } else if (force > c.sway) { d += cost('hard', (force - c.sway) * c.upset); if (force > c.sway + 0.35) this.alert = 'hard'; if (force > c.sway + 0.8) this.say('sway'); }
      if (c.wind && kmh > c.wind) { d += cost('fast', 2.5 + (kmh - c.wind) * 0.35); this.alert = 'fast'; this.say('fast'); }
      if (c.melt) d += cost('time', c.melt);
      this.blowing = !!c.wind && kmh > c.wind;
      if (c.cool && this.calm > 0.6) { d -= c.cool; if (this.calm > 4 && this.calm < 4.05 && this.load < 80) this.say('calm'); }
      this.load = clamp(this.load - d * dt, 0, 100);
      if (this.load <= 0) { if (c.boom) this.over = 'boom'; else this._fed(c); }
    }
    if (!this.lowSaid && !this.cut && Math.min(p ? this.patience : 100, c ? this.load : 100) < 28) { this.lowSaid = true; this.say('low', true); }
    if (this.over) this.say(0, true);
  }

  /** They have had enough. They stay, but pay only for the way so far, and never less than half. */
  _fed(q) {
    if (this.cut) return;
    this.cut = clamp(this.way, 0.5, 1);
    this.lines.push({ who: q === this.c ? q.who : q.name, text: pick(q.say[0]) }); this.quiet = 3.6;
  }

  /** A crash. power is 0 to 1. */
  hit(power) {
    if (this.over || power < 0.04) return;
    // One knock counts once, even if the car then scrapes along the wall.
    if (this.t - (this.knock ?? -9) < 1.2) return;
    this.knock = this.t;
    const k = clamp01(0.06 + power * 1.15);
    this.lost.hit += Math.max(this.p?.hit || 0, this.c?.hit || 0) * k;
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
    if (!this.over && this.c?.horn) { this.load = Math.max(0, this.load - this.c.horn); this.lost.horn += this.c.horn; this.hooted = this.t; this.calm = 0; this.say('horn', true); }
    if (this.over || !this.p) return;
    this.horns++;
    if (this.p.horn < 0) { this.patience = Math.min(100, this.patience - (this.horns < 3 ? this.p.horn : 0)); this.say('horn'); return; }
    if (this.p.horn && this.horns > 2) { this.patience = Math.max(0, this.patience - this.p.horn); this.lost.horn += this.p.horn; this.hooted = this.t; this.say('horn'); } else if (!this.p.horn && this.horns > 2) this.say('horn');
  }

  get stars() {
    if (this.over) return 0;
    if (this.cut) return this.cut >= 0.9 ? 1 : 0; // so close
    const grade = (v, a, b) => (v >= a ? 3 : v >= b ? 2 : 1);
    // Patience runs down with time even on a perfect ride, so it is judged more kindly than the load.
    return Math.min(this.p ? (this.p.fast ? grade(this.patience, 72, 40) : grade(this.patience, 48, 22)) : 3, this.c ? grade(this.load, 80, 48) : 3);
  }
  /** Why it was not three stars, in words; empty if it was. */
  get blame() {
    // Some patience always goes on the way; only what went on top of that is the driver's doing.
    const fair = 0.9 * (this.p ? 100 / this.p.time : this.c.melt ? this.c.melt * this.par : 0);
    const [k, v] = Object.entries({ ...this.lost, time: this.lost.time - fair }).sort((a, b) => b[1] - a[1])[0];
    return this.stars < 3 && v > 1 ? BLAME[k] : '';
  }
  /** Share of the quick-delivery bonus still to be had: cargo is not on a clock, but dawdling costs. */
  get prompt() { return clamp01(1 - (this.t - this.par * 1.1) / (this.par * 1.1)); }

  /** The price agreed at the kerb. */
  get fare() { return this.job.fare ?? fareFor(this.job, this.dist); }
  /** The speed above which somebody or something suffers, km/h. */
  get limit() { return Math.min(this.p?.fast || 999, this.c?.wind || 999) % 999; }
  /** What the customer pays. */
  pay() {
    if (this.over) return { fare: 0, tip: 0, quick: 0, style: 0, total: 0 };
    const { fare } = this, w = this.twist;
    if (this.cut) { const part = Math.round((fare * this.cut) / 5) * 5; return { fare: part, tip: 0, quick: 0, style: 0, total: part }; }
    const tip = Math.round((fare * [0, 0, 0.3, 0.8][this.stars] * (w?.tip || 1)) / 5) * 5;
    const quick = this.c ? Math.round((fare * 0.5 * this.prompt * (w?.quick || 1)) / 5) * 5 : 0;
    const style = Math.round(this.style / 5) * 5;
    return { fare, tip, quick, style, total: fare + tip + quick + style };
  }
}
