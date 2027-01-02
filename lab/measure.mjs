// The numbers on the test page. node lab/measure.mjs car | node lab/measure.mjs traffic [now|glide|swing] [seed]
import { registerHooks } from 'node:module';
const root = new URL('../', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: `${root}vendor/three.module.js`, shortCircuit: true } : next(s, c)) });
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };
const load = (f) => import(root + f);
const { Car, STEP, hands } = await load('src/car.js'), { carSpec } = await load('src/data.js'), { FlowCar, GLIDE, SWING } = await load('lab/flow-car.js');
const [what = 'car', only, seed = 5] = process.argv.slice(2);

if (what === 'car') {
  const env = { ground: (x, z, c, o) => Object.assign(o, { y: 0, type: 'asphalt', gx: 0, gz: 0 }) };
  const drive = (c, sec, input, each) => { for (let i = 0; i < sec / STEP; i++) { Object.assign(c.input, { throttle: 0, brake: 0, steer: 0, handbrake: false }, input(i * STEP)); if (!(c instanceof FlowCar)) hands(c, STEP); c.step(STEP, env); each(c, i * STEP); } };
  for (const [name, feel] of [['now'], ['glide', GLIDE], ['swing', SWING]]) {
    const c = feel ? new FlowCar(carSpec('taxi'), feel) : new Car(carSpec('taxi'));
    // Right, left, right, left on full gas from 50 km/h: how suddenly the push on the people inside changes.
    const v = []; c.place(0, 0, 0, 0, 14); drive(c, 6, (t) => ({ steer: [1, -1, 1, -1][Math.floor(t / 1.5)] ?? 0, throttle: 1 }), (q) => v.push([q.vx, q.vz]));
    const a = v.slice(1).map((u, i) => [(u[0] - v[i][0]) / STEP, (u[1] - v[i][1]) / STEP]), jolt = Math.max(...a.slice(1).map((u, i) => Math.hypot(u[0] - a[i][0], u[1] - a[i][1]) / STEP));
    let stop = null; c.place(0, 0, 0, 0, 50 / 3.6); drive(c, 4, () => ({ brake: 1 }), (q) => { if (stop == null && q.vf < 0.15) stop = q.z; });
    console.log(`${name.padEnd(6)} sharpest jolt ${jolt.toFixed(0)} m/s³   stops from 50 km/h in ${stop.toFixed(1)} m`);
  }
} else {
  const W = await load('src/worlddef.js'), { RoadGraph } = await load('src/nav.js'), { Traffic } = await load('src/traffic.js'), { PUNE_TRAFFIC } = await load('src/vehicles.js'), { overlap } = await load('src/ahead.js'), { rng } = await load('src/util.js');
  const { FlowTraffic, GLIDE_TRAFFIC, SWING_TRAFFIC } = await load('lab/flow-traffic.js'), graph = new RoadGraph(W.roads), dt = 1 / 60;
  graph.uturn = 150;
  for (const name of only ? [only] : ['now', 'glide', 'swing']) {
    const scene = { add() {} }, shape = { get: () => null, soon() {} }, t = name === 'now' ? new Traffic(scene, graph, 54, PUNE_TRAFFIC) : new FlowTraffic(scene, graph, 54, PUNE_TRAFFIC, name === 'glide' ? GLIDE_TRAFFIC : SWING_TRAFFIC);
    t._shape = (c) => { c.shape = [shape, shape, shape]; c.fine = 2; }; t.R = rng(+seed);
    // The player's car stands out of the way in the middle of town.
    const p = W.ROAD.st16.path.point(480, 30, {}), me = new Car(carSpec('taxi')); me.place(p.x, 0, p.z, 0, 0);
    t.update(0, me, true); t.moving = true;
    const was = new Map(); let time = 0, hard = 0, pace = 0, still = 0, crash = 0;
    for (let i = 0; i < 30 / dt; i++) {
      t.update(dt, me);
      for (const c of t.cars) {
        const w = was.get(c); if (!c.on) { was.delete(c); continue; }
        const n = { x: c.x, z: c.z };
        if (w) { n.v = Math.hypot(c.x - w.x, c.z - w.z) / dt; time += dt; pace += (n.v / t._limit(c)) * dt; if (n.v < 0.5) still += dt; if (w.v != null && (n.v - w.v) / dt < -6) hard += dt; }
        was.set(c, n);
      }
      if (i % 6 === 0) for (const a of t.cars) for (const b of t.cars) if (a.on && b.on && a.id < b.id && overlap(a, b) > 0.15) crash++;
    }
    console.log(`${name.padEnd(6)} seed ${seed}   hard braking ${((hard / time) * 60).toFixed(2)} s per vehicle and minute   speed ${((pace / time) * 100).toFixed(0)}% of the limit   standing ${((still / time) * 100).toFixed(0)}%   inside each other ${crash}`);
  }
}
