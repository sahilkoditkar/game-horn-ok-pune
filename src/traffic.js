// Traffic: ordinary drivers who follow the road graph, weave round each other and get out of shape when you hit them.
import * as THREE from 'three';
import { base, cityDist, LIMIT } from './worlddef.js';
import { collideCars } from './crash.js';
import { plan, guess, headway, overlap, reachOf } from './ahead.js';
import { bakedCar } from './carmodel.js';
import { LEVELS, NEAR, clayMat } from './clay.js';
import { CAR } from './data.js';
import { Shape, AHEAD, castAs } from './shapes.js';
import { rng, wrapAngle, clamp, damp, lerp } from './util.js';

const COLORS = ['#c9ced1', '#f1efe8', '#3b4048', '#8c1c2b', '#2f5f8a', '#6d7f6a', '#b58a4a', '#1f2226'];

const made = {};
const FRESH = { next: null, spin: 0, r: 0, hurt: 0, yield: 0, back: 0, shift: 0, stop: 0, still: 0, aim: 0, room: Infinity, think: 0, gives: null, way: null };

export class Traffic {
  /** @param kinds what drives about, with weights: see PUNE_TRAFFIC */
  constructor(scene, graph, count, kinds) {
    this.graph = graph;
    this.kinds = kinds.map((k) => ({ v: 1, ...CAR[k.id], ...k }));
    this.reach = 250; // how far away traffic may appear
    // Points along every road that carries traffic, to pick starting places from.
    this.spots = [];
    for (const e of graph.edges) if (e.road.kind !== 'dirt') for (let s = e.s0 + 6; s < e.s1 - 4; s += 18) { const p = e.road.path.at(s, {}); this.spots.push([e, s, p.x, p.z]); }
    this.close = []; this.look = 0; this.most = this.count = count;
    this.R = rng((Date.now() & 0xffff) + 1);
    this.cars = [];
    this.scene = scene;
    this.shapes = {}; // one of each kind, at each level of detail
    this.p = {}; this.o = {}; this.me = {}; this.all = [];
    for (let i = 0; i < count; i++) this._add({ wait: i * 0.12 });
  }
  _add(more) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), clayMat());
    mesh.castShadow = true;
    mesh.visible = false;
    mesh.rotation.order = 'YXZ';
    this.scene.add(mesh);
    const c = { mesh, id: this.cars.length, on: false, h: 0, x: 0, z: 0, y: 0, vx: 0, vz: 0, r: 0, spin: 0, wait: 0, ...more };
    castAs(mesh, () => c.shape && c.fine < 2 && c.shape[c.fine + 1].g);
    this.cars.push(c);
    return c;
  }
  /** Drivers with work to do: they are always on the road, however far away. others.js tells them where to go. */
  hire(n) { return Array.from({ length: n }, () => this._add({ hired: true })); }
  /** Gives a car another body, such as the same auto with somebody in it. */
  dress(c, k) {
    c.kind = k; c.halfL = k.len / 2; c.halfW = k.wid / 2; c.mass = k.mass; c.inertia = (k.mass * (k.len ** 2 + k.wid ** 2)) / 12;
    this._shape(c, k.box, (q) => this.built(k, q));
  }
  put(c, k, edge, s, dir) {
    this.dress(c, k);
    Object.assign(c, { on: true, edge, s, dir, ...FRESH, pick: this.R.range(0.92, 1.1) });
    for (let n = 0; n < 12 && !this._clear(c, 9); n++) c.s = clamp(s + (n % 2 ? -1 : 1) * (n + 2) * 6, edge.s0, edge.s1);
    const q = this._lane(c, 0);
    c.x = q.x; c.z = q.z; c.h = q.h; c.y = base(c.x, c.z); c.v = this._limit(c) * 0.8;
    c.vx = Math.sin(c.h) * c.v; c.vz = Math.cos(c.h) * c.v;
  }
  /** Is the place in the lane where c now belongs free, with r metres to spare? */
  _clear(c, r) { const q = this._lane(c, 0); return !this.cars.some((o) => o !== c && o.on && Math.hypot(o.x - q.x, o.z - q.z) < r + o.halfL); }
  /** How fast a hired car may go to stop at its goal, on the right side of the road. */
  _duty(c) {
    const d = c.duty, g = d.goal;
    c.kerb = false;
    if (d.at) { c.kerb = true; return 0; }
    if (c.edge !== g.edge || d.plan.length) return Infinity;
    const left = (g.s - c.s) * c.dir;
    if (c.dir !== g.side) {
      // It is across the road: turn round just past it.
      if (left < 1) { c.dir = -c.dir; c.s = clamp(g.s - c.dir * 15, g.edge.s0, g.edge.s1); c.next = null; }
      return Math.max(4, left * 0.5);
    }
    c.kerb = left < 26;
    if (left < 1.2 && c.v < 0.7) { d.at = true; c.v = 0; }
    return left < 0.9 ? 0 : Math.sqrt(4.4 * (left - 0.8)) + 0.4;
  }

  /** Vehicles take long to make: whatever is on the road at the start is made in full then, and a newcomer piece by piece. */
  _shape(c, id, make) {
    c.shape = this.shapes[id] ||= LEVELS.map((q) => new Shape(() => make(q)));
    if (!this.moving) for (const s of c.shape) s.get();
    c.fine = 2; c.mesh.geometry = c.shape[2].get();
  }
  /** Everything on wheels is made once and kept. */
  built(k, q) { return (made[k.box + q] ||= k.make(q)); }

  _dress(c) {
    const R = this.R, k = this._weighted();
    c.kind = k;
    c.halfL = k.len / 2; c.halfW = k.wid / 2; c.mass = k.mass;
    c.inertia = (k.mass * (k.len ** 2 + k.wid ** 2)) / 12;
const color = k.box ? '' : R.pick(COLORS), id = (k.box || k.id) + color;
    this._shape(c, id, (q) => (k.box ? this.built(k, q) : bakedCar(CAR[k.id], color, q)));
  }

  /** Which roads are near, and how many vehicles they can hold: open country has fewer roads, but one sees further. */
  _survey(player) {
    this.out = cityDist(player.x, player.z) > 70;
    this.reach = this.out ? 430 : 250;
    this.close = this.spots.filter(([, , x, z]) => Math.abs(x - player.x) < this.reach && Math.abs(z - player.z) < this.reach);
    this.most = Math.min(this.count, Math.round((this.close.length * 18) / (this.out ? 62 : 82)));
  }
  _spawn(c, player, first) {
    const R = this.R;
    for (let tries = 0; tries < 6 && this.close.length; tries++) {
      const [e, s] = R.pick(this.close), p = e.road.path.at(s, this.p), d = Math.hypot(p.x - player.x, p.z - player.z);
      if (d > this.reach || d < (first ? 45 : this.reach * 0.5)) continue;
      const dir = R() < 0.5 ? 1 : -1;
      if (this.cars.some((o) => o.on && Math.hypot(o.x - p.x, o.z - p.z) < 24)) continue;
      this._dress(c);
      Object.assign(c, { on: true, edge: e, s, dir, ...FRESH, pick: R.range(0.86, 1.08) });
      const q = this._lane(c, 0);
      c.x = q.x; c.z = q.z; c.h = q.h; c.y = base(c.x, c.z);
      c.v = this._limit(c) * 0.9;
      c.vx = Math.sin(c.h) * c.v; c.vz = Math.cos(c.h) * c.v;
      c.mesh.visible = true;
      return;
    }
  }

  _limit(c) { return LIMIT[c.edge.road.kind] * c.kind.v * c.pick; }

  /** Target point in the left-hand lane, `ahead` metres further on (looks past the junction). */
  _lane(c, ahead) {
    let e = c.edge, dir = c.dir, s = c.s + dir * ahead;
    if (ahead && (s > e.s1 || s < e.s0)) {
      const over = s > e.s1 ? s - e.s1 : e.s0 - s;
      if (!c.next) c.next = this._turn(c);
      e = c.next.edge; dir = c.next.dir;
      s = clamp(dir > 0 ? e.s0 + over : e.s1 - over, e.s0, e.s1);
    }
    const r = e.road, lane = r.kind === 'highway' ? (c.kind.v < 0.9 ? 5.7 : 5.4) : r.path.hw * 0.48, p = r.path.point(s, dir * Math.min(r.path.hw - 1, lane + (c.shift || 0)), this.o);
    return { x: p.x, z: p.z, h: dir > 0 ? p.h : wrapAngle(p.h + Math.PI) };
  }

  _turn(c) {
    const g = c.duty?.plan.shift(); if (g) return { edge: g.edge, dir: g.dir };
    const node = c.dir > 0 ? c.edge.b : c.edge.a, opts = [];
    for (const e of node.edges) {
      if (e === c.edge && node.edges.length > 1) continue;
      if (e.road.kind === 'dirt') continue;
      if (e.a === node) opts.push({ edge: e, dir: 1, w: e.road === c.edge.road ? 3 : 1 });
      if (e.b === node) opts.push({ edge: e, dir: -1, w: e.road === c.edge.road ? 3 : 1 });
    }
    if (!opts.length) return { edge: c.edge, dir: -c.dir };
    let r = this.R() * opts.reduce((a, o) => a + o.w, 0);
    for (const o of opts) { r -= o.w; if (r <= 0) return o; }
    return opts[0];
  }

  /** @returns contacts with the player: [{power, x, z}] */
  update(dt, player, first = false) {
    const hits = [];
    if (first || (this.look -= dt) < 0) { this.look = 0.8; this._survey(player); }
    let live = 0;
    guess(this.me, player);
    const all = this.all; all.length = 0; all.push(this.me);
    for (const c of this.cars) if (c.on) { if (!c.hired) live++; if (c.way) all.push(c); }
    for (const c of this.cars) {
      if (!c.on) { if (c.hired) continue; c.wait -= dt; if ((first || c.wait <= 0) && live < this.most) { c.wait = 0.5; this._spawn(c, player, first); if (c.on) live++; } continue; }
      const dp = Math.hypot(c.x - player.x, c.z - player.z);
      if (!c.hired) { if (dp > this.reach + 140 || (c.hurt > 6 && dp > 90)) { c.on = false; c.mesh.visible = false; continue; } } else c.mesh.visible = dp < 460;

      // Last resort for a jam: whoever has been stuck longest turns off somewhere, out of sight if possible.
      c.still = c.v < 1.2 ? c.still + dt : Math.max(0, c.still - dt * 0.4);
      const seen = (c.x - player.x) * Math.sin(player.h) + (c.z - player.z) * Math.cos(player.h) > -3 && dp < 40;
      if (c.duty?.at) c.still = 0;
      // Somebody with a customer gets past the trouble instead.
      if (c.hired && c.still > (dp < 90 ? 10 : 6)) this._hop(c);
      if (!c.hired && c.still > (seen ? 9 : 6)) { c.on = false; c.still = 0; c.mesh.visible = false; continue; }
      if (c.hurt > 0 && (c.spin > 0.02 || c.hurt < 1.6)) {
        // Knocked loose: slides to rest under friction.
        c.hurt += dt;
        const v = Math.hypot(c.vx, c.vz), k = Math.max(0, 1 - (7 * dt) / Math.max(0.1, v));
        c.vx *= k; c.vz *= k; c.r *= Math.exp(-1.6 * dt);
        c.spin = Math.max(0, c.spin - dt * 0.7);
        c.x += c.vx * dt; c.z += c.vz * dt; c.h = wrapAngle(c.h + c.r * dt);
        c.v = 0;
      } else {
        if (c.hurt) c.hurt += dt;
        const pr = c.edge.road.path;
        // Speed: the limit, corners ahead, junctions, and whoever is in front.
        let want = this._limit(c);
        if (c.duty) want = Math.min(want, this._duty(c)); else c.kerb = false;
        // Hooted at: hurry up and squeeze over.
        c.yield = Math.max(0, c.yield - dt);
        c.stop = c.v < 0.6 ? Math.min(6, c.stop + dt) : Math.max(0, c.stop - dt * 0.6);
        if (c.yield && !c.kerb) want *= 1.35;
        for (const a of [12, 28, 45]) { const k = Math.abs(pr.K[pr.wrapI(Math.round((c.s + c.dir * a) / pr.ds))] || 0); if (k > 0.002) want = Math.min(want, Math.sqrt(3.6 / k) + a * 0.12); }
        const left = c.dir > 0 ? c.edge.s1 - c.s : c.s - c.edge.s0;
        if (left < 45 && c.next && c.next.edge.road !== c.edge.road) want = Math.min(want, 6.5 + left * 0.3);
        // Ten times a second: what are the others up to, and which way round them?
        if ((c.think -= dt) <= 0) { c.think = 0.09 + (c.id % 3) * 0.01; plan(this, c, all, want); }
        c.shift = damp(c.shift, c.aim, 3, dt);
        want = Math.min(want, c.room);
        c.v += clamp(want - c.v, -(c.mass > 5000 ? 8 : 9.5) * dt, 3.2 * dt);
        const was = [c.x, c.z, c.h, c.s];
        if (c.back > 0) { c.back -= dt; this._reverse(c, all, dt); } else this._onward(c, all, was, dt);
      }
      if (dp < 14 && player.y - c.y < 1.6) {
        const vx = player.vx, vz = player.vz, cx = c.vx, cz = c.vz, soft = player.spin, turn = player.r, hit = collideCars(player, c);
        if (hit) {
          c.near = true;
          const dv = Math.hypot(player.vx - vx, player.vz - vz);
          if ((hit.dv || 0) < 2.6) {
            // A touch of bumpers or mirrors: everybody drives on.
            c.r = 0; c.spin = 0; player.spin = soft; player.r = clamp(player.r, turn - 0.25, turn + 0.25);
            c.v = Math.max(0, c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h)); c.think = 0;
          } else {
            c.r = clamp(c.r, -1.7, 1.7); player.r = clamp(player.r, -1.8, 1.8);
            c.hurt = 0.01; c.spin = Math.max(c.spin, 0.25);
          }
          // Whose fault was it? Whoever drove towards the other one faster.
          const dx = hit.x - player.x, dz = hit.z - player.z, n = Math.hypot(dx, dz) || 1;
          if (hit.dv > 0.8) hits.push({ ...hit, dv, theirs: -(cx * dx + cz * dz) / n > (vx * dx + vz * dz) / n + 1 });
        }
      }
      const y = base(c.x, c.z), e = 1.5, s = Math.sin(c.h), k = Math.cos(c.h);
      c.y = damp(c.y, y, 20, dt);
      const g = (base(c.x + s * e, c.z + k * e) - base(c.x - s * e, c.z - k * e)) / (2 * e);
      c.mesh.position.set(c.x, y + 0.02 + c.edge.road.lift, c.z);
      c.mesh.rotation.set(-Math.atan(g), c.h, 0);
      c.mesh.castShadow = dp < 85;
      c.fine = dp < NEAR.cars[0] + c.halfL ? 0 : dp < NEAR.cars[1] + c.halfL ? 1 : 2;
      for (let k = 0; k < c.fine; k++) { const left = dp - c.halfL - NEAR.cars[k]; if (left < AHEAD) c.shape[k].soon(left); }
      c.mesh.geometry = c.shape[c.fine].get();
    }
    return hits;
  }

  /** Forward, towards the line it chose. */
  _onward(c, all, was, dt) {
    c.s += c.dir * c.v * dt;
    if (c.s > c.edge.s1 || c.s < c.edge.s0) {
      const n = c.next || this._turn(c), over = c.s > c.edge.s1 ? c.s - c.edge.s1 : c.edge.s0 - c.s;
      c.edge = n.edge; c.dir = n.dir; c.next = null;
      c.s = n.dir > 0 ? n.edge.s0 + over : n.edge.s1 - over;
    }
    const aim = reachOf(c.v), q = this._lane(c, aim), want2 = Math.atan2(q.x - c.x, q.z - c.z), gap = Math.hypot(q.x - c.x, q.z - c.z);
    c.h = wrapAngle(c.h + clamp(wrapAngle(want2 - c.h), -1.8 * dt, 1.8 * dt) * (c.v > 0.3 ? 1 : 0));
    // Pull towards the lane point so nobody drifts off their line.
    const v = c.v * clamp(gap / aim, 0.4, 1.5);
    c.vx = Math.sin(c.h) * v; c.vz = Math.cos(c.h) * v;
    c.x += c.vx * dt; c.z += c.vz * dt;
    this._bumper(c, all, was);
    if (gap > 26) { c.x = lerp(c.x, q.x, dt * 1.5); c.z = lerp(c.z, q.z, dt * 1.5); }
  }
  /** A few metres back, if nobody is there. */
  _reverse(c, all, dt) {
    const x = c.x, z = c.z, d = Math.min(2, c.back * 3) * dt, s = Math.sin(c.h), k = Math.cos(c.h);
    c.v = 0; c.vx = -s * 2; c.vz = -k * 2;
    c.x -= s * d; c.z -= k * d;
    if (all.some((o) => o !== c && (o.x - x) * s + (o.z - z) * k < 0 && overlap(c, o))) { c.x = x; c.z = z; c.vx = c.vz = 0; c.back = 0; return; }
    c.s = clamp(c.s - c.dir * d, c.edge.s0, c.edge.s1); c.still = Math.max(0, c.still - dt);
  }
  /** The last word: nobody drives into anybody, whatever they had planned. */
  _bumper(c, all, [x, z, h, s]) {
    for (const o of all) {
      if (o === c || Math.abs(o.x - c.x) > 16 || Math.abs(o.z - c.z) > 16) continue;
      const deep = overlap(c, o);
      if (!deep) continue;
      const nx = c.x, nz = c.z, nh = c.h;
      c.x = x; c.z = z; c.h = h;
      // Coming apart is fine, and so is being driven into from behind.
      if (overlap(c, o) > deep || (o.x - x) * Math.sin(h) + (o.z - z) * Math.cos(h) < -c.halfL * 0.3 && o.v > c.v) { c.x = nx; c.z = nz; c.h = nh; continue; }
      if (c.s !== s && Math.abs(c.s - s) < 3) c.s = s;
      c.v = Math.min(c.v, 0.4); c.vx = c.vz = 0; c.think = 0;
      // Hooked on to each other: ease apart.
      if (!o.me && overlap(c, o)) { const dx = c.x - o.x, dz = c.z - o.z, n = 0.02 / (Math.hypot(dx, dz) || 1); c.x += dx * n; c.z += dz * n; }
      return;
    }
  }
  /** Stuck with work to do: carry on a little further along, where there is room. */
  _hop(c) {
    for (let d = 12; d < 64; d += 6) {
      c.shift = c.aim = 0;
      const q = this._lane(c, d), past = c.dir > 0 ? c.s + d - c.edge.s1 : c.edge.s0 - (c.s - d);
      if (this.cars.some((o) => o !== c && o.on && Math.hypot(o.x - q.x, o.z - q.z) < 6 + o.halfL)) continue;
      if (past > 0) { const n = c.next; c.edge = n.edge; c.dir = n.dir; c.next = null; c.s = n.dir > 0 ? Math.min(n.edge.s1, n.edge.s0 + past) : Math.max(n.edge.s0, n.edge.s1 - past); } else c.s += c.dir * d;
      Object.assign(c, { x: q.x, z: q.z, h: q.h, still: 0, stop: 0, v: 3, think: 0 });
      return;
    }
    c.still -= 2;
  }

  _weighted() {
    const f = this.out ? 'out' : 'w';
    let r = this.R() * this.kinds.reduce((a, k) => a + k[f], 0);
    for (const k of this.kinds) { r -= k[f]; if (r <= 0 && k[f]) return k; }
    return this.kinds[0];
  }

  /** How fast the player may go without driving into somebody, braking at b m/s². */
  ahead(player, b) { guess(this.me, player); const v = headway(this.me, player, this.all, b); guess(this.me, player); return v; }

  /** A horn: whoever is ahead of the player moves aside. Returns how many heard it. */
  hoot(player, reach = 34) {
    const s = Math.sin(player.h), k = Math.cos(player.h);
    let n = 0;
    for (const c of this.cars) {
      if (!c.on) continue;
      const dx = c.x - player.x, dz = c.z - player.z, f = dx * s + dz * k;
      if (f > 0 && f < reach && Math.abs(dx * k - dz * s) < 7) { c.yield = 3; n++; }
    }
    return n;
  }

  hide() { for (const c of this.cars) { c.on = false; c.mesh.visible = false; } }
}
