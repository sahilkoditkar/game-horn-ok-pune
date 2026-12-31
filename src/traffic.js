// Ambient traffic: ordinary drivers who follow the road graph and get out of shape when you hit them.
import * as THREE from 'three';
import { base, cityDist, LIMIT } from './worlddef.js';
import { collideCars } from './crash.js';
import { bakedCar } from './carmodel.js';
import { LEVELS, NEAR, clayMat } from './clay.js';
import { CAR } from './data.js';
import { rng, wrapAngle, clamp, damp, lerp } from './util.js';

const COLORS = ['#c9ced1', '#f1efe8', '#3b4048', '#8c1c2b', '#2f5f8a', '#6d7f6a', '#b58a4a', '#1f2226'];

const made = {};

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
    this.p = {}; this.o = {};
    for (let i = 0; i < count; i++) this._add({ wait: i * 0.12 });
  }
  _add(more) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), clayMat());
    mesh.castShadow = true;
    mesh.visible = false;
    mesh.rotation.order = 'YXZ';
    this.scene.add(mesh);
    const c = { mesh, on: false, h: 0, x: 0, z: 0, y: 0, vx: 0, vz: 0, r: 0, spin: 0, wait: 0, ...more };
    this.cars.push(c);
    return c;
  }
  /** Drivers with work to do: they are always on the road, however far away. others.js tells them where to go. */
  hire(n) { return Array.from({ length: n }, () => this._add({ hired: true })); }
  /** Gives a car another body, such as the same auto with somebody in it. */
  dress(c, k) {
    c.kind = k; c.halfL = k.len / 2; c.halfW = k.wid / 2; c.mass = k.mass; c.inertia = (k.mass * (k.len ** 2 + k.wid ** 2)) / 12;
    c.shape = this.shapes[k.box] ||= LEVELS.map((q) => this.built(k, q));
    c.mesh.geometry = c.shape[2];
  }
  put(c, k, edge, s, dir) {
    this.dress(c, k);
    Object.assign(c, { on: true, edge, s, dir, next: null, spin: 0, r: 0, hurt: 0, near: false, pick: this.R.range(0.92, 1.1), yield: 0, shift: 0, stop: 0, still: 0 });
    const q = this._lane(c, 0);
    c.x = q.x; c.z = q.z; c.h = q.h; c.y = base(c.x, c.z); c.v = this._limit(c) * 0.8;
    c.vx = Math.sin(c.h) * c.v; c.vz = Math.cos(c.h) * c.v;
  }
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

  /** Everything on wheels is made once and kept. */
  built(k, q) { return (made[k.box + q] ||= k.make(q)); }

  _dress(c) {
    const R = this.R, k = this._weighted();
    c.kind = k;
    c.yield = 0; c.shift = 0; c.stop = 0; c.still = 0;
    c.halfL = k.len / 2; c.halfW = k.wid / 2; c.mass = k.mass;
    c.inertia = (k.mass * (k.len ** 2 + k.wid ** 2)) / 12;
const color = k.box ? '' : R.pick(COLORS), id = (k.box || k.id) + color;
    c.shape = this.shapes[id] ||= LEVELS.map((q) => (k.box ? this.built(k, q) : bakedCar(CAR[k.id], color, q)));
    c.mesh.geometry = c.shape[2];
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
      if (this.cars.some((o) => o.on && Math.hypot(o.x - p.x, o.z - p.z) < 14)) continue;
      this._dress(c);
      Object.assign(c, { on: true, edge: e, s, dir, spin: 0, r: 0, hurt: 0, near: false, pick: R.range(0.86, 1.08) });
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
    for (const c of this.cars) if (c.on && !c.hired) live++;
    for (const c of this.cars) {
      if (!c.on) { if (c.hired) continue; c.wait -= dt; if ((first || c.wait <= 0) && live < this.most) { c.wait = 0.5; this._spawn(c, player, first); if (c.on) live++; } continue; }
      const dp = Math.hypot(c.x - player.x, c.z - player.z);
      if (!c.hired) { if (dp > this.reach + 140 || (c.hurt > 6 && dp > 90)) { c.on = false; c.mesh.visible = false; continue; } } else c.mesh.visible = dp < 460;

      // Last resort for a jam: whoever has been stuck longest turns off somewhere, out of sight if possible.
      c.still = c.v < 1.2 ? c.still + dt : Math.max(0, c.still - dt * 0.4);
      const seen = (c.x - player.x) * Math.sin(player.h) + (c.z - player.z) * Math.cos(player.h) > -3 && dp < 40;
      if (c.duty?.at) c.still = 0;
      // Somebody with a customer gets past the trouble instead.
      if (c.hired && c.still > (dp < 90 ? 10 : 6)) { c.s = clamp(c.s + c.dir * 14, c.edge.s0, c.edge.s1); const q = this._lane(c, 0); c.x = q.x; c.z = q.z; c.h = q.h; c.still = 0; c.v = 3; }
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
        c.yield = Math.max(0, (c.yield || 0) - dt);
        // Stuck for a while, or hooted at: stop queueing politely and edge round whatever is in the way.
        const jam = (c.yield > 0 || c.stop > 2.5), px = player.x - c.x, pz = player.z - c.z, fh = Math.sin(c.h), ch = Math.cos(c.h), pf = px * fh + pz * ch, pl = px * ch - pz * fh;
        c.stop = c.v < 0.6 ? Math.min(5, (c.stop || 0) + dt) : Math.max(0, (c.stop || 0) - dt * 0.6);
        // Somebody standing in the road is overtaken in good time, not queued behind.
        const parked = player.speed < 1.5 && pf > -5 && pf < 24 && Math.abs(pl) < 4.5 && !(c.kerb && (c.duty.goal.s - c.s) * c.dir < pf);
        const ahead = (parked || jam) && pf > (parked ? -5 : -3) && pf < (parked ? 24 : 16) && Math.abs(pl) < 4.5;
        c.shift = damp(c.shift || 0, ahead ? (pl > 0 ? -3.2 : 2.4) : c.yield || c.kerb ? 2.4 : 0, 2.5, dt);
        if (c.yield && !c.kerb) want *= 1.35;
        for (const a of [12, 28, 45]) { const k = Math.abs(pr.K[pr.wrapI(Math.round((c.s + c.dir * a) / pr.ds))] || 0); if (k > 0.002) want = Math.min(want, Math.sqrt(3.6 / k) + a * 0.12); }
        const left = c.dir > 0 ? c.edge.s1 - c.s : c.s - c.edge.s0;
        if (left < 45 && c.next && c.next.edge.road !== c.edge.road) want = Math.min(want, 6.5 + left * 0.3);
        const fx = Math.sin(c.h), fz = Math.cos(c.h);
        // The player may be sideways across the road, turning round: how wide and how long are they from here?
        const as = Math.abs(Math.sin(player.h - c.h)), ac = Math.abs(Math.cos(player.h - c.h)), wide = player.halfL * as + player.halfW * ac, long = player.halfL * ac + player.halfW * as;
        const block = (o, len, vf, side = 1.9, tight = false) => { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && f < 34 && l < (tight ? c.halfW + player.halfW + 0.25 : side)) want = Math.min(want, Math.max(0, vf + (f - len - c.halfL - 4) * 0.55)); };
        block(player, long, Math.max(0, player.vx * fx + player.vz * fz), Math.max(1.9, c.halfW + wide + 0.2), jam || (parked && ac > 0.9));
        if (jam && !c.duty?.at && pf - player.halfL - c.halfL > 0.8) want = Math.max(want, 2);
        if (!jam) for (const o of this.cars) if (o !== c && o.on && Math.abs(o.x - c.x) < 36 && Math.abs(o.z - c.z) < 36 && Math.cos(o.h - c.h) > 0) block(o, o.halfL, Math.max(0, o.vx * fx + o.vz * fz));
        c.v += clamp(want - c.v, -9 * dt, 3.2 * dt);
        c.s += c.dir * c.v * dt;
        if (c.s > c.edge.s1 || c.s < c.edge.s0) {
          const n = c.next || this._turn(c), over = c.s > c.edge.s1 ? c.s - c.edge.s1 : c.edge.s0 - c.s;
          c.edge = n.edge; c.dir = n.dir; c.next = null;
          c.s = n.dir > 0 ? n.edge.s0 + over : n.edge.s1 - over;
        }
        const q = this._lane(c, 7), want2 = Math.atan2(q.x - c.x, q.z - c.z), gap = Math.hypot(q.x - c.x, q.z - c.z);
        c.h = wrapAngle(c.h + clamp(wrapAngle(want2 - c.h), -1.8 * dt, 1.8 * dt) * (c.v > 0.3 ? 1 : 0));
        // Pull towards the lane point so nobody drifts off their line.
        const v = c.v * clamp(gap / 7, 0.4, 1.5);
        c.vx = Math.sin(c.h) * v; c.vz = Math.cos(c.h) * v;
        c.x += c.vx * dt; c.z += c.vz * dt;
        if (gap > 26) { c.x = lerp(c.x, q.x, dt * 1.5); c.z = lerp(c.z, q.z, dt * 1.5); }
      }
      if (dp < 14 && player.y - c.y < 1.6) {
        const vx = player.vx, vz = player.vz, hit = collideCars(player, c);
        if (hit) {
          c.r = clamp(c.r, -1.7, 1.7); player.r = clamp(player.r, -1.8, 1.8);
          c.hurt = 0.01; c.near = true;
          c.spin = Math.max(c.spin, 0.25);
          if (hit.power > 0.02) hits.push({ ...hit, dv: Math.hypot(player.vx - vx, player.vz - vz) });
        }
      }
      const y = base(c.x, c.z), e = 1.5, s = Math.sin(c.h), k = Math.cos(c.h);
      c.y = damp(c.y, y, 20, dt);
      const g = (base(c.x + s * e, c.z + k * e) - base(c.x - s * e, c.z - k * e)) / (2 * e);
      c.mesh.position.set(c.x, y + 0.02 + c.edge.road.lift, c.z);
      c.mesh.rotation.set(-Math.atan(g), c.h, 0);
      c.mesh.castShadow = dp < 85;
      c.mesh.geometry = c.shape[dp < NEAR.cars[0] + c.halfL ? 0 : dp < NEAR.cars[1] + c.halfL ? 1 : 2];
    }
    return hits;
  }

  _weighted() {
    const f = this.out ? 'out' : 'w';
    let r = this.R() * this.kinds.reduce((a, k) => a + k[f], 0);
    for (const k of this.kinds) { r -= k[f]; if (r <= 0 && k[f]) return k; }
    return this.kinds[0];
  }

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
