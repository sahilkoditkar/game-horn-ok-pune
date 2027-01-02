// Looking ahead: where everybody will be in the next few seconds, who gives way and who squeezes past.
// Nobody keeps to any rules of the road. They only refuse to hit each other, and above all the player.
// The question is not "how fast may I go" but "how hard should I speed up or ease off", so a queue breathes instead of
// stopping. Where two ways cross, the one who waits slows down early and arrives just after the other has gone.
import { clamp, clamp01, lerp, smoothstep } from './util.js';

const N = 17; // points along the way each driver means to take
const SIDES = [1.5, -1.3, -2.7, -3.9]; // metres from the usual line: + is towards the kerb
/*
 * time   seconds kept to the one in front       part   how far everybody moves over for the player (m), from `sees` metres away
 * weave  how much they wander in their lane (m)
 */
const T = { time: 0.55, part: 2.2, sees: 40, weave: 0.32 };

const fresh = () => ({ x: new Float32Array(N), z: new Float32Array(N), s: new Float32Array(N), k: new Float32Array(N), n: 1, d: 2 });
const point = (w, i, x, z, h) => { w.x[i] = x; w.z[i] = z; w.s[i] = Math.sin(h); w.k[i] = Math.cos(h); };

const Q = {};
/** The way c will take if it moves over to `side` metres from its usual line. */
function trace(traffic, c, side, w) {
  const d = (w.d = clamp(c.v * 3.3, 24, 86) / (N - 1)), over = Math.max(7, c.v * 1.9), from = c.shift;
  w.n = N;
  for (let i = 0; i < N; i++) {
    const D = i * d, t = smoothstep(0, over, D), slope = t > 0 && t < 1 ? ((side - from) * 6 * (D / over) * (1 - D / over)) / over : 0;
    traffic.at(c, D, lerp(from, side, t), Q);
    const off = Math.exp(-D / 9), h = i ? Q.h + Math.atan(slope) : c.h;
    w.x[i] = Q.x + c.ex * off; w.z[i] = Q.z + c.ez * off; w.s[i] = Math.sin(h); w.k[i] = Math.cos(h);
  }
  return w;
}

/** What the player will do if they carry on as they are. */
export function guess(me, car) {
  const w = (me.way ||= fresh()), v = car.speed, back = car.vf < -0.5;
  Object.assign(me, { x: car.x, z: car.z, h: car.h, halfL: car.halfL + 0.15, halfW: car.halfW + 0.1, v, me: true });
  w.d = clamp(v * 2.8, 8, 84) / (N - 1);
  let { x, z } = car, h = v > 1.5 ? Math.atan2(car.vx, car.vz) : car.h, bend = (car.r / Math.max(4, v)) * (back ? 0 : 1);
  point(w, 0, x, z, car.h);
  w.n = v < 0.8 ? 1 : Math.min(N, 2 + Math.floor((v * 2.8) / w.d));
  for (let i = 1; i < N; i++) { h += bend * w.d; bend *= 0.86; x += Math.sin(h) * w.d; z += Math.cos(h) * w.d; point(w, i, x, z, h); }
  return me;
}

const M = { i: 0, j: 0, last: 0, end: 0, gap: 0, rel: 1, body: false };
/** Where the way `w` of car c first meets o, or o's own way. Null if it never does. */
function meet(c, w, o, air) {
  const q = o.way, n = o.v < 0.7 ? 1 : q.n, hc = w.d / 2, ho = q.d / 2;
  let hit = false, gap = Infinity;
  for (let i = 0; i < w.n; i++) {
    const x = w.x[i], z = w.z[i], s = w.s[i], k = w.k[i];
    let any = false;
    for (let j = 0; j < n; j++) {
      const dx = (j ? q.x[j] : o.x) - x, dz = (j ? q.z[j] : o.z) - z, L = j ? ho : o.halfL, R = hc + L + 3;
      if (dx > R || dx < -R || dz > R || dz < -R) continue;
      const so = j ? q.s[j] : Math.sin(o.h), ko = j ? q.k[j] : Math.cos(o.h), ac = Math.abs(s * so + k * ko), as = Math.abs(so * k - ko * s);
      const f = dx * s + dz * k, ef = L * ac + o.halfW * as;
      if (Math.abs(f) > hc + ef || Math.abs(dx * k - dz * s) > c.halfW + L * as + o.halfW * ac + air) continue;
      if (!i && f < 0) continue; // it is behind: that is its own worry
      if (!hit) { if (!any) { M.i = i; M.j = j; M.body = !j; M.rel = s * so + k * ko; } gap = Math.min(gap, i * w.d + f - ef - c.halfL); }
      any = true;
      if (j > M.last || !hit) M.last = j;
    }
    if (any) { hit = true; M.end = i; }
  }
  M.gap = gap;
  return hit ? M : null;
}

