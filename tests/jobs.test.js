// The rules of Horn OK Pune: stops, routes, and how passengers and loads take different driving.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/worlddef.js';
import { RoadGraph } from '../src/nav.js';
import { STOPS, STOP, TOWNS, JOBS, TWISTS, BOARD, MINE, newShift, needs, others, inTown, fareFor, PEOPLE, CARGO, Trip, jobTitle } from '../src/jobs.js';

/** The same draw every time. */
const dice = (n) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const KINDS = ['people', 'cargo'], plain = (id) => (PEOPLE[id] ? { person: id, name: 'X', base: 80, rate: 1 } : { cargo: id, base: 200, rate: 1 });
const EVERY = [...Object.keys(PEOPLE), ...Object.keys(CARGO).filter((k) => k !== 'kadhi')], job = plain;
const DIST = 400;
/** A ride at a steady speed with a bend of `turn` m/s² for 2 s in every 8. */
function ride(j, { v, turn = 0, surface = 'asphalt', dist = DIST }) {
  const t = new Trip(typeof j === 'string' ? job(j) : j, dist), dt = 1 / 60;
  for (let s = 0, k = 0; s < dist && !t.over; s += v * dt, k += dt) t.update(dt, { ax: 0, ay: k % 8 < 2 ? turn : 0, slip: 0, speed: v, vf: v, surface, gap: 0 });
  return t;
}

test('every stop stands on a road, with its customer on the pavement', () => {
  assert.equal(STOPS.length, new Set(STOPS.map((s) => s.id)).size);
  for (const s of [...STOPS, ...TOWNS]) {
    assert.ok(W.index.near(s.x, s.z).edge < 0, `${s.name} is on the road`);
    assert.ok(W.index.near(s.wx, s.wz).edge > 0, `${s.name}: the customer is off the road`);
  }
});

test('every trip that can come up can be driven, and is neither a hop nor a trek', () => {
  const g = new RoadGraph(W.roads), at = (s) => g.locate(W.ROAD[s.road], s.s), check = (a, b, lo, hi) => { const r = g.route(at(a), at(b)); assert.ok(r?.pts.length && r.length > lo && r.length < hi, `${a.name} to ${b.name}: ${Math.round(r?.length)} m`); };
  for (const a of STOPS) {
    assert.ok(STOPS.some((b) => inTown(a, b)), `${a.name} leads somewhere`);
    for (const b of STOPS) if (a !== b && inTown(a, b)) check(a, b, 200, 700);
    for (const t of TOWNS) { check(a, t, 550, 2400); check(t, a, 550, 2400); }
  }
});

test('the GPS works from the last metres of a road that ends past its final junction', () => {
  const g = new RoadGraph(W.roads);
  for (const r of W.roads) for (const s of [1, r.path.length / 2, r.path.length - 1]) assert.ok(g.locate(r, s), `${r.id} at ${Math.round(s)} m`);
});

const what = (j) => j.person || j.cargo;

test('there are more than twenty kinds of passengers and of loads, not counting the kadhi', () => {
  assert.equal(BOARD, 20); assert.equal(MINE, 4);
  for (const kind of KINDS) { const J = JOBS[kind], ids = new Set([...J.city, ...J.out, ...J.back].map((q) => q[0])); assert.ok(ids.size > BOARD, `${kind}: ${ids.size}`); for (const id of ids) assert.ok(PEOPLE[id] || CARGO[id], id); }
});

test('a shift is a board of twenty different jobs: four for the player, sixteen for the others', () => {
  for (const kind of KINDS) for (let n = 0; n < 80; n++) {
    const { mine, rest } = newShift(kind, [], dice(n)), all = [...mine, ...rest];
    assert.equal(mine.length, MINE); assert.equal(rest.length, BOARD - MINE);
    assert.equal(new Set(all.map(what)).size, BOARD, 'nobody is on the board twice');
    assert.equal(new Set(mine.map((j) => j.from)).size, MINE); assert.equal(new Set(mine.map((j) => j.to)).size, MINE);
    assert.deepEqual(mine.map((j) => j.group), ['city', 'city', 'out', 'back']);
    assert.equal(mine[3].from, mine[2].to, 'somebody wants to come back from where the long drive ends');
    for (const j of all) {
      assert.ok(STOP[j.from] && STOP[j.to] && j.from !== j.to && j.hail && jobTitle(j), JSON.stringify(j));
      assert.equal(!!STOP[j.to].town, j.group === 'out'); assert.equal(!!STOP[j.from].town, j.group === 'back');
      const q = JOBS[kind][j.group].find((v) => v[0] === (j.person || j.cargo)); assert.ok(!q[2] || q[2].includes(j.group === 'out' ? j.to : j.from), `${q[0]} has business there`);
    }
    for (const j of rest) assert.equal(j.kind, kind);
  }
});

