// Horn OK Pune: who wants to go where, what they are carrying, and how well the ride is going.
// Pure logic, no rendering. Trip.update() is fed the car once per physics step.
import { SURFACE } from './car.js';
import { clamp, clamp01, damp } from './util.js';
import { roads, waterAt, inland, cityDist, FAIR } from './worlddef.js';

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

// --- passengers --------------------------------------------------------------------------------------
/*
 * Passenger numbers
 *   time   how many times the expected ride they can stand before patience runs out by itself
 *   sway   cornering and braking, m/s², that they put up with
 *   upset  patience lost per second for each m/s² over that
 *   hit    patience lost in a full-speed crash
 *   fast   km/h above which they get nervous (0 = never)
 *   thrill patience won back by near misses and slides
 *   horn   patience lost to every toot too many; below zero, they enjoy it
 *   looks  who stands at the kerb: [figure, variation, metres along]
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
  family: {
    name: 'The Joshi family', who: 'Off on a picnic', look: 'shirt', looks: [['shirt', 2, 0], ['sari', 1, 1.1], ['kid', 0, 2], ['kid', 1, -0.9]], wants: 'A comfortable long drive', color: '#ff8fab',
    time: 3.4, sway: 5.6, upset: 3, hit: 24, fast: 96, thrill: 0, horn: 4,
    say: {
      hail: 'All four of us, and the tiffin. Picnic!', start: 'Bye bye, Pune! Are we there yet?', sway: ['Baba, I feel sick!', 'The tiffin is open!', 'Hold on to Chintu!'], bump: ['Again! Again!', 'My tea!'],
      hit: ['Is everybody all right?', 'Not in front of the children!'], fast: ['Aho, tell him to slow down.'], low: 'We should have taken the train.', horn: ['Chintu, do not copy him.'], calm: ['Look, sugarcane!', 'I spy with my little eye…', 'Anyone for bhel?'],
      3: 'Best picnic ever! Take some bhel.', 2: 'Lovely. Chintu, say thank you.', 1: 'Next time, the train.', 0: 'Stop, stop! Chintu is going to be sick!',
    },
  },
  groom: {
    name: 'Sagar', who: 'Late for his own wedding', look: 'groom', looks: [['groom', 0, 0], ['kurta', 1, 1.1]], wants: 'Fast! But mind the turban', color: '#ffc83d',
    time: 1.8, sway: 8.4, upset: 3, hit: 17, fast: 0, thrill: 4, horn: 0,
    say: {
      hail: 'My wedding started ten minutes ago!', start: 'Go! She will marry the caterer!', near: ['Ha! Like a film!', 'My horse was slower!'], slide: ['The turban! Mind the turban!'], sway: ['My pheta is slipping!'],
      hit: ['Not the sherwani!', 'I need to arrive in one piece!'], slow: ['The priest is on his third chai.'], low: 'Her mother is calling. Again.', horn: ['Yes! Tell everybody!'],
      3: 'Just in time! You must stay for the food.', 2: 'They are still singing. Phew!', 1: 'We missed the first half…', 0: 'I will take the horse!',
    },
  },
  trekkers: {
    name: 'Riya and Kabir', who: 'Hungry trekkers', look: 'trek', looks: [['trek', 0, 0], ['trek', 1, 1.1]], wants: 'Home before the misal runs out', color: '#69db7c',
    time: 1.9, sway: 99, upset: 0, hit: 10, fast: 0, thrill: 5, horn: 0,
    say: {
      hail: 'Five hours up, and no bus down!', start: 'To the nearest misal. Fast!', near: ['Whoa! Scarier than the fort!', 'Again!'], slide: ['This beats trekking!'], hit: ['My knees have had worse.'], slow: ['We came down faster on foot.'],
      low: 'I am eating the map.', horn: ['Echo point!'], 3: 'Legend! Misal is on us.', 2: 'Made it. I cannot feel my legs.', 1: 'The kitchen is closed…', 0: 'We will walk. We are used to it.',
    },
  },
  farmer: {
    name: 'Namdev Kaka', who: 'Vegetables for the market', look: 'farmer', wants: 'Steady: he has eggs', color: '#94d82d',
    time: 4.6, sway: 5, upset: 3.6, hit: 30, fast: 80, thrill: 0, horn: 3,
    say: {
      hail: 'Ram Ram! Any room for me and my basket?', start: 'Easy now. There are eggs under the methi.', sway: ['The eggs, the eggs!', 'My bullocks corner better.'], bump: ['That was one egg.', 'Two eggs.'], hit: ['Omelette!'], fast: ['Is it raining, that you run?'],
      low: 'There is more egg on me than in here.', horn: ['Even my buffalo is quieter.'], calm: ['Good rain this year.', 'You drive like a farmer. Good.'], 3: 'Not one broken! Take some brinjals.', 2: 'Most of them made it.', 1: 'Do you sell omelettes?', 0: 'Let me down. I will flag a tractor.',
    },
  },
  dholi: {
    name: 'Sunny', who: 'Dhol player, next show in town', look: 'dhol', wants: 'Speed and noise. Use the horn!', color: '#ff922b',
    time: 1.9, sway: 99, upset: 0, hit: 9, fast: 0, thrill: 4, horn: -5,
    say: {
      hail: 'My pathak is starting without me!', start: 'Play the horn, I will play the dhol!', near: ['Dhin tak!', 'What timing!'], slide: ['Dha dha dhin!'], hit: ['Off the beat!'], slow: ['This is a lullaby.'], low: 'They have given my dhol to my cousin.', horn: ['Dhin!', 'Yes! With the beat!', 'Again! Dhin tak tak!'],
      3: 'Ek number! Come and dance!', 2: 'I can hear them. Thanks!', 1: 'They are packing up…', 0: 'I will drum my way home!',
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
  pots: { name: 'Clay water pots', meter: 'Pots whole', who: 'Kumbhar, the potter', look: 'artist', wants: 'Long way, thin clay: no bumps', color: '#e8895a', rim: 0, spill: 0, sway: 5, upset: 3, shake: 9, hit: 40, cool: 0,
    say: { hail: 'Sixty matkas, straight from the kiln.', start: 'Listen for the clinking.', sway: ['Clink!', 'They are leaning!'], bump: ['Clink, clink…', 'That one had a name.'], hit: ['CRASH! Oh no.', 'There goes a dozen.'], low: 'Now it is a load of tiles.', calm: ['Not a sound. Lovely.'],
      3: 'Every single one! Shabbas!', 2: 'A few chips. Nobody will see.', 1: 'We can sell them as flower pots.', 0: 'I asked for pots, not gravel.' } },
  goats: { name: 'Four goats', meter: 'Goats calm', who: 'Chakan market', look: 'farmer', wants: 'They hate corners and crashes', color: '#c0a58a', rim: 0, spill: 0, sway: 4.2, upset: 5, shake: 3, hit: 30, cool: 2.4,
    say: { hail: 'Sold in the city! They have never seen a truck.', start: 'Do not brake hard. They take it personally.', sway: ['Maaa!', 'MAAAA!', 'Raju is eating the rope!'], bump: ['Maa-a-a-a!'], hit: ['Maaa! (That was rude.)'], low: 'They are planning something.', calm: ['They are asleep. Shh.'],
      3: 'Look, they like you!', 2: 'A bit dizzy, that is all.', 1: 'This one will need a holiday.', 0: 'They have jumped! All of them!' } },
  haldi: { name: 'Haldi from Jejuri', meter: 'Haldi left', who: 'Bhandara trader', look: 'kurta', wants: 'Open sacks: every jolt is a cloud', color: '#ffd43b', rim: 0, spill: 0, sway: 5.2, upset: 4, shake: 7, hit: 32, cool: 0,
    say: { hail: 'Finest turmeric. The sacks do not close.', start: 'Yelkot yelkot! Go gently.', sway: ['Achoo!', 'The road is turning yellow!'], bump: ['Poof!', 'I can taste it.'], hit: ['Poof! Sorry, everybody!'], low: 'Everything is yellow except the sacks.',
      3: 'Pure gold! Jai Malhar!', 2: 'You look a bit yellow yourself.', 1: 'We could sweep it up…', 0: 'You have seasoned the whole highway.' } },
  fruit: { name: 'Saswad sitaphal', meter: 'Fruit whole', who: 'Orchard at Saswad', look: 'farmer', wants: 'Ripe and soft: easy on the brakes', color: '#8ce99a', rim: 0, spill: 0, sway: 4.6, upset: 4, shake: 6, hit: 36, cool: 0,
    say: { hail: 'Ripe today, jam tomorrow. Chala!', start: 'Softly. They bruise if you shout.', sway: ['One overboard!', 'They are rolling!'], bump: ['Squash.', 'That was a good one.'], hit: ['Milkshake!'], low: 'Do you have a spoon?',
      3: 'Perfect! Take a box home.', 2: 'A few for the juice stall.', 1: 'It is all milkshake.', 0: 'This is just a wet crate.' } },
  kadhi: { name: 'Pot of kadhi', meter: 'Kadhi left', look: 'aaji', wants: 'Do not spill it', color: '#ffe08a', rim: 0.44, spill: 55, sway: 99, upset: 0, shake: 1, hit: 24, cool: 0,
    say: { sway: ['Mr. Kulkarni, hold the lid!', 'Kadhi on the seat!'], bump: ['Mind my kadhi!'], hit: ['My kadhi!'], low: 'Now it is only a spoonful.', 0: 'My poor kadhi.' } },
};

/*
 * Jobs. A shift is two in the city and one out of town, all offered together. Whoever reaches the far end is
 * offered a fare back (see `back`), and a people shift closes with the shared ride.
 */