/** How hard to speed up (+) or ease off (-) behind somebody `gap` metres ahead who does `vo`. a: how hard c can pull away. */
function behind(v, gap, vo, a, time, near) {
  const b = 3, want = near + Math.max(0, v * time + (v * (v - vo)) / (2 * Math.sqrt(a * b)));
  return a * (1 - (want / Math.max(0.35, gap)) ** 2);
}

/** What the others leave c on the way w: an acceleration, Infinity if nobody is in the way. */
function room(c, w, side, all, brave) {
  const S = Math.sin(c.h), K = Math.cos(c.h), over = side - c.shift, air = brave ? 0.1 : 0.3, v = c.v, vc = Math.max(2, v), a0 = c.pull;
  let best = Infinity;
  c.why = null;
  const limit = (x, o) => { if (x < best) { best = x; c.why = o; } };
  for (const o of all) {
    const dx = o.x - c.x, dz = o.z - c.z, far = w.d * N + o.way.d * (o.v < 0.7 ? 0 : o.way.n) + 8;
    if (dx > far || dx < -far || dz > far || dz < -far) continue;
    const f = dx * S + dz * K, l = dx * K - dz * S, so = Math.sin(o.h - c.h), co = Math.cos(o.h - c.h), ef = o.halfL * Math.abs(co) + o.halfW * Math.abs(so), el = o.halfL * Math.abs(so) + o.halfW * Math.abs(co);
    if (Math.abs(over) > 0.5) {
      // Somebody is alongside, on the side it would move to. If both stand and wait, the one in front goes.
      if (!(f < 0 && o.v < 0.6 && c.stop > 1) && Math.abs(f) < c.halfL + ef + 0.5 + Math.max(0, f < 0 ? (o.v - v) * 1.2 : 0) && l * over > 0 && Math.abs(l) < c.halfW + el + Math.abs(over) + 0.2) { limit(-9, o); continue; }
      // Or comes the other way, where it would overtake.
      if (side < 0 && co < -0.4 && f > 0 && f < 22 + (v + o.v) * 2.4 && Math.abs(l - over) < c.halfW + el + 0.5) { limit(-9, o); continue; }
    }
    const m = meet(c, w, o, o.me && o.v > 4 && co < 0.5 ? air + 0.5 : air);
    if (!m) continue;
    const at = m.i * w.d, oat = m.j * o.way.d;
    if (m.body && o.v < 0.7) limit(behind(v, m.gap, 0, a0, 0.25, brave ? 0.6 : 1.5), o);
    else if (m.rel > 0.7) {
      // The same way: whoever gets there first leads, the other falls in behind.
      if (m.body) limit(behind(v, m.gap, o.v * m.rel, a0, T.time, 1.4), o);
      else if (o.me ? at + 4 > oat : at > oat || (at === oat && o.id < c.id)) limit(behind(v, Math.max(0.5, at - oat - c.halfL - o.halfL), o.v, a0, T.time * 0.8, 1), o);
    } else if (m.rel < -0.88 || (m.body && m.rel < -0.55)) limit(behind(v, (m.body ? m.gap : at + oat - c.halfL - o.halfL) * 0.45, 0, a0, 0.3, 1), o);
    else {
      // Across: first come, first served, and big ones think they came first.
      const vo = Math.max(1.5, o.v), come = Math.max(0, m.gap) / vc, gone = ((m.end + 0.5) * w.d + c.halfL) / vc, his = Math.max(0, oat - o.way.d / 2 - o.halfL) / vo, clear = ((m.last + 0.5) * o.way.d + o.halfL) / vo;
      if (clear < come - 0.25 || gone < his - (o.me ? 0.9 : 0.3)) continue;
      if (!m.body && !o.me) {
        if (o.gives === c && o.givesT > 0) continue;
        if (brave && o.v < 1.5) continue;
        if (c.gives !== o && (come - c.halfL * 0.12 < his - o.halfL * 0.12 || m.gap <= 0)) continue;
      } else if (o.me && m.gap <= 0 && !m.body) continue; // already across their nose: get out of the way
      c.gives = o; c.givesT = 0.5;
      // Arrive just after they have gone, if it can still stop should they not.
      const g = Math.max(0.1, m.gap - 1), slot = g / (clear + 0.35), need = (v * v) / (2 * g);
      const glide = v > slot ? -clamp((v - slot) * 1.1, 0, 3.4) : a0 * clamp01((slot - v) / 2);
      limit(need > 4.2 || g < 0.6 ? -Math.min(9, need) - (g < 0.6 ? 2 : 0) : lerp(glide, Math.min(glide, -need), smoothstep(2.6, 4.2, need)), o);
    }
  }
  return best;
}

/** The speed from which one can still stop, or fall in behind somebody doing `vo`, within g metres. */
const safe = (g, vo, b) => (g <= 0 ? vo * 0.6 : -b * 0.35 + Math.sqrt((b * 0.35) ** 2 + vo * vo + 2 * b * g));

