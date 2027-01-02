// Traffic that flows: every driver runs along one unbroken line. Lanes are joined through the junctions by round bends,
// speed changes by easing on and off, and moving over is a long S and not a jump. Vehicles lean, squat and dive as they go.
import { Traffic } from '../src/traffic.js';
import { base } from '../src/worlddef.js';
import { collideCars } from '../src/crash.js';
import { guess, overlap } from '../src/ahead.js';
import { NEAR } from '../src/clay.js';
import { AHEAD } from '../src/shapes.js';
import { clamp, clamp01, damp, lerp, smoothstep, wrapAngle } from '../src/util.js';
import { consider } from './flow-ahead.js';
import { ease } from './flow-car.js';

/*
 * pull   how hard an ordinary car speeds up (m/s²)     side   how hard it corners (m/s²)
 * time   seconds kept to the one in front              part   how far it moves over for the player (m), from `sees` metres away
 * weave  how much it wanders in its lane (m)           over   how quickly it changes line
 * lean   how much bodies move
 */
export const GLIDE_TRAFFIC = { pull: 2.5, side: 4.4, time: 0.85, part: 1.1, sees: 26, weave: 0.1, over: 1.9, lean: 1 };
export const SWING_TRAFFIC = { pull: 3.4, side: 6, time: 0.55, part: 2.2, sees: 40, weave: 0.32, over: 2.5, lean: 1.8 };

const BEND = 20; // pieces in a bend
const SEE = 105; // metres of road each driver has planned

export class FlowTraffic extends Traffic {
  constructor(scene, graph, count, kinds, style) {
    super(scene, graph, count, kinds);
    this.style = style; this.clock = 0; this.bends = new Map(); this.q = {};
  }

