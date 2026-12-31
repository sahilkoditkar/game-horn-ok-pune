// The rules of Horn OK Pune: stops, routes, and how passengers and loads take different driving.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/worlddef.js';
import { RoadGraph } from '../src/nav.js';
import { STOPS, STOP, TOWNS, JOBS, TWISTS, OFFER, NEED, newShift, returnJob, inTown, fareFor, PEOPLE, CARGO, Trip, jobTitle } from '../src/jobs.js';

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

test('several customers wait at different corners, and somebody out there wants to come back', () => {
  for (const kind of KINDS) for (let n = 0; n < 60; n++) {
    const l = newShift(kind, [], dice(n)), is = (g) => l.filter((j) => j.group === g);
    assert.equal(is('city').length, OFFER.city); assert.equal(is('out').length, OFFER.out);
    assert.ok(NEED.city < OFFER.city && NEED.out < OFFER.out, 'there is a choice');
    const now = l.filter((j) => !j.last);
    for (const f of [(j) => j.from, (j) => j.person || j.cargo, (j) => j.to]) assert.equal(new Set(now.map(f)).size, now.length, `nothing twice: ${now.map(f)}`);
    for (const j of l) { assert.ok(STOP[j.from] && STOP[j.to] && j.from !== j.to && j.hail && jobTitle(j), JSON.stringify(j)); assert.equal(!!STOP[j.to].town, j.group === 'out'); }
  }
  for (const kind of KINDS) for (const t of TOWNS) { const b = returnJob(kind, t.id, [], dice(5)); assert.ok(b.back && b.from === t.id && !STOP[b.to].town, `${kind}: a way back from ${t.name}`); }
});

test('two shifts running have no customer in common, and nobody is left out for long', () => {
  for (const kind of KINDS) {
    const recent = [], rnd = dice(11), seen = new Set(), towns = new Set(), from = new Set(), fares = new Set(); let was = new Set();
    for (let n = 0; n < 12; n++) {
      const l = newShift(kind, recent, rnd).filter((j) => !j.last), now = new Set(l.map((j) => j.person || j.cargo));
      for (const id of now) { assert.ok(!was.has(id), `${id} is back at once`); seen.add(id); }
      for (const j of l) { fares.add(fareFor(j, 500)); if (j.group === 'out') towns.add(j.to); else from.add(j.from); }
      was = now;
    }
    const J = JOBS[kind];
    for (const [id] of [...J.city, ...J.out]) assert.ok(seen.has(id), `${id} turned up`);
    assert.equal(towns.size, TOWNS.length); assert.ok(from.size > 8 && fares.size > 25, `${from.size} corners, ${fares.size} fares`);
  }
});

test('leaving a shift early does not bring the same people back', () => {
  const recent = [], a = newShift('people', recent, dice(3)), b = newShift('people', recent, dice(3));
  assert.ok(a.filter((j) => b.some((k) => k.person === j.person && !j.last && !k.last)).length === 0);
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