/** How fast the player may go without running into what is in front of them, if they hold their line. */
export function headway(me, car, all, b) {
  const w = me.way, S = Math.sin(car.h), K = Math.cos(car.h), body = { halfL: car.halfL, halfW: car.halfW };
  let v = Infinity;
  // Even when standing, look a few metres past the bumper.
  w.n = Math.max(w.n, Math.min(N, Math.ceil((car.halfL + 4) / w.d)));
  for (const o of all) {
    if (o === me) continue;
    const dx = o.x - car.x, dz = o.z - car.z, f = dx * S + dz * K;
    if (f < 0 || f > w.d * w.n + 8 || Math.abs(dx * K - dz * S) > 14) continue;
    const m = meet(body, w, o, -0.05);
    // Only what is really there: those who will cross look out for themselves.
    if (m?.body && m.gap > -1) v = Math.min(v, safe((m.rel < -0.5 && o.v > 1 ? m.gap * 0.55 : m.gap) - 1.5, Math.max(0, o.v * m.rel), b));
  }
  return v;
}

const A = fresh(), B = fresh();
const copy = (a, b) => { for (const k of ['x', 'z', 's', 'k']) b[k].set(a[k]); b.n = a.n; b.d = a.d; };

/** Chooses a line and how hard to pull: sets c.aim, c.acc and c.way. `free` is how hard it would pull on an empty road. */
export function plan(traffic, c, all, free) {
  const me = traffic.me, S = Math.sin(c.h), K = Math.cos(c.h), dx = me.x - c.x, dz = me.z - c.z, f = dx * S + dz * K, l = dx * K - dz * S, same = Math.cos(me.h - c.h);
  c.way ||= fresh();
  c.givesT = (c.givesT || 0) - 0.1; if (c.givesT < 0) c.gives = null;
  const brave = c.stop > 1.6 + (c.id % 5) * 0.3, near = all.filter((o) => o !== c && Math.abs(o.x - c.x) < 120 && Math.abs(o.z - c.z) < 120);
  // Room is made little by little as the player comes near, from behind or head on, and at once for a horn.
  let home = c.kerb ? 2.4 : c.yield > 0 ? 2.4 : 0;
  if (!home && Math.abs(l) < 5.5) {
    if (same > 0.7 && f < 2 && me.v > c.v - 0.5) home = T.part * smoothstep(T.sees, 7, -f) * smoothstep(-0.5, 3, me.v - c.v + 1);
    else if (same < -0.6 && f > 0) home = T.part * 0.7 * smoothstep(T.sees * 1.5, 14, f);
  }
  // Nobody holds a line like a rail.
  home += T.weave * Math.sin(traffic.clock * (0.34 + (c.id % 7) * 0.04) + c.id * 1.7) * clamp01(c.v / 8);
  const keep = c.side === 0;
  let side = 0, bv = room(c, trace(traffic, c, home, A), home, near, brave), why = c.why;
  copy(A, c.way);
  // Held up: is there a way round?
  if (bv < free - 0.7 && why && !(c.kerb && !why.me && bv > -0.5)) {
    let top = Math.min(bv, free) - (keep ? 0 : 0.5);
    for (const q of SIDES) {
      const a = room(c, trace(traffic, c, q, B), q, near, brave), score = Math.min(a, free) - Math.abs(q) * 0.16 - (c.side === q ? 0 : 0.5);
      if (score > top + 0.25) { top = score; side = q; bv = a; why = c.why; copy(B, c.way); }
    }
  }
  c.side = side; c.aim = side || home; c.acc = Math.min(free, bv); c.why = why;
  // Nose to nose, each waiting for the other: the smaller one backs off a little.
  if (why && c.stop > 1 && !(c.back > 0) && !c.duty?.at && (why.me ? me.v < 1 && c.stop > 1.6 && f > 0 : why.why === c && why.stop > 0.6 && !(why.back > 0) && (c.mass < why.mass || (c.mass === why.mass && c.id < why.id)))) c.back = 1.5;
}

const ext = (o, a, b) => { const s = Math.sin(o.h), k = Math.cos(o.h); return o.halfL * Math.abs(s * a + k * b) + o.halfW * Math.abs(k * a - s * b); };
/** How deep two vehicles are in each other, 0 if they are not. */
export function overlap(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, R = a.halfL + a.halfW + b.halfL + b.halfW;
  if (dx > R || dx < -R || dz > R || dz < -R) return 0;
  let m = Infinity;
  for (const h of [a.h, b.h]) {
    const s = Math.sin(h), k = Math.cos(h);
    for (const [x, z] of [[s, k], [k, -s]]) { const o = ext(a, x, z) + ext(b, x, z) - Math.abs(dx * x + dz * z); if (o <= 0) return 0; if (o < m) m = o; }
  }
  return m;
}
