// The rules of Horn OK Pune: stops, routes, and how passengers and loads take different driving.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/worlddef.js';
import { RoadGraph } from '../src/nav.js';
import { STOPS, STOP, JOBS, PEOPLE, CARGO, Trip, destination, jobTitle } from '../src/jobs.js';

const ALL = [...JOBS.people, ...JOBS.cargo], job = (id) => ALL.find((j) => j.id === id);
const DIST = 400;
/** A ride at a steady speed with a bend of `turn` m/s² for 2 s in every 8. */
function ride(id, { v, turn = 0, surface = 'asphalt', dist = DIST }) {
  const t = new Trip(job(id), dist), dt = 1 / 60;
  for (let s = 0, k = 0; s < dist && !t.over; s += v * dt, k += dt) t.update(dt, { ax: 0, ay: k % 8 < 2 ? turn : 0, slip: 0, speed: v, vf: v, surface, gap: 0 });
  return t;
}

test('every stop stands on a road, with its customer on the pavement', () => {
  assert.equal(STOPS.length, new Set(STOPS.map((s) => s.id)).size);
  for (const s of STOPS) {
    assert.ok(W.index.near(s.x, s.z).edge < 0, `${s.name} is on the road`);
    assert.ok(W.index.near(s.wx, s.wz).edge > 0, `${s.name}: the customer is off the road`);
  }
});

test('every trip can be driven and is neither a hop nor a trek', () => {
  const g = new RoadGraph(W.roads), at = (s) => g.locate(W.ROAD[s.road], s.s);
  for (const j of ALL) for (const id of j.to) {
    const r = g.route(at(STOP[j.from]), at(STOP[id]));
    assert.ok(r?.pts.length, `${jobTitle(j)} to ${id}`);
    assert.ok(r.length > 250 && r.length < 1200, `${jobTitle(j)} to ${id}: ${Math.round(r.length)} m`);
  }
});

test('the GPS works from the last metres of a road that ends past its final junction', () => {
  const g = new RoadGraph(W.roads);
  for (const r of W.roads) for (const s of [1, r.path.length / 2, r.path.length - 1]) assert.ok(g.locate(r, s), `${r.id} at ${Math.round(s)} m`);
});

test('a different destination comes up from one shift to the next', () => {
  for (const j of ALL) assert.ok(new Set([0, 1, 2].map((n) => destination(j, n).id)).size > 1, j.id);
});

test('smooth driving earns three stars from everyone', () => {
  for (const j of ALL) { const t = ride(j.id, { v: j.id === 'student' ? 17 : 13, turn: 2.2 }); assert.equal(t.stars, 3, `${j.id}: patience ${t.patience.toFixed(0)}, load ${t.load.toFixed(0)}`); assert.ok(t.pay().tip > 0); }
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
  for (const c of ['misal', 'idol', 'crackers']) for (const k of [0, 1, 2, 3, 'start', 'hail', 'low']) assert.ok(CARGO[c].say[k], `${c}: ${k}`);
});