test('two shifts running give the player nobody twice, and in time everybody', () => {
  for (const kind of KINDS) {
    const recent = [], rnd = dice(11), seen = new Set(), towns = new Set(), from = new Set(), fares = new Set(); let was = new Set();
    for (let n = 0; n < 24; n++) {
      const { mine } = newShift(kind, recent, rnd), now = new Set(mine.map(what));
      for (const id of now) { assert.ok(!was.has(id), `${id} is back at once`); seen.add(id); }
      for (const j of mine) { fares.add(fareFor(j, 500)); if (j.group === 'out') towns.add(j.to); else if (j.group === 'city') from.add(j.from); }
      was = now;
    }
    const J = JOBS[kind];
    for (const [id] of [...J.city, ...J.out, ...J.back]) assert.ok(seen.has(id), `${id} turned up`);
    assert.equal(towns.size, TOWNS.length); assert.ok(from.size > 8 && fares.size > 30, `${from.size} corners, ${fares.size} fares`);
  }
});

test('the other drivers get a way made of road pieces that join up, to the right side of the road', () => {
  const g = new RoadGraph(W.roads), at = (s) => g.locate(W.ROAD[s.road], s.s);
  for (const kind of KINDS) for (const j of others(kind, 20, new Set(), new Set(), dice(8))) {
    const a = at(STOP[j.from]), b = at(STOP[j.to]), { legs, length } = g.route(a, b); let sum = 0;
    assert.equal(legs[0].edge, a.edge); assert.equal(legs.at(-1).edge, b.edge);
    legs.forEach((l, i) => { sum += Math.abs(l.b - l.a); if (!i) return; const p = legs[i - 1], end = p.dir > 0 ? p.edge.b : p.edge.a, start = l.dir > 0 ? l.edge.a : l.edge.b; assert.equal(end, start, `${j.from} to ${j.to}, piece ${i}`); });
    assert.ok(Math.abs(sum - length) < length * 0.06 + 12, `${sum} and ${length}`);
  }
});

test('twists change the money and the job, and still can be done well', () => {
  for (const id of EVERY) {
    const S = PEOPLE[id] || CARGO[id], list = TWISTS[PEOPLE[id] ? 'people' : 'cargo'].filter((t) => !t.fits || t.fits(S));
    assert.ok(list.length > 2, id);
    for (const t of list) { const r = ride({ ...job(id), twist: t.id }, { v: S.time < 2 ? 17 : 13, turn: 2.2 }); assert.equal(r.stars, 3, `${id} with ${t.id}: patience ${r.patience.toFixed(0)}, load ${r.load.toFixed(0)}`); }
  }
  assert.ok(fareFor({ ...job('office'), twist: 'rush' }, 400) > fareFor(job('office'), 400) * 1.4);
  assert.ok(fareFor({ ...job('misal'), twist: 'half' }, 400) < fareFor(job('misal'), 400));
});

test('ice melts, so dawdling costs', () => {
  assert.ok(ride('ice', { v: 13 }).load > 90); assert.ok(ride('ice', { v: 2.4 }).load < ride('ice', { v: 13 }).load - 10);
});

test('flowers and balloons blow away at speed, and hens hate the horn', () => {
  for (const id of ['flowers', 'balloons']) assert.ok(ride(id, { v: 24 }).load < ride(id, { v: 13 }).load - 40, id);
  const t = new Trip(job('hens'), DIST), u = new Trip(job('pots'), DIST); for (let i = 0; i < 3; i++) { t.horn(); u.horn(); }
  assert.ok(t.load < 80); assert.equal(u.load, 100);
  assert.equal(new Trip(job('flowers'), DIST).limit, 55); assert.equal(new Trip(job('aaji'), DIST).limit, 62); assert.equal(new Trip(job('student'), DIST).limit, 0);
});

test('smooth driving earns three stars from everyone', () => {
  for (const id of EVERY) { const t = ride(id, { v: PEOPLE[id]?.time < 2 ? 17 : 13, turn: 2.2 }); assert.equal(t.stars, 3, `${id}: patience ${t.patience.toFixed(0)}, load ${t.load.toFixed(0)}`); assert.ok(t.pay().tip > 0); }
});

test('Aaji and the firecrackers cannot be rushed', () => {
  assert.ok(ride('aaji', { v: 24, turn: 9 }).stars < 2);
  const t = ride('crackers', { v: 20, turn: 9 });
  assert.equal(t.over, 'boom');
  assert.equal(t.pay().total, 0);
});