  // --- the line each driver runs along -----------------------------------------------------------------------------
  _off(road, c) { return road.kind === 'highway' ? (c.kind.v < 0.9 ? 5.7 : 5.4) : road.path.hw * 0.48; }
  /** A round bend from the end of one piece of road into the next, or null where the road simply goes on. */
  _bend(a, b, c) {
    const key = `${a.edge.id}${a.dir}|${b.edge.id}${b.dir}|${c.kind.v < 0.9}`;
    if (this.bends.has(key)) return this.bends.get(key);
    const end = a.dir > 0 ? a.edge.s1 : a.edge.s0, start = b.dir > 0 ? b.edge.s0 : b.edge.s1, flip = (h, d) => (d > 0 ? h : wrapAngle(h + Math.PI));
    const ha = flip(a.edge.road.path.at(end - a.dir, {}).h, a.dir), hb = flip(b.edge.road.path.at(start + b.dir, {}).h, b.dir), T = Math.abs(wrapAngle(hb - ha)), back = a.edge === b.edge && a.dir !== b.dir;
    let bend = null;
    if (a.edge.road !== b.edge.road || back || T > 0.2) {
      const la = this._off(a.edge.road, c), lb = this._off(b.edge.road, c), want = back ? 3 : T < 0.5 ? 11 : 8;
      const ca = Math.min(a.edge.len * 0.45, want + (back ? 0 : lb)), cb = Math.min(b.edge.len * 0.45, want + (back ? 0 : la));
      const p = a.edge.road.path.point(end - a.dir * ca, a.dir * la, {}), q = b.edge.road.path.point(start + b.dir * cb, b.dir * lb, {}), hp = flip(p.h, a.dir), hq = flip(q.h, b.dir);
      const turn = Math.abs(wrapAngle(hq - hp)), D = Math.hypot(q.x - p.x, q.z - p.z), arm = turn < 0.1 ? D / 3 : ((4 / 3) * Math.tan(turn / 4) * D) / (2 * Math.sin(turn / 2)) * (back ? 1.7 : 1);
      const P = [p.x, p.x + Math.sin(hp) * arm, q.x - Math.sin(hq) * arm, q.x], R = [p.z, p.z + Math.cos(hp) * arm, q.z - Math.cos(hq) * arm, q.z];
      bend = { x: [], z: [], h: [], d: [0], ca, cb, len: 0 };
      for (let i = 0; i <= BEND; i++) {
        const t = i / BEND, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], e = [u * u, 2 * u * t, t * t];
        bend.x.push(w[0] * P[0] + w[1] * P[1] + w[2] * P[2] + w[3] * P[3]); bend.z.push(w[0] * R[0] + w[1] * R[1] + w[2] * R[2] + w[3] * R[3]);
        const dx = e[0] * (P[1] - P[0]) + e[1] * (P[2] - P[1]) + e[2] * (P[3] - P[2]), dz = e[0] * (R[1] - R[0]) + e[1] * (R[2] - R[1]) + e[2] * (R[3] - R[2]);
        bend.h.push(Math.atan2(dx, dz));
        if (i) bend.d.push((bend.len += Math.hypot(bend.x[i] - bend.x[i - 1], bend.z[i] - bend.z[i - 1])));
      }
    }
    this.bends.set(key, bend);
    return bend;
  }
  /** Lays out the road ahead: lane, bend, lane, and so on. */
  _extend(c) {
    let left = -c.u; for (const g of c.legs) left += g.len;
    for (let n = 0; left < SEE && n < 12; n++) {
      const a = c.legs[c.legs.length - 1], b = this._turn({ edge: a.edge, dir: a.dir, duty: c.duty }), t = this._bend(a, b, c);
      if (t) {
        const cut = Math.min(t.ca, a.len - (c.legs.length === 1 ? Math.min(c.u, a.len) : 0));
        a.len -= cut; left -= cut;
        c.legs.push({ bend: t, edge: b.edge, dir: b.dir, len: t.len }); left += t.len;
      }
      const from = (b.dir > 0 ? b.edge.s0 : b.edge.s1) + b.dir * (t ? t.cb : 0), len = Math.abs((b.dir > 0 ? b.edge.s1 : b.edge.s0) - from);
      c.legs.push({ edge: b.edge, dir: b.dir, s: from, len }); left += len;
    }
  }
  _start(c) { c.legs = [{ edge: c.edge, dir: c.dir, s: c.s, len: Math.abs((c.dir > 0 ? c.edge.s1 : c.edge.s0) - c.s) }]; c.u = 0; c.ex = c.ez = 0; this._extend(c); }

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
  /** For the parts of the old traffic that ask where a lane is. */
  _lane(c, d) { if (!c.legs) this._start(c); const q = this.at(c, d, c.shift || 0, {}); return { x: q.x, z: q.z, h: q.h }; }

  _spawn(c, player, first) {
    c.legs = null; super._spawn(c, player, first);
    if (!c.on) return;
    const big = c.mass > 5000;
    Object.assign(c, { u: 0, side: 0, sv: 0, acc: 0, a: 0, hv: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0, ay: 0, vc: 30, pull: this.style.pull * (big ? 0.62 : c.mass > 3000 ? 0.75 : 1), two: c.kind.box?.startsWith('scooter') });
    c.v = Math.min(c.v, this._bendSpeed(c));
    c.x -= Math.sin(c.h) * c.v * 0.1; c.z -= Math.cos(c.h) * c.v * 0.1;
  }

  /** How fast the bends ahead can be taken, slowing for them in good time. */
  _bendSpeed(c) {
    const big = c.mass > 5000 ? 0.7 : 1, q = this.q;
    let v = 40;
    for (const d of [0, 3, 6, 10, 15, 21, 28, 36, 46, 58]) { const k = Math.abs(this.at(c, d, 0, q).k); if (k > 0.003) v = Math.min(v, Math.sqrt((this.style.side * big) / k + 3.6 * Math.max(0, d - 2))); }
    return v;
  }

  update(dt, player, first = false) {
    const hits = [], T = this.style;
    this.clock += dt;
    if (first || (this.look -= dt) < 0) { this.look = 0.8; this._survey(player); }
    let live = 0;
    guess(this.me, player);
    const all = this.all; all.length = 0; all.push(this.me);
    for (const c of this.cars) if (c.on) { live++; if (c.way) all.push(c); }
    for (const c of this.cars) {
      if (!c.on) { c.wait -= dt; if ((first || c.wait <= 0) && live < this.most) { c.wait = 0.5; this._spawn(c, player, first); if (c.on) live++; } continue; }
      const dp = Math.hypot(c.x - player.x, c.z - player.z);
      if (dp > this.reach + 140 || (c.hurt > 6 && dp > 90)) { c.on = false; c.mesh.visible = false; continue; }
      c.still = c.v < 0.8 ? c.still + dt : Math.max(0, c.still - dt);
      const seen = (c.x - player.x) * Math.sin(player.h) + (c.z - player.z) * Math.cos(player.h) > -3 && dp < 60;
      if (c.still > (seen ? 14 : 7)) { c.on = false; c.still = 0; c.mesh.visible = false; continue; }

      if (c.hurt > 0 && (c.spin > 0.02 || c.hurt < 1.3)) this._loose(c, dt); else { if (c.hurt) c.hurt += dt; this._drive(c, all, dt); }
      if (dp < 14 && player.y - c.y < 1.6) this._touch(c, player, hits);
      this._draw(c, dp, dt);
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
    const T = this.style, q = this.q;
    if (c.off) this._rejoin(c);
    c.yield = Math.max(0, c.yield - dt);
    c.stop = c.v < 0.6 ? Math.min(6, c.stop + dt) : Math.max(0, c.stop - dt * 0.6);
    if ((c.think -= dt) <= 0) {
      c.think = 0.07 + (c.id % 3) * 0.01;
      this._extend(c);
      const want = Math.min(this._limit(c) * (c.yield ? 1.3 : 1), this._bendSpeed(c)), x = c.v / Math.max(1, want);
      // Pulls hard when far from its speed and less and less as it gets there; too fast, it eases off.
      const free = x < 1 ? c.pull * (1 - x ** 3) : -Math.min(5.5, (c.v - want) * 1.5);
      consider(this, c, all, free, T);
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
    const g = c.legs[0]; c.edge = g.edge; c.dir = g.dir; if (!g.bend) c.s = g.s + g.dir * c.u;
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

  /** Whoever the player is following in the same lane: { gap, v }, or null. */
  leader(car, near) {
    if (!near?.road) return null;
    const path = near.road.path, along = Math.cos(wrapAngle(car.h - path.at(near.s, this.q2 ||= {}).h)) < 0 ? -1 : 1;
    let best = null, bg = 90;
    for (const c of this.cars) {
      if (!c.on || !c.legs || c.edge.road !== near.road || (c.dir !== along && c.v > 0.6)) continue;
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
      if (c.legs && !c.off) { const q = this.at(c, 0, c.shift, this.q); c.ex = c.x - q.x; c.ez = c.z - q.z; }
    } else { c.r = clamp(c.r, -1.6, 1.6); player.r = clamp(player.r, -1.5, 1.5); c.hurt = 0.01; c.spin = Math.max(c.spin, 0.25); }
    const dx = hit.x - player.x, dz = hit.z - player.z, n = Math.hypot(dx, dz) || 1;
    if (hit.dv > 0.8) hits.push({ ...hit, dv, theirs: -(cx * dx + cz * dz) / n > (vx * dx + vz * dz) / n + 1 });
  }

  _draw(c, dp, dt) {
    const y = base(c.x, c.z), e = 1.5, s = Math.sin(c.h), k = Math.cos(c.h), L = this.style.lean, heavy = c.mass > 3000 ? 1.25 : 1;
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
}
