import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, guess, headway, overlap } from '../src/ahead.js';
import { Car, hands } from '../src/car.js';
import { carSpec } from '../src/data.js';

// Straight lanes on an open field: every driver follows the line it starts on.
const traffic = (player) => ({ me: guess({}, player), _lane: (c, d) => { const s = Math.sin(c.h0), k = Math.cos(c.h0), at = (c.x - c.x0) * s + (c.z - c.z0) * k + d; return { x: c.x0 + s * at + k * c.shift, z: c.z0 + k * at - s * c.shift }; } });
let ids = 0;
const driver = (x, z, h, v, more) => ({ id: ids++, x, z, h, x0: x, z0: z, h0: h, v, halfL: 2, halfW: 0.85, mass: 1100, shift: 0, aim: 0, stop: 0, yield: 0, edge: {}, ...more });
const player = (x, z, h, v) => { const c = new Car(carSpec('taxi')); c.place(x, 0, z, h, v); return c; };
/** Lets everybody drive for a while. Returns how deep two of them ever were in each other. */
function drive(cars, me, seconds, top = 12) {
  const t = traffic(me);
  let deep = 0;
  for (let n = 0; n < seconds * 30; n++) {
    me.x += me.vx / 30; me.z += me.vz / 30;
    guess(t.me, me);
    const all = [t.me, ...cars.filter((c) => c.way)];
    for (const c of cars) {
      if (n % 3 === 0) plan(t, c, all, top);
      c.shift += (c.aim - c.shift) * 0.1;
      c.v += Math.max(-9.5 / 30, Math.min(3.2 / 30, Math.min(top, c.room) - c.v));
      c.stop = c.v < 0.6 ? c.stop + 1 / 30 : 0;
      const q = t._lane(c, 6), want = Math.atan2(q.x - c.x, q.z - c.z);
      c.h += Math.max(-0.06, Math.min(0.06, want - c.h)) * (c.v > 0.3 ? 1 : 0);
      c.x += (Math.sin(c.h) * c.v) / 30; c.z += (Math.cos(c.h) * c.v) / 30;
    }
    for (const a of cars) { deep = Math.max(deep, overlap(a, me)); for (const b of cars) if (a !== b) deep = Math.max(deep, overlap(a, b)); }
  }
  return deep;
}
const away = () => player(900, 900, 0, 0);

test('two drivers who would meet at a crossing do not, and both get across', () => {
  for (const late of [0, 3, 6, -4]) {
    const a = driver(0, -45, 0, 12), b = driver(-45 + late, 0, Math.PI / 2, 12);
    assert.equal(drive([a, b], away(), 11), 0, `late by ${late}`);
    assert.ok(a.z > 5 && b.x > 5, `late by ${late}: ${a.z.toFixed(0)}, ${b.x.toFixed(0)}`);
  }
});

test('traffic gives way to the player crossing in front', () => {
  for (const z of [-30, -36, -42]) assert.equal(drive([driver(0, z, 0, 12)], player(-32, 0, Math.PI / 2, 11), 6), 0, `from ${z}`);
});

test('traffic goes round a player who stands in the road, but not into somebody coming the other way', () => {
  const a = driver(0, -60, 0, 12);
  assert.equal(drive([a], player(0, 0, 0, 0), 14), 0);
  assert.ok(a.z > 10, `got past: ${a.z}`);
  const c = driver(0, -45, 0, 12), d = driver(2.7, 60, Math.PI, 12);
  assert.equal(drive([c, d], player(0, 0, 0, 0), 9), 0);
});

test('the player is slowed down behind somebody, but not by somebody in the next lane', () => {
  const me = player(0, 0, 0, 14), t = guess({}, me), stop = (x, z) => ({ x, z, h: 0, v: 0, halfL: 2, halfW: 0.85, way: { n: 1, d: 2 } });
  assert.ok(headway(t, me, [stop(0, 14)], 5.5) < 11);
  assert.equal(headway(t, me, [stop(2.6, 14)], 5.5), Infinity);
  // Standing bumper to bumper it still knows somebody is there.
  const still = player(0, 0, 0, 0);
  assert.ok(headway(guess({}, still), still, [stop(0, 4.8)], 5.5) < 0.5);
});

test('a tap on the steering is a small correction, holding it turns in fully', () => {
  const env = { ground: (x, z, c, o) => Object.assign(o, { y: 0, type: 'asphalt', gx: 0, gz: 0 }) }, DT = 1 / 120;
  const go = (id, hold) => { const c = player(0, 0, 0, 14); c.setSpec(carSpec(id)); for (let t = 0; t < 1; t += DT) { Object.assign(c.input, { steer: t < hold ? 1 : 0, throttle: 0.25, brake: 0 }); hands(c, DT); c.step(DT, env); } return Math.abs(c.h); };
  for (const id of ['taxi', 'truck', 'zippy']) assert.ok(go(id, 0.15) < 0.06 && go(id, 1) > 0.25, `${id}: tap ${go(id, 0.15)}, held ${go(id, 1)}`);
});