export const JOBS = {
  people: {
    city: [
      { id: 'student', person: 'student', from: 'fc', to: ['vimannagar', 'hadapsar', 'katraj'], base: 60 },
      { id: 'aaji', person: 'aaji', from: 'sadashiv', to: ['aundh', 'kharadi', 'hadapsar'], base: 70 },
      { id: 'office', person: 'office', from: 'station', to: ['kothrud', 'aundh', 'katraj'], base: 70 },
    ],
    out: [
      { id: 'family', person: 'family', from: 'swargate', to: ['sinhagad', 'jatra', 'lonavala'], base: 140 },
      { id: 'groom', person: 'groom', from: 'camp', to: ['saswad', 'alandi', 'jejuri'], base: 160 },
    ],
    back: {
      trekkers: { id: 'trekkers', person: 'trekkers', to: ['fc', 'kothrud', 'station'], base: 110 },
      farmer: { id: 'farmer', person: 'farmer', to: ['camp', 'station', 'hadapsar'], base: 120 },
      dholi: { id: 'dholi', person: 'dholi', to: ['wada', 'sadashiv', 'camp'], base: 110 },
    },
    at: { sinhagad: 'trekkers', lonavala: 'trekkers', jatra: 'dholi', saswad: 'farmer', alandi: 'farmer', jejuri: 'dholi', chakan: 'farmer' },
    last: { id: 'mixed', person: 'office', cargo: 'kadhi', last: true, title: 'Shared ride', from: 'swargate', to: ['vimannagar', 'aundh', 'kothrud'], base: 120,
      hail: 'Mr. Kulkarni is late, and Aaji has a full pot of kadhi. They will share.', wants: 'Quick for him, gentle for the kadhi' },
  },
  cargo: {
    city: [
      { id: 'misal', cargo: 'misal', from: 'sadashiv', to: ['vimannagar', 'hadapsar', 'aundh'], base: 160 },
      { id: 'crackers', cargo: 'crackers', from: 'wada', to: ['kharadi', 'aundh', 'vimannagar'], base: 260 },
      { id: 'idol', cargo: 'idol', from: 'swargate', to: ['aundh', 'vimannagar', 'kothrud'], base: 220 },
    ],
    out: [{ id: 'pots', cargo: 'pots', from: 'camp', to: ['chakan', 'jejuri', 'saswad'], base: 240 }],
    back: {
      goats: { id: 'goats', cargo: 'goats', to: ['hadapsar', 'camp', 'station'], base: 220 },
      haldi: { id: 'haldi', cargo: 'haldi', to: ['wada', 'sadashiv', 'station'], base: 230 },
      fruit: { id: 'fruit', cargo: 'fruit', to: ['camp', 'kothrud', 'fc'], base: 230 },
    },
    at: { chakan: 'goats', jejuri: 'haldi', saswad: 'fruit' },
  },
};
/** What the nth shift starts with: a different one of the three city jobs sits out each time. */
export function shiftJobs(kind, n = 0) {
  const J = JOBS[kind], skip = (n + 2) % J.city.length;
  return [...J.city.filter((_, i) => i !== skip), { ...J.out[n % J.out.length], out: true }, ...(J.last ? [J.last] : [])];
}
/** The fare waiting where an out-of-town job ended. */
export function returnJob(kind, town) {
  const J = JOBS[kind], b = J.back[J.at[town]];
  return b && { ...b, from: town, back: true };
}
export const jobTitle = (j) => j.title || (j.person ? PEOPLE[j.person].name : CARGO[j.cargo].name);
export const jobColor = (j) => (j.cargo && !j.person ? CARGO[j.cargo] : j.cargo ? CARGO[j.cargo] : PEOPLE[j.person]).color;
export const jobWants = (j) => j.wants || (j.person ? PEOPLE[j.person] : CARGO[j.cargo]).wants;
export const jobHail = (j) => j.hail || (j.person ? PEOPLE[j.person] : CARGO[j.cargo]).say.hail;

/** Seconds a good, unhurried driver needs. Long trips are mostly open road, where they go faster. */
export const parTime = (dist, truck = false) => 8 + Math.min(dist, 700) / (truck ? 9 : 11.5) + Math.max(0, dist - 700) / (truck ? 13 : 17);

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
    if (this.p.horn < 0) { this.patience = Math.min(100, this.patience - (this.horns < 3 ? this.p.horn : 0)); this.say('horn'); return; }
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

/** Where a job goes this time. `n` varies it from shift to shift; out of town, every place gets its turn. */
export function destination(job, n = 0) { return STOP[job.to[(job.out && job.person ? n >> 1 : n) % job.to.length]]; }