test('nobody gets out: when patience or the load runs out they pay for the way so far, at least half', () => {
  for (const id of ['aaji', 'student', 'idol', 'pots']) {
    for (const [way, share, stars] of [[0.1, 0.5, 0], [0.5, 0.5, 0], [0.8, 0.8, 0], [0.95, 0.95, 1], [1, 1, 1]]) {
      const t = new Trip({ ...job(id), fare: 200 }, DIST), still = { ax: 0, ay: 0, slip: 0, speed: 10, vf: 10, surface: 'asphalt', gap: 0 };
      t.way = way; t.patience = t.load = 0.0001; t.hit(1); t.update(1 / 60, still);
      assert.equal(t.over, null, `${id} stays`);
      assert.equal(t.pay().total, 200 * share, `${id} at ${way}`);
      assert.equal(t.pay().tip, 0); assert.equal(t.stars, stars);
      // Agreed is agreed: driving on does not change the price, nor does it end the trip.
      t.way = 1; for (let i = 0; i < 600; i++) t.update(1 / 60, still);
      assert.equal(t.over, null); assert.equal(t.pay().total, 200 * share);
      t.farewell(); assert.ok(t.lines.at(-1).text);
    }
  }
});

test('the student likes speed and dislikes dawdling', () => {
  assert.ok(ride('student', { v: 22 }).patience > ride('student', { v: 9 }).patience + 20);
});

test('misal spills in hard corners, the idol suffers on cobbles', () => {
  assert.ok(ride('misal', { v: 14, turn: 8 }).load < ride('misal', { v: 14, turn: 2 }).load - 20);
  assert.ok(ride('idol', { v: 14, surface: 'cobble' }).load < ride('idol', { v: 14 }).load - 10);
});

test('one crash counts once, and a gentle touch hardly at all', () => {
  const a = new Trip(job('idol'), DIST), b = new Trip(job('idol'), DIST);
  a.hit(0.6); const once = a.load; a.hit(0.6);
  assert.equal(a.load, once);
  b.hit(0.05);
  assert.ok(once < 75 && b.load > 90);
});

test('a little horn is manners, a lot is a nuisance', () => {
  const t = new Trip(job('office'), DIST);
  t.horn(); t.horn();
  assert.equal(t.patience, 100);
  for (let i = 0; i < 6; i++) t.horn();
  assert.ok(t.patience < 80);
});

test('everyone has something to say about every ending', () => {
  for (const p of Object.values(PEOPLE)) for (const k of [0, 1, 2, 3, 'start', 'hail', 'low']) assert.ok(p.say[k], `${p.name}: ${k}`);
  // The kadhi travels with Mr. Kulkarni, who does the talking at the end.
  for (const c of Object.keys(CARGO).filter((k) => k !== 'kadhi')) for (const k of [0, 1, 2, 3, 'start', 'hail', 'low']) assert.ok(CARGO[c].say[k], `${c}: ${k}`);
});

test('what the card says a customer wants is what they pay for', () => {
  const all = [...Object.keys(PEOPLE).map((person) => ({ id: 'x', person, name: 'A' })), ...Object.keys(CARGO).map((cargo) => ({ id: 'x', cargo, giver: ['A'] }))];
  const say = { fast: /fast|quick|dawdle/i, slow: /slow|gentl|peace|calm|under|above|hate/i };
  for (const j of all) {
    const n = needs(j), q = j.person ? PEOPLE[j.person] : CARGO[j.cargo], name = j.person || j.cargo;
    assert.ok(n.rules.length || n.max || n.min, `${name} has no hint`);
    assert.equal(n.max, q.fast || q.wind || 0, `${name}: wrong speed limit`);
    assert.ok(!(n.pace === 'fast' && n.max), `${name}: fast with a speed limit`);
    if (say[n.pace]) assert.match(q.wants, say[n.pace], `${name}: words and card disagree`);
    if (q.horn >= 5) assert.ok(n.rules.some((r) => r[0] === 'horn'), `${name} minds the horn`);
  }
});

test('the card warns while it is going wrong, and says afterwards what it cost', () => {
  const car = (o) => ({ ax: 0, ay: 0, speed: 12, slip: 0, gap: 0, surface: 'asphalt', ...o });
  const run = (job, c, secs) => { const t = new Trip({ id: 'x', group: 'city', base: 50, rate: 1, name: 'A', giver: ['A'], ...job }, 600); for (let i = 0; i < secs * 60; i++) t.update(1 / 60, car(c)); return t; };
  assert.equal(run({ person: 'family' }, {}, 5).alert, null);
  assert.equal(run({ person: 'family' }, { speed: 30 }, 2).alert, 'fast');
  assert.equal(run({ person: 'family' }, { speed: 30 }, 6).blame, 'went too fast');
  assert.equal(run({ person: 'family' }, { ay: 9 }, 2).alert, 'hard');
  assert.equal(run({ person: 'student' }, { speed: 3 }, 12).alert, 'time');
  assert.equal(run({ cargo: 'pots' }, { surface: 'dirt' }, 2).alert, 'bumps');
  assert.equal(run({ person: 'student' }, { speed: 20 }, 8).blame, '');
});
