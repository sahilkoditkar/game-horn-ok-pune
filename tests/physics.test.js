import test from 'node:test';
import assert from 'node:assert/strict';
import { Car, SURFACE } from '../src/car.js';
import { carSpec, CARS, HIRE } from '../src/data.js';
import { collideCars } from '../src/crash.js';

const DT = 1 / 120;
const flat = (type = 'asphalt') => ({ ground: (x, z, c, o) => Object.assign(o, { y: 0, type, gx: 0, gz: 0 }) });
const run = (car, sec, env, inp = {}) => {
  Object.assign(car.input, { throttle: 0, brake: 0, steer: 0, handbrake: false }, inp);
  for (let t = 0; t < sec; t += DT) car.step(DT, env);
};
const make = (id, v = 0) => { const c = new Car(carSpec(id)); c.place(0, 0, 0, 0, v); return c; };

test('every vehicle reaches its advertised top speed and no more', () => {
  for (const c of [...CARS, ...HIRE]) {
    const car = make(c.id);
    run(car, 70, flat(), { throttle: 1 });
    assert.ok(Math.abs(car.speed * 3.6 - c.top) < 4, `${c.id} ${car.speed * 3.6}`);
  }
});

test('steering right turns right, and full lock at speed runs wide', () => {
  const slow = make('taxi', 12), fast = make('taxi', 45);
  run(slow, 1, flat(), { steer: 1, throttle: 0.3 });
  assert.ok(slow.x < -1, 'right is -x when facing +z');
  run(fast, 1, flat(), { steer: 1, throttle: 0.3 });
  const radius = (c) => c.speed / Math.abs(c.r);
  assert.ok(radius(fast) > 5 * radius(slow), `bends of ${radius(slow).toFixed(0)} and ${radius(fast).toFixed(0)} m`);
  assert.ok(Math.abs(fast.slip) < 0.3, `not sideways: ${fast.slip}`);
});

test('handbrake starts a drift, throttle and steering hold it, letting go straightens the car', () => {
  for (const id of ['taxi', 'hatch', 'sedan']) {
    const car = make(id, 28);
    run(car, 0.55, flat(), { steer: -1, handbrake: true });
    assert.ok(car.slide > 0.9, `${id} slide ${car.slide}`);
    run(car, 2, flat(), { steer: -0.8, throttle: 1 });
    assert.ok(car.slip > 0.25 && car.slip < 1.1, `${id} holds ${car.slip}`);
    assert.ok(car.speed > 15, `${id} keeps speed ${car.speed}`);
    run(car, 1.5, flat());
    assert.ok(Math.abs(car.slip) < 0.05 && car.slide < 0.1, `${id} straightens ${car.slip} ${car.slide}`);
  }
});

test('leaving the road costs speed, on every loose surface', () => {
  const top = (id, type) => { const c = make(id, 30); run(c, 40, flat(type), { throttle: 1 }); return c.speed / c.spec.vTop; };
  for (const id of ['taxi', 'truck']) {
    const grass = top(id, 'grass'), dirt = top(id, 'dirt');
    assert.ok(grass < 0.8 && dirt < 0.97 && dirt > grass, `${id}: grass ${grass}, dirt ${dirt}`);
  }
});

test('a hit on the corner spins a car, momentum is conserved', () => {
  const a = make('hatch', 30), b = make('hatch', 10);
  b.x = 1.4; b.z = 3.8;
  const before = a.vz * a.mass + b.vz * b.mass;
  const hit = collideCars(a, b);
  assert.ok(hit && hit.power > 0.5);
  assert.ok(Math.abs(b.r) > 0.8, `spin ${b.r}`);
  assert.ok(Math.abs(a.vz * a.mass + b.vz * b.mass - before) < 1e-6 * before);
  assert.ok(b.vz > 12 && a.vz < 28);
});

test('kerbs jolt the car instead of launching it, and every surface keeps it on the ground', () => {
  for (const type of Object.keys(SURFACE)) {
    // A 14 cm step up, later a 14 cm step down.
    const env = { ground: (x, z, c, o) => Object.assign(o, { y: z > 20 && z < 60 ? 0.14 : 0, gx: 0, gz: 0, type }) };
    const c = new Car(carSpec('hatch'));
    c.place(0, 0, 0, 0, 20);
    let gap = 0;
    for (let i = 0; i < 480; i++) { c.input.throttle = 0.6; c.step(1 / 120, env); gap = Math.max(gap, c.gap); }
    assert.ok(Number.isFinite(c.y) && Number.isFinite(c.x), `${type}: position stays a number`);
    assert.ok(gap < 0.35, `${type}: rose ${gap.toFixed(2)} m`);
  }
});

