// Traffic: ordinary drivers who follow the road graph. Every driver runs along one unbroken line: lanes are joined through the
// junctions by round bends, speed changes by easing on and off, and moving over is a long S and not a jump. They lean, squat
// and dive as they go, weave round each other, make room for the player and get out of shape when you hit them.
import * as THREE from 'three';
import { base, cityDist, LIMIT } from './worlddef.js';
import { collideCars } from './crash.js';
import { ease } from './car.js';
import { plan, guess, headway, overlap } from './ahead.js';
import { bakedCar } from './carmodel.js';
import { LEVELS, NEAR, clayMat } from './clay.js';
import { CAR } from './data.js';
import { Shape, AHEAD, castAs } from './shapes.js';
import { rng, wrapAngle, clamp, clamp01, damp, lerp } from './util.js';

const COLORS = ['#c9ced1', '#f1efe8', '#3b4048', '#8c1c2b', '#2f5f8a', '#6d7f6a', '#b58a4a', '#1f2226'];
/*
 * pull  how hard an ordinary car speeds up (m/s²)    side  how hard it corners (m/s²)
 * over  how quickly it changes line                  lean  how much bodies move
 */
const T = { pull: 3.4, side: 6, over: 2.5, lean: 1.8 };
const BEND = 20; // pieces in a bend
const SEE = 105; // metres of road each driver has planned

const made = {};
const FRESH = {
  spin: 0, r: 0, hurt: 0, yield: 0, back: 0, stop: 0, still: 0, think: 0, gives: null, way: null,
  legs: null, u: 0, ex: 0, ez: 0, off: false, // its line, how far along it is, and how far from it
  shift: 0, aim: 0, side: 0, sv: 0, acc: 0, a: 0, hv: 0, ay: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0,
};

