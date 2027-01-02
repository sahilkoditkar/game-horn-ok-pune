import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) }; // nothing is drawn here
// The page finds three.js through its import map; here it has to be told.
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (s, c, next) => (s === 'three' ? { url: '${three}', shortCircuit: true } : next(s, c));`)}`);
const W = await import('../src/worlddef.js'), { RoadGraph } = await import('../src/nav.js'), { Traffic } = await import('../src/traffic.js'), { PUNE_TRAFFIC } = await import('../src/vehicles.js');
const { STOP } = await import('../src/jobs.js'), { Car } = await import('../src/car.js'), { carSpec } = await import('../src/data.js'), { overlap } = await import('../src/ahead.js'), { rng, wrapAngle } = await import('../src/util.js');

const DT = 1 / 60, graph = new RoadGraph(W.roads);
graph.uturn = 260;
/** Traffic without anything to look at. The player's car stands beside the road. */
function street(count, seed) {
  const t = new Traffic({ add() {} }, graph, count, PUNE_TRAFFIC), none = { get: () => null, soon() {} }, p = W.ROAD.st16.path.point(480, 90, {}), me = new Car(carSpec('taxi'));
  t._shape = (c) => { c.shape = [none, none, none]; c.fine = 2; }; t.R = rng(seed);
  me.place(p.x, 0, p.z, 0, 0);
  return { t, me };
}
/** Runs it, and returns how the cars moved: top speed, seconds of hard braking, seconds in all, and how often two were in each other. */
function run({ t, me }, seconds, each) {
  const was = new Map(), o = { top: 0, hard: 0, time: 0, deep: 0 };
  for (let n = 0; n < seconds / DT; n++) {
    t.update(DT, me);
    for (const c of t.cars) {
      const w = was.get(c); if (!c.on) { was.delete(c); continue; }
      const q = { x: c.x, z: c.z };
      if (w) { q.v = Math.hypot(c.x - w.x, c.z - w.z) / DT; o.top = Math.max(o.top, q.v); o.time += DT; if ((q.v - w.v) / DT < -6) o.hard += DT; }
      was.set(c, q);
    }
    if (n % 12 === 0) for (const a of t.cars) for (const b of t.cars) if (a.on && b.on && a.id < b.id && overlap(a, b) > 0.15) o.deep++;
    if (each?.()) break;
  }
  return o;
}

test('traffic flows: nobody jumps, nobody drives through anybody, and hard braking is rare', () => {
  const s = street(54, 5);
  s.t.update(0, s.me, true); s.t.moving = true;
  const o = run(s, 15);
  assert.ok(o.time > 15 * 30, `${(o.time / 15).toFixed(0)} cars on the road`);
  assert.ok(o.top < 45, `fastest ${o.top.toFixed(0)} m/s`);
  assert.equal(o.deep, 0);
  assert.ok((o.hard / o.time) * 60 < 0.8, `${((o.hard / o.time) * 60).toFixed(2)} s of hard braking a minute`);
});

test('a hired driver stops at each place on the right side of the road, turning round where that is needed', () => {
  const s = street(0, 1), { t } = s, [c] = t.hire(1), goal = (id) => { const p = STOP[id]; return { ...graph.locate(W.ROAD[p.road], p.s), side: p.side ?? 1 }; };
  let at = goal('camp');
  c.duty = null;
  t.put(c, t.kinds.find((k) => k.box === 'rickshaw0'), at.edge, at.s, at.side);
  for (const id of ['station', 'kharadi', 'fc', 'aundh', 'camp']) {
    at = goal(id);
    const { legs } = graph.route({ edge: c.edge, s: Math.min(c.edge.s1, Math.max(c.edge.s0, c.s)) }, at, c.h);
    c.duty = { plan: legs.slice(1), goal: at }; t.send(c, legs[0].dir);
    const o = run(s, 240, () => c.duty.at), q = at.edge.road.path.point(at.s, at.side * (at.edge.road.path.hw * 0.48 + 1.5), {});
    assert.ok(c.duty.at, `${id}: got there`);
    assert.ok(Math.hypot(c.x - q.x, c.z - q.z) < 7, `${id}: ${Math.hypot(c.x - q.x, c.z - q.z).toFixed(1)} m off`);
    assert.ok(Math.cos(wrapAngle(c.h - q.h)) * at.side > 0.9, `${id}: faces the right way`);
    assert.ok(o.top < 30, `${id}: never jumped, ${o.top.toFixed(0)} m/s`);
  }
});

test('the one the player follows is found, and somebody in the other lane is not', () => {
  const s = street(0, 1), { t, me } = s, [a, b] = t.hire(2), road = W.ROAD.st16, e = graph.locate(road, 300).edge, off = road.path.hw * 0.48, kind = t.kinds.find((k) => k.box === 'rickshaw0');
  const p = road.path.point(e.s0 + 10, off, {});
  me.place(p.x, 0, p.z, p.h, 10);
  a.duty = b.duty = null;
  t.put(a, kind, e, e.s0 + 30, 1); t.put(b, kind, e, e.s0 + 24, -1);
  const l = t.leader(me, { road, s: e.s0 + 10, lat: off });
  assert.ok(l && l.gap > 14 && l.gap < 20, `gap ${l?.gap}`);
  a.on = false;
  assert.equal(t.leader(me, { road, s: e.s0 + 10, lat: off }), null);
});