test('a drop lands with an event and settles on the springs', () => {
  const env = { ground: (x, z, c, o) => Object.assign(o, { y: 0, gx: 0, gz: 0, type: 'asphalt' }) };
  const c = new Car(carSpec('hatch'));
  c.place(0, 1.5, 0, 0, 20);
  c.y = 1.5;
  for (let i = 0; i < 240; i++) c.step(1 / 120, env);
  assert.ok(c.hits.some((h) => h.type === 'land' && h.power > 0.2));
  assert.ok(Math.abs(c.y) < 0.02 && c.gap === 0);
});

test('the handbrake slows the car under power, a deep drift gains less than driving straight, opposite lock swings the tail across and letting go ends it', () => {
  const env = { ground: (x, z, c, o) => Object.assign(o, { y: 0, gx: 0, gz: 0, type: 'asphalt' }) };
  const run = (c, s, inp, f) => { Object.assign(c.input, { steer: 0, throttle: 0, brake: 0, handbrake: false }, inp); for (let i = 0; i < s * 120; i++) { c.step(1 / 120, env); f?.(c); } };
  for (const id of ['taxi', 'hatch', 'sedan']) {
    const a = new Car(carSpec(id));
    a.place(0, 0, 0, 0, 25);
    run(a, 1.5, { throttle: 1, handbrake: true });
    assert.ok(a.speed < 21, `${id}: handbrake ${a.speed}`);
    const b = new Car(carSpec(id));
    b.place(0, 0, 0, 0, 25);
    run(b, 0.45, { throttle: 1, handbrake: true, steer: -1 });
    const v = b.speed;
    run(b, 2.5, { throttle: 1, steer: -1 });
    const c = new Car(carSpec(id)); c.place(0, 0, 0, 0, v); run(c, 2.5, { throttle: 1 });
    assert.ok(b.slip > 0.25 && b.speed < c.speed - 2, `${id}: slip ${b.slip}, ${v} to ${b.speed}, straight ${c.speed}`);
    let other = 0;
    run(b, 1.2, { throttle: 1, steer: 1 }, (c) => { other = Math.min(other, c.slip); });
    assert.ok(other < -0.1 && other > -0.75, `${id}: swung to ${other}`);
    run(b, 1.6, { throttle: 0.5 });
    assert.ok(Math.abs(b.slip) < 0.08, `${id}: ends at ${b.slip}`);
  }
});

test('one key: holding the brake stops the car and then backs it up, the throttle turns that round', () => {
  for (const [id, stop, metres] of [['taxi', 1.3, 9.8], ['truck', 1.6, 11.8], ['zippy', 1.25, 9.2], ['deccan', 1.1, 8.4]]) {
    const drive = (c, inp, done) => {
      let t = 0;
      for (; t < 6 && !done(c); t += DT * 2) { Object.assign(c.input, { throttle: 0, brake: 0, steer: 0, handbrake: false }, inp); c.step(DT, flat()); c.step(DT, flat()); }
      return t;
    };
    const c = make(id, 50 / 3.6);
    const halt = drive(c, { brake: 1 }, (q) => q.vf < 0.15), z = c.z;
    assert.ok(halt < stop && z < metres, `${id} stops in ${halt.toFixed(2)} s, ${z.toFixed(1)} m`);
    assert.ok(drive(c, { brake: 1 }, (q) => q.vf < -2) < 0.7, `${id} backs up soon after`);
    drive(c, { brake: 1 }, (q) => q.vf < -5);
    assert.ok(drive(c, { throttle: 1 }, (q) => q.vf > 2) < 1.5, `${id} goes forward again`);
    // Letting go of the brake never makes the car creep backwards.
    const d = make(id, 8);
    drive(d, { brake: 1 }, (q) => q.vf < 0.15); const at = d.z;
    for (let i = 0; i < 120; i++) { Object.assign(d.input, { throttle: 0, brake: 0 }); d.step(DT, flat()); }
    assert.ok(d.z > at - 0.05 && Math.abs(d.vf) < 0.05, `${id} stands still`);
  }
});