/** A round bend from p to q, which point the ways hp and hq. back: all the way round. */
function curve(p, hp, q, hq, back) {
  const turn = Math.abs(wrapAngle(hq - hp)), D = Math.hypot(q.x - p.x, q.z - p.z), arm = turn < 0.1 ? D / 3 : ((4 / 3) * Math.tan(turn / 4) * D) / (2 * Math.sin(turn / 2)) * (back ? 1.7 : 1);
  const P = [p.x, p.x + Math.sin(hp) * arm, q.x - Math.sin(hq) * arm, q.x], R = [p.z, p.z + Math.cos(hp) * arm, q.z - Math.cos(hq) * arm, q.z], o = { x: [], z: [], h: [], d: [0], len: 0 };
  for (let i = 0; i <= BEND; i++) {
    const t = i / BEND, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], e = [u * u, 2 * u * t, t * t];
    o.x.push(w[0] * P[0] + w[1] * P[1] + w[2] * P[2] + w[3] * P[3]); o.z.push(w[0] * R[0] + w[1] * R[1] + w[2] * R[2] + w[3] * R[3]);
    o.h.push(Math.atan2(e[0] * (P[1] - P[0]) + e[1] * (P[2] - P[1]) + e[2] * (P[3] - P[2]), e[0] * (R[1] - R[0]) + e[1] * (R[2] - R[1]) + e[2] * (R[3] - R[2])));
    if (i) o.d.push((o.len += Math.hypot(o.x[i] - o.x[i - 1], o.z[i] - o.z[i - 1])));
  }
  return o;
}
const STRAIGHT = { shift: 0, aim: 0, side: 0, sv: 0, ex: 0, ez: 0 }; // right on its line
const flip = (h, dir) => (dir > 0 ? h : wrapAngle(h + Math.PI));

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
    this.p = {}; this.o = {}; this.q = {}; this.me = {}; this.all = [];
    this.clock = 0; this.bends = new Map();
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
    this._begin(c, 0.8);
  }
  /** Is the place in the lane where c now belongs free, with r metres to spare? */
  _clear(c, r) { const q = this._spot(c.edge, c.s, c.dir, c); return !this.cars.some((o) => o !== c && o.on && Math.hypot(o.x - q.x, o.z - q.z) < r + o.halfL); }
  /** On the road and rolling, at `share` of its speed. */
  _begin(c, share) {
    c.pull = T.pull * (c.mass > 5000 ? 0.62 : c.mass > 3000 ? 0.75 : 1); c.two = !!c.kind.box?.startsWith('scooter');
    c.legs = [this._leg(c, c.edge, c.dir, c.s)]; this._extend(c);
    const q = this.at(c, 0, 0, {});
    c.h = q.h; c.y = base(q.x, q.z); c.v = Math.min(this._limit(c) * share, this._bendSpeed(c));
    c.vx = Math.sin(c.h) * c.v; c.vz = Math.cos(c.h) * c.v;
    c.x = q.x - c.vx * 0.1; c.z = q.z - c.vz * 0.1;
  }

  // --- work to do: see others.js ------------------------------------------------------------------------------------
  /** Sets off on a new duty, in direction dir along the road it is on. */
  send(c, dir) {
    const b = c.legs[0].bend ? c.legs[0] : null;
    if (dir === c.dir) { const l = this._leg(c, c.edge, dir, c.s); if (b) c.legs = [b, l]; else { c.legs = [l]; c.u = 0; } } else {
      // Round it goes, from where it stands.
      const s = clamp(c.s + c.dir, c.edge.s0, c.edge.s1), q = this._spot(c.edge, s, dir, c), bend = curve(c, c.h, q, q.h, true);
      c.legs = [{ bend, edge: c.edge, dir, len: bend.len, turn: true }, this._leg(c, c.edge, dir, s)];
      Object.assign(c, { dir, s, u: 0, ...STRAIGHT });
    }
    this._extend(c); c.think = 0;
  }
  /** How fast a hired car may go to stop at its goal, on the right side of the road. */
  _duty(c) {
    const d = c.duty, stop = (left) => (left < 0.9 ? 0 : Math.sqrt(4.4 * (left - 0.8)) + 0.4);
    c.kerb = !!d.at;
    if (d.at) return 0;
    // It does not turn round across the player's nose: first it lets them go by.
    const i = c.legs.findIndex((l) => l.turn);
    if (i > 0 || (!i && c.u < 1)) {
      const { me } = this, b = c.legs[i].bend, dx = b.x[BEND / 2] - me.x, dz = b.z[BEND / 2] - me.z, D = Math.hypot(dx, dz);
      let to = -c.u; for (let j = 0; j < i; j++) to += c.legs[j].len;
      if (to < 40 && me.v > 2 && D < 14 + me.v * 5 && dx * Math.sin(me.h) + dz * Math.cos(me.h) > -6) return stop(to);
    }
    let left = -c.u;
    for (const l of c.legs) { if (l.goal != null) { left += l.goal; break; } left += l.len; }
    if (c.legs[c.legs.length - 1].goal == null) return Infinity;
    c.kerb = left < 28;
    if (left < 1.2 && c.v < 0.7) { d.at = true; c.v = c.a = 0; }
    return stop(left);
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
      this._begin(c, 0.9);
      c.mesh.visible = true;
      return;
    }
  }

  _limit(c) { return LIMIT[c.edge.road.kind] * c.kind.v * c.pick; }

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

  // --- the line each driver runs along ------------------------------------------------------------------------------
  /** Metres from the middle of the road to where c drives. */
  _off(road, c) { return road.kind === 'highway' ? (c.kind.v < 0.9 ? 5.7 : 5.4) : road.path.hw * 0.48; }
  /** A spot in the left-hand lane. */
  _spot(edge, s, dir, c) { const p = edge.road.path.point(s, dir * this._off(edge.road, c), {}); return { x: p.x, z: p.z, h: flip(p.h, dir) }; }
  /** A piece of lane from s to the end of the edge, or to where the work is: that is `goal` metres on. */
  _leg(c, edge, dir, s) {
    const l = { edge, dir, s, len: Math.max(0.1, ((dir > 0 ? edge.s1 : edge.s0) - s) * dir) }, d = c.duty;
    if (!d || d.at || d.plan.length || edge !== d.goal.edge) return l;
    const to = (d.goal.s - s) * dir;
    if (dir === d.goal.side) l.goal = clamp(to, 0, l.len);
    // It is across the road: turn round a little past it.
    else { l.len = clamp(to + 16, 3, Math.max(3, l.len - 4)); l.round = true; }
    return l;
  }
  /** A round bend from the end of one piece of road into the next, or null where the road simply goes on. Tighter when the work is just behind it. */
  _bend(a, b, c) {
    const g = c.duty?.goal, near = g && !c.duty.plan.length && g.edge === b.edge && g.side === b.dir ? (g.s - (b.dir > 0 ? b.edge.s0 : b.edge.s1)) * b.dir : 99;
    const key = `${a.edge.id}${a.dir}|${b.edge.id}${b.dir}|${c.kind.v < 0.9}|${near < 14 ? near.toFixed(0) : ''}`;
    if (this.bends.has(key)) return this.bends.get(key);
    const end = a.dir > 0 ? a.edge.s1 : a.edge.s0, start = b.dir > 0 ? b.edge.s0 : b.edge.s1, back = a.edge === b.edge && a.dir !== b.dir;
    const angle = Math.abs(wrapAngle(flip(b.edge.road.path.at(start + b.dir, {}).h, b.dir) - flip(a.edge.road.path.at(end - a.dir, {}).h, a.dir)));
    let bend = null;
    if (a.edge.road !== b.edge.road || back || angle > 0.2) {
      const want = back ? 3 : angle < 0.5 ? 11 : 8, ca = Math.min(a.edge.len * 0.45, want + (back ? 0 : this._off(b.edge.road, c))), off = this._off(a.edge.road, c), cb = Math.min(b.edge.len * 0.45, want + (back ? 0 : off), Math.max(near, off + 1));
      const p = this._spot(a.edge, end - a.dir * ca, a.dir, c), q = this._spot(b.edge, start + b.dir * cb, b.dir, c);
      bend = { ...curve(p, p.h, q, q.h, back), ca, cb };
    }
    this.bends.set(key, bend);
    return bend;
  }
  /** Lays out the road ahead: lane, bend, lane, and so on. */
  _extend(c) {
    let left = -c.u; for (const l of c.legs) left += l.len;
    for (let n = 0; left < SEE && n < 12; n++) {
      const a = c.legs[c.legs.length - 1];
      if (a.goal != null) { if (c.duty) return; a.goal = null; }
      if (a.round) {
        const s = a.s + a.dir * a.len, dir = -a.dir, p = this._spot(a.edge, s, a.dir, c), q = this._spot(a.edge, s, dir, c), bend = curve(p, p.h, q, q.h, true), l = this._leg(c, a.edge, dir, s);
        c.legs.push({ bend, edge: a.edge, dir, len: bend.len, turn: true }, l); left += bend.len + l.len;
        continue;
      }
      const b = this._turn({ edge: a.edge, dir: a.dir, duty: c.duty }), t = this._bend(a, b, c);
      if (t) {
        const cut = Math.min(t.ca, a.len - (c.legs.length === 1 ? Math.min(c.u, a.len) : 0));
        a.len -= cut; left -= cut;
        c.legs.push({ bend: t, edge: b.edge, dir: b.dir, len: t.len }); left += t.len;
      }
      const l = this._leg(c, b.edge, b.dir, (b.dir > 0 ? b.edge.s0 : b.edge.s1) + b.dir * (t ? t.cb : 0));
      c.legs.push(l); left += l.len;
    }
  }
  /** The line of c, d metres further on and `shift` metres towards the kerb: place, heading h, and how tightly it curves, k. */
  at(c, d, shift, o) {
    let i = 0, u = c.u + d;
    while (i < c.legs.length - 1 && u > c.legs[i].len) u -= c.legs[i++].len;
    const g = c.legs[i];
    if (g.bend) {
      const b = g.bend; let j = 1; while (j < BEND && b.d[j] < u) j++;
      const t = clamp01((u - b.d[j - 1]) / (b.d[j] - b.d[j - 1] || 1)), turn = wrapAngle(b.h[j] - b.h[j - 1]), h = b.h[j - 1] + turn * t;
      o.h = wrapAngle(h); o.k = turn / (b.d[j] - b.d[j - 1] || 1);
      o.x = lerp(b.x[j - 1], b.x[j], t) + Math.cos(h) * shift; o.z = lerp(b.z[j - 1], b.z[j], t) - Math.sin(h) * shift;
      return o;
    }
    const p = g.edge.road.path, lane = this._off(g.edge.road, c), q = p.point(g.s + g.dir * Math.min(u, g.len + 4), g.dir * Math.min(p.hw - 1, lane + shift), this.o);
    o.x = q.x; o.z = q.z; o.h = g.dir > 0 ? q.h : wrapAngle(q.h + Math.PI); o.k = q.k * g.dir;
    return o;
  }
  /** How fast the bends ahead can be taken, slowing for them in good time. */
  _bendSpeed(c) {
    const big = c.mass > 5000 ? 0.7 : 1, q = this.q;
    let v = 40;
    for (const d of [0, 3, 6, 10, 15, 21, 28, 36, 46, 58]) { const k = Math.abs(this.at(c, d, 0, q).k); if (k > 0.003) v = Math.min(v, Math.sqrt((T.side * big) / k + 3.6 * Math.max(0, d - 2))); }
    return v;
  }

  /** @returns contacts with the player: [{power, x, z}] */
  update(dt, player, first = false) {
    const hits = [];
    this.clock += dt;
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
      c.still = c.v < 0.8 && !c.duty?.at ? c.still + dt : Math.max(0, c.still - dt);
      const seen = (c.x - player.x) * Math.sin(player.h) + (c.z - player.z) * Math.cos(player.h) > -3 && dp < 60;
      // Somebody with a customer gets past the trouble instead.
      if (c.hired && c.still > (dp < 90 ? 10 : 6)) this._hop(c);
      if (!c.hired && c.still > (seen ? 14 : 7)) { c.on = false; c.still = 0; c.mesh.visible = false; continue; }

      if (c.hurt > 0 && (c.spin > 0.02 || c.hurt < 1.3)) this._loose(c, dt); else if (dt) { if (c.hurt) c.hurt += dt; this._drive(c, all, dt); }
      if (dp < 14 && player.y - c.y < 1.6) this._touch(c, player, hits);
      if (c.mesh.visible) this._draw(c, dp, dt);
    }
    return hits;
  }

  /** Knocked loose: slides to rest, and then finds its line again. */
  _loose(c, dt) {
    c.hurt += dt;
    const v = Math.hypot(c.vx, c.vz), k = Math.max(0, 1 - (6 * dt) / Math.max(0.1, v));
    c.vx *= k; c.vz *= k; c.r *= Math.exp(-1.8 * dt); c.spin = Math.max(0, c.spin - dt * 0.8);
    c.x += c.vx * dt; c.z += c.vz * dt; c.h = wrapAngle(c.h + c.r * dt);
    c.v = Math.max(0, c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h)); c.a = 0; c.ay = 0; c.sv = 0; c.off = true;
  }
  _rejoin(c) {
    let b = 0, bd = Infinity;
    for (let d = -Math.min(12, c.u); d < 30; d += 1) { const q = this.at(c, d, 0, this.q), e = Math.hypot(q.x - c.x, q.z - c.z); if (e < bd) { bd = e; b = d; } }
    c.u += b; c.shift = c.aim = 0;
    const q = this.at(c, 0, 0, this.q); c.ex = c.x - q.x; c.ez = c.z - q.z; c.off = false; c.hv = 0;
  }

  _drive(c, all, dt) {
    const q = this.q;
    if (c.off) this._rejoin(c);
    c.yield = Math.max(0, c.yield - dt);
    c.stop = c.v < 0.6 ? Math.min(6, c.stop + dt) : Math.max(0, c.stop - dt * 0.6);
    if ((c.think -= dt) <= 0) {
      c.think = 0.07 + (c.id % 3) * 0.01;
      this._extend(c);
      c.kerb = false;
      const want = Math.min(this._limit(c) * (c.yield ? 1.3 : 1), this._bendSpeed(c), c.duty ? this._duty(c) : Infinity), x = c.v / Math.max(0.5, want);
      // Pulls hard when far from its speed and less and less as it gets there; too fast, it eases off.
      plan(this, c, all, x < 1 && want > 0.3 ? c.pull * (1 - x ** 3) : -Math.min(5.5, (c.v - want) * 1.5 + (want > 0.3 ? 0 : 1)));
    }
    // The foot moves quickly only when it must.
    c.a = damp(c.a, clamp(c.acc, c.mass > 5000 ? -8 : -9.5, c.pull), c.acc < -5 ? 22 : c.acc < c.a ? 7 : 4, dt);
    c.v = Math.max(0, c.v + c.a * dt);
    const was = [c.x, c.z, c.h, c.u];
    let go = c.v;
    if (c.back > 0) { c.back -= dt; c.v = 0; c.a = 0; go = -Math.min(1.6, c.back * 2.5); }
    // On the inside of a bend the way is shorter than along the middle of the road: keep the speed even.
    this.at(c, 0, c.shift, q); const x0 = q.x, z0 = q.z; this.at(c, 3, c.shift, q);
    c.u = Math.max(0, c.u + (go * dt) / clamp(Math.hypot(q.x - x0, q.z - z0) / 3, 0.55, 1.7));
    while (c.legs.length > 1 && c.u > c.legs[0].len) {
      // Where two pieces do not quite meet, the difference is made good over the next few metres.
      const over = c.u - c.legs[0].len; c.u = c.legs[0].len; this.at(c, 0, c.shift, q); const x1 = q.x, z1 = q.z;
      c.legs.shift(); c.u = 0; this.at(c, 0, c.shift, q); c.ex += x1 - q.x; c.ez += z1 - q.z; c.u = over;
    }
    const g = c.legs[0]; c.edge = g.edge; c.dir = g.dir; c.s = g.bend ? c.legs[1].s : g.s + g.dir * c.u;
    // Moving over: a long S, only while rolling.
    const roll = clamp01(c.v / 6), W = T.over * (0.35 + 0.65 * roll), lane = { x: c.shift, v: c.sv };
    if (c.v > 0.3) { ease(lane, c.aim, W, dt); lane.v = clamp(lane.v, -0.4 * c.v, 0.4 * c.v); c.shift = lane.x; c.sv = lane.v; } else c.sv = 0;
    const near = Math.exp(-dt * 1.3 * clamp01(c.v / 4)); c.ex *= near; c.ez *= near;
    this.at(c, 0, c.shift, q);
    // Rounds off the corners between the short straight pieces a road is made of.
    const soft = 1 - Math.exp(-dt / 0.1), x = lerp(c.x, q.x + c.ex, soft), z = lerp(c.z, q.z + c.ez, soft), h = q.h + Math.atan(c.sv / Math.max(2.5, c.v));
    c.vx = (x - c.x) / dt; c.vz = (z - c.z) / dt; c.x = x; c.z = z;
    // The body swings round after the line it is on.
    if (c.v > 0.25 || c.back > 0) { const w = { x: wrapAngle(c.h - h), v: c.hv }; ease(w, 0, 7 + c.v * 0.35, dt); w.v = clamp(w.v, -2.4, 2.4); c.hv = w.v; c.h = wrapAngle(h + w.x); }
    const turn = wrapAngle(c.h - was[2]) / dt;
    c.r = damp(c.r, turn, 12, dt); c.ay = damp(c.ay, clamp(c.v * turn, -9, 9), 8, dt);
    this._hold(c, all, was);
  }

  /** The last word: nobody drives into anybody. It waits where it is instead of being put back. */
  _hold(c, all, [x, z, h, u]) {
    for (const o of all) {
      if (o === c || Math.abs(o.x - c.x) > 16 || Math.abs(o.z - c.z) > 16) continue;
      const deep = overlap(c, o); if (!deep) continue;
      const nx = c.x, nz = c.z, nh = c.h; c.x = x; c.z = z; c.h = h;
      const had = overlap(c, o), behind = (o.x - x) * Math.sin(h) + (o.z - z) * Math.cos(h) < -c.halfL * 0.3;
      if (had > deep + 1e-4 || behind) { c.x = nx; c.z = nz; c.h = nh; continue; }
      if (Math.abs(c.u - u) < 2) c.u = u;
      c.v *= 0.8; c.a = Math.min(c.a, 0); c.vx = c.vz = 0; c.sv = 0; c.hv = 0; c.back = 0;
      if (had && !o.me) { const dx = x - o.x, dz = z - o.z, n = 0.03 / (Math.hypot(dx, dz) || 1); c.ex += dx * n; c.ez += dz * n; c.x += dx * n; c.z += dz * n; }
      return;
    }
  }

  /** Stuck with work to do: carry on a little further along, where there is room. */
  _hop(c) {
    const goal = c.legs.findIndex((l) => l.goal != null);
    let most = Infinity; if (c.duty && goal >= 0) { most = c.legs[goal].goal - c.u; for (let i = 0; i < goal; i++) most += c.legs[i].len; }
    for (let d = 12; d < 64; d += 6) {
      const on = clamp(d, 0, Math.max(0, most)), q = this.at(c, on, 0, this.q);
      if (this.cars.some((o) => o !== c && o.on && Math.hypot(o.x - q.x, o.z - q.z) < 6 + o.halfL)) continue;
      Object.assign(c, { x: q.x, z: q.z, h: q.h, ...STRAIGHT, still: 0, stop: 0, v: Math.min(3, on), think: 0 });
      for (c.u += on; c.legs.length > 1 && c.u > c.legs[0].len; c.legs.shift()) c.u -= c.legs[0].len;
      return;
    }
    c.still -= 2;
  }

  /** Whoever the player is following in the same lane: { gap, v }, or null. */
  leader(car, near) {
    if (!near?.road) return null;
    const path = near.road.path, along = Math.cos(wrapAngle(car.h - path.at(near.s, this.q2 ||= {}).h)) < 0 ? -1 : 1;
    let best = null, bg = 90;
    for (const c of this.cars) {
      if (!c.on || c.edge.road !== near.road || (c.dir !== along && c.v > 0.6)) continue;
      let d = (c.s - near.s) * along; if (path.closed) d = ((d % path.length) + path.length * 1.5) % path.length - path.length / 2;
      const gap = d - c.halfL - car.halfL;
      if (d < 1 || gap > bg || Math.abs(c.dir * (this._off(near.road, c) + c.shift) - near.lat) > c.halfW + car.halfW + 0.15) continue;
      bg = gap; best = { gap, v: c.v };
    }
    return best;
  }

  /** Bumper to bumper with the player. */
  _touch(c, player, hits) {
    const vx = player.vx, vz = player.vz, cx = c.vx, cz = c.vz, soft = player.spin, turn = player.r, hit = collideCars(player, c);
    if (!hit) return;
    c.near = true;
    const dv = Math.hypot(player.vx - vx, player.vz - vz);
    if ((hit.dv || 0) < 2.6) {
      // A touch: both are nudged along and drive on.
      player.spin = soft; player.r = clamp(player.r, turn - 0.2, turn + 0.2); c.spin = 0;
      c.v = Math.max(0, c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h)); c.think = 0;
      if (!c.off) { const q = this.at(c, 0, c.shift, this.q); c.ex = c.x - q.x; c.ez = c.z - q.z; }
    } else { c.r = clamp(c.r, -1.6, 1.6); player.r = clamp(player.r, -1.5, 1.5); c.hurt = 0.01; c.spin = Math.max(c.spin, 0.25); }
    const dx = hit.x - player.x, dz = hit.z - player.z, n = Math.hypot(dx, dz) || 1;
    if (hit.dv > 0.8) hits.push({ ...hit, dv, theirs: -(cx * dx + cz * dz) / n > (vx * dx + vz * dz) / n + 1 });
  }

  _draw(c, dp, dt) {
    const y = base(c.x, c.z), e = 1.5, s = Math.sin(c.h), k = Math.cos(c.h), L = T.lean, heavy = c.mass > 3000 ? 1.25 : 1;
    c.y = damp(c.y, y, 20, dt);
    const g = (base(c.x + s * e, c.z + k * e) - base(c.x - s * e, c.z - k * e)) / (2 * e);
    // Two wheels lean into a bend, four lean out of it; noses dip and lift.
    const roll = c.two ? clamp(-Math.atan(c.ay / 9.8) * 0.9 * Math.sqrt(L), -0.5, 0.5) : clamp(c.ay * 0.009 * L * heavy, -0.11, 0.11), pitch = clamp(-c.a * 0.006 * L, -0.045, 0.06) * (c.two ? 0.6 : 1);
    c.rollV += ((roll - c.roll) * 60 - c.rollV * 9) * dt; c.roll += c.rollV * dt;
    c.pitchV += ((pitch - c.pitch) * 70 - c.pitchV * 9) * dt; c.pitch += c.pitchV * dt;
    c.mesh.position.set(c.x, y + 0.02 + c.edge.road.lift, c.z);
    c.mesh.rotation.set(-Math.atan(g) + c.pitch, c.h, c.roll);
    c.mesh.castShadow = dp < 85;
    c.fine = dp < NEAR.cars[0] + c.halfL ? 0 : dp < NEAR.cars[1] + c.halfL ? 1 : 2;
    for (let i = 0; i < c.fine; i++) { const left = dp - c.halfL - NEAR.cars[i]; if (left < AHEAD) c.shape[i].soon(left); }
    c.mesh.geometry = c.shape[c.fine].get();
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
