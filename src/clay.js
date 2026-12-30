// Smooth modelling: curved, vertex-coloured surfaces collected into one geometry. Used for everything that moves.
// The same drawing code makes the close-up and the far-away version: `q` (1, 0.5, 0.22) sets how fine the curves are.
import * as THREE from 'three';
import { rgb } from './geo.js';
import { atlas, spot } from './decals.js';

/** How far away the finer versions are used: [full, medium]. Phones pull both in. */
export const NEAR = { folk: [15, 46], cars: [26, 80] };
/** k below 1 brings the simpler versions closer, for machines that are struggling. */
export const setDetail = (level, k = 1) => { k *= level === 'low' ? 0.35 : level === 'medium' ? 0.65 : 1; NEAR.folk[0] = 15 * k; NEAR.folk[1] = 46 * k; NEAR.cars[0] = 26 * k; NEAR.cars[1] = 80 * k; };
export const LEVELS = [1, 0.5, 0.22];
/** People are small and many: from far off they can be simpler still. */
export const FOLK = [1, 0.5, 0.15];

// How surfaces take the light: [roughness, metalness, glow].
const KIND = { cloth: [0.92, 0, 0], skin: [0.62, 0, 0], paint: [0.3, 0.12, 0], old: [0.55, 0.1, 0], plastic: [0.48, 0, 0], rubber: [0.88, 0, 0], metal: [0.38, 0.75, 0], chrome: [0.2, 0.62, 0], dark: [0.12, 0.3, 0], lamp: [0.2, 0, 0.55], gold: [0.28, 0.65, 0.06], clay: [0.8, 0, 0], sign: [0.6, 0, 0.12] };
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]), up = new THREE.Vector3(0, 1, 0), ahead = new THREE.Vector3(0, 0, 1);

class Bucket {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.rm = []; this.spin = []; this.limb = []; this.idx = []; }
  get n() { return this.pos.length / 3; }
}

export class Clay {
  constructor(q = 1) {
    this.q = q; this.hi = q > 0.8; this.mid = q > 0.4;
    this.solid = new Bucket(); this.glass = new Bucket();
    this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3();
    this.kind = KIND.cloth; this.wheel = null; this.bone = null;
  }

  // --- where, and out of what ---
  as(kind) { this.kind = KIND[kind]; return this; }
  /** Everything drawn in fn() is moved by x, y, z, turned (h about y, then pitch about x, roll about z) and scaled. */
  in(x, y, z, h, fn, { s = 1, pitch = 0, roll = 0 } = {}) {
    const old = this.m, e = new THREE.Euler(pitch, h, roll, 'YXZ'), S = s.length ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    this.m = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), S));
    this.nm.getNormalMatrix(this.m);
    fn(this);
    this.m = old; this.nm.getNormalMatrix(old);
    return this;
  }
  /** Draws fn() at a plainer detail, for things behind glass or far down inside. */
  plainer(k, fn) { const { q, hi, mid } = this; this.q = q * k; this.hi = this.q > 0.8; this.mid = this.q > 0.4; fn(this); this.q = q; this.hi = hi; this.mid = mid; return this; }
  /** Marks what fn() draws as a limb: it swings by `amp` radians about y = pivot, and bends below `knee`. */
  swing(amp, pivot, knee, z, fn) {
    const old = this.bone, e = this.m.elements, y = (v) => e[13] + v * e[5];
    this.bone = [amp, y(pivot), knee ? y(knee) : 0, e[14] + e[9] * pivot + z * e[10]];
    fn(this); this.bone = old; return this;
  }
  /** Marks cloth that ripples in the wind: size(p) in metres, turn(p) how far along the wave. */
  ripple(size, turn, fn) { const old = this.bone; this.bone = [size, -1, 0, turn]; fn(this); this.bone = old; return this; }
  seg(n, min = 4) { return Math.max(min, Math.round(n * (this.q > 0.8 ? 1 : this.q > 0.4 ? 0.56 : this.q > 0.2 ? 0.34 : 0.25))); }

  _put(B, p, n, c, u, v) {
    const e = this.m.elements, k = this.nm.elements, [x, y, z] = p, [a, b, d] = n;
    B.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    const X = k[0] * a + k[3] * b + k[6] * d, Y = k[1] * a + k[4] * b + k[7] * d, Z = k[2] * a + k[5] * b + k[8] * d, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
    B.nor.push(X / l, Y / l, Z / l);
    B.col.push(c[0], c[1], c[2]);
    B.uv.push(u, v);
    B.rm.push(this.kind[0], this.kind[1], this.kind[2]);
    if (this.wheel) B.spin.push(...this.wheel); else B.spin.push(0, 0, 0);
    if (this.bone) { const f = (v) => (typeof v === 'function' ? v(p) : v), b = this.bone; B.limb.push(f(b[0]), b[1], b[2], f(b[3])); } else B.limb.push(0, 0, 0, 0);
    return B.n - 1;
  }

  /** One corner of a skin that is made elsewhere. */
  dot(p, n, c) { return this._put(this.solid, p, n, c, spot.u, spot.v); }

  /**
   * A curved sheet: at(u, v) gives points, u and v from 0 to 1.
   * loop joins the v edges. Closed shapes turn their outside outwards by themselves; for open ones pass `out`, a direction it should face.
   */
  sheet(nu, nv, at, color, { loop = false, out = null, glass = false, flip = false } = {}) {
    const B = glass && this.hi ? this.glass : this.solid, P = [], C = [];
    const paint = typeof color === 'function' ? color : null, flat = paint ? null : rgb(color);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(at(i / nu, j / nv)); C.push(paint ? rgb(paint(i / nu, j / nv)) : flat); }
    const id = (i, j) => i * (nv + 1) + j, N = [], mid = [0, 0, 0];
    for (const p of P) { mid[0] += p[0] / P.length; mid[1] += p[1] / P.length; mid[2] += p[2] / P.length; }
    let side = 0;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const a = P[id(Math.max(0, i - 1), j)], b = P[id(Math.min(nu, i + 1), j)];
      const c = P[id(i, loop ? (j - 1 + nv) % nv : Math.max(0, j - 1))], d = P[id(i, loop ? (j + 1) % nv : Math.min(nv, j + 1))];
      const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = d[0] - c[0], Y = d[1] - c[1], Z = d[2] - c[2];
      const n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X], l = Math.hypot(...n);
      if (l > 1e-10) { n[0] /= l; n[1] /= l; n[2] /= l; } else n[0] = n[1] = n[2] = 0;
      N.push(n);
      const p = P[id(i, j)];
      side += out ? n[0] * out[0] + n[1] * out[1] + n[2] * out[2] : n[0] * (p[0] - mid[0]) + n[1] * (p[1] - mid[1]) + n[2] * (p[2] - mid[2]);
    }
    const s = (side < 0 ? -1 : 1) * (flip ? -1 : 1);
    // Tips, where a whole edge meets in a point, take the average of the ring next to them.
    for (const [i, k] of [[0, 1], [nu, nu - 1]]) if (N[id(i, 0)].every((v) => !v) || N[id(i, nv >> 1)].every((v) => !v)) {
      const t = [0, 0, 0];
      for (let j = 0; j < nv; j++) { const n = N[id(k, j)]; t[0] += n[0]; t[1] += n[1]; t[2] += n[2]; }
      const l = Math.hypot(...t) || 1;
      for (let j = 0; j <= nv; j++) N[id(i, j)] = [t[0] / l, t[1] / l, t[2] / l];
    }
    // Where a row folds up on itself there is no direction to take: borrow the neighbour's.
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) if (!N[id(i, j)].some(Boolean)) {
      const f = [[i, j - 1], [i, j + 1], [i - 1, j], [i + 1, j], [i, j - 2], [i, j + 2]].find(([a, b]) => a >= 0 && b >= 0 && a <= nu && b <= nv && N[id(a, b)].some(Boolean));
      N[id(i, j)] = f ? N[id(...f)] : out ? out.map((v) => v * s) : [0, s, 0];
    }
    const o = B.n;
    P.forEach((p, i) => this._put(B, p, [N[i][0] * s, N[i][1] * s, N[i][2] * s], C[i], spot.u, spot.v));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = o + id(i, j), b = o + id(i + 1, j), c = o + id(i + 1, j + 1), d = o + id(i, j + 1);
      if (s > 0) B.idx.push(a, b, c, a, c, d); else B.idx.push(a, c, b, a, d, c);
    }
    return this;
  }

  // --- shapes ---
  ball(x, y, z, rx, ry, rz, color, { seg = 18, from = 0, to = 1 } = {}) {
    const n = this.seg(seg, 5), B = this.solid, o = B.n, nu = Math.max(3, Math.round(n * 0.6)), c = typeof color === 'function' ? null : rgb(color);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= n; j++) {
      const a = lerp(from, to, i / nu) * Math.PI, b = (j / n) * 6.28319, Y = Math.cos(a), r = Math.sin(a), X = Math.sin(b) * r, Z = Math.cos(b) * r;
      this._put(B, [x + X * rx, y + Y * ry, z + Z * rz], [X / rx, Y / ry, Z / rz], c || rgb(color(X, Y, Z)), spot.u, spot.v);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, b = a + n + 1; B.idx.push(a, b, b + 1, a, b + 1, a + 1); }
    return this;
  }

  /** A tube through points [x, y, z, r] or [x, y, z, side radius, upper radius]; ends rounded unless cap is false. color may be (along, around) => colour. */
  tube(pts, color, { seg = 12, sub = 5, cap = true, pow = 2, ref = null } = {}) {
    const S = Math.max(1, Math.round(sub * (this.hi ? 1 : this.mid ? 0.5 : 0.3))), n = this.seg(seg, 4), path = [];
    for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < S; k++) path.push(curve(pts, i, k / S));
    path.push(curve(pts, pts.length - 2, 1));
    // A frame carried along the path.
    const T = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]; return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); });
    let s = new THREE.Vector3().crossVectors(T[0], ref ? V(ref) : Math.abs(T[0].y) > 0.75 ? ahead : up).normalize();
    const rings = [], ring = (p, t, k, off) => { const w = new THREE.Vector3().crossVectors(s, t).normalize(); rings.push([p[0] + t.x * off, p[1] + t.y * off, p[2] + t.z * off, s.clone().multiplyScalar(p[3] * k), w.multiplyScalar((p[4] ?? p[3]) * k)]); };
    const ends = this.hi ? [0.3, 0.7, 0.93] : this.mid ? [0.6] : [];
    path.forEach((p, i) => {
      s.addScaledVector(T[i], -s.dot(T[i])).normalize();
      const r = Math.min(p[3], p[4] ?? p[3]) * (typeof cap === 'number' ? cap : 0.8);
      if (!i && cap) { ring(p, T[i], 0.001, -r); for (const e of ends) ring(p, T[i], e, -r * Math.sqrt(1 - e * e)); }
      ring(p, T[i], 1, 0);
      if (i === path.length - 1 && cap) { for (const e of [...ends].reverse()) ring(p, T[i], e, r * Math.sqrt(1 - e * e)); ring(p, T[i], 0.001, r); }
    });
    const e = 2 / pow, f = (v) => Math.sign(v) * Math.abs(v) ** e;
    return this.sheet(rings.length - 1, n, (u, v) => {
      const r = rings[Math.round(u * (rings.length - 1))], a = v * 6.28319, c = pow === 2 ? Math.cos(a) : f(Math.cos(a)), d = pow === 2 ? Math.sin(a) : f(Math.sin(a));
      return [r[0] + r[3].x * c + r[4].x * d, r[1] + r[3].y * c + r[4].y * d, r[2] + r[3].z * c + r[4].z * d];
    }, color, { loop: true });
  }

  /** A box with rounded edges, standing on y0. */
  box(x, y0, z, w, h, d, color, { r = 0.03, top = null } = {}) {
    const H = [w / 2, h / 2, d / 2], c = [x, y0 + h / 2, z], R = Math.min(r, H[0] * 0.98, H[1] * 0.98, H[2] * 0.98), k = R < 0.001 ? 0 : this.hi ? (R > 0.05 ? 4 : 2) : this.mid ? 1 : 0;
    const B = this.solid, col = rgb(color), tc = top && rgb(top);
    const line = (q) => { const o = []; if (!k) return [-q, q]; for (let i = 0; i <= k; i++) o.push(-q + R * (1 - Math.cos((i / k) * 1.5708))); return [...o, ...o.map((v) => -v).reverse()]; };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const a = (ax + 1) % 3, b = (ax + 2) % 3, A = line(H[a]), D = line(H[b]), o = B.n;
      for (const p of A) for (const q of D) {
        const v = [0, 0, 0]; v[ax] = s * H[ax]; v[a] = p; v[b] = q;
        const n = v.map((t, i) => (k ? t - Math.max(-H[i] + R, Math.min(H[i] - R, t)) : i === ax ? s : 0)), l = Math.hypot(...n) || 1;
        const g = v.map((t, i) => (k ? Math.max(-H[i] + R, Math.min(H[i] - R, t)) + (n[i] / l) * R : t));
        this._put(B, [c[0] + g[0], c[1] + g[1], c[2] + g[2]], n, tc && ax === 1 && s > 0 ? tc : col, spot.u, spot.v);
      }
      const m = D.length;
      for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < m; j++) { const e = o + i * m + j, f = e + m; if (s > 0) B.idx.push(e, f, f + 1, e, f + 1, e + 1); else B.idx.push(e, f + 1, f, e, e + 1, f + 1); }
    }
    return this;
  }

  /** Something turned on a lathe about a vertical line: profile is [[radius, y], ...]. Corners stay sharp where a point is doubled. */
  turn(x, z, prof, color, { seg = 24, wave = null } = {}) {
    const n = this.seg(seg, 6);
    // Doubled points split the profile into separately shaded pieces.
    const runs = [[]];
    prof.forEach((p, i) => { runs[runs.length - 1].push(p); if (i && i < prof.length - 1 && prof[i + 1][0] === p[0] && prof[i + 1][1] === p[1]) runs.push([]); });
    let done = 0;
    const all = prof.length - 1;
    for (const r of runs) {
      if (r.length < 2) { done++; continue; }
      const off = done; done += r.length;
      // Which side is out follows from the direction the profile runs: upwards on the outside.
      const N = r.map((p, i) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
      const B = this.solid, o = B.n;
      r.forEach((p, i) => { for (let j = 0; j <= n; j++) { const a = (j / n) * 6.28319, k = wave ? wave(a, p[1]) : 1, s = Math.sin(a), c = Math.cos(a); this._put(B, [x + s * p[0] * k, p[1], z + c * p[0] * k], [s * N[i][0], N[i][1], c * N[i][0]], rgb(typeof color === 'function' ? color((off + i) / all, a, p) : color), spot.u, spot.v); } });
      for (let i = 0; i + 1 < r.length; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, b = a + n + 1; B.idx.push(a, a + 1, b + 1, a, b + 1, b); }
    }
    return this;
  }

  /** A ring of thickness r. The hole faces along `axis`. */
  ring(x, y, z, R, r, color, { axis = 'y', seg = 24, tube = 8, a0 = 0, a1 = 6.28319, sx = 1, flat = 1 } = {}) {
    const n = this.seg(seg, 6), m = this.seg(tube, 4);
    return this.sheet(n, m, (u, v) => {
      const a = lerp(a0, a1, u), b = v * 6.28319, k = R + Math.cos(b) * r, p = Math.cos(a) * k * sx, q = Math.sin(a) * k, h = Math.sin(b) * r * flat;
      return axis === 'y' ? [x + p, y + h, z + q] : axis === 'z' ? [x + p, y + q, z + h] : [x + h, y + q, z + p];
    }, color, { loop: true, out: null });
  }

  /** A strip of cloth through points; `wide` is the half-width vector at each. Seen from both sides. */
  cloth(pts, wide, color, { nu = 18, nv = 6, fold = 0, folds = 3, out = [0, 0, 1], edge = null } = {}) {
    const n = this.seg(nu, 3), k = this.seg(nv, 2);
    return this.sheet(n, k, (u, v) => {
      const t = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), p = curve(pts, i, t - i), w = curve(wide, i, t - i), s = v * 2 - 1, f = fold * Math.sin(s * Math.PI * folds) * (0.3 + 0.7 * u);
      return [p[0] + w[0] * s + out[0] * f, p[1] + w[1] * s + out[1] * f, p[2] + w[2] * s + out[2] * f];
    }, edge ? (u, v) => (v < 0.14 || v > 0.86 || u > 0.93 ? edge : color) : color, { out });
  }

  /** A flat four-cornered plate. Corners run counter-clockwise seen from outside; `art` names a picture from the sheet. */
  plate(a, b, c, d, color, { art = null, glass = false } = {}) {
    const B = glass && this.hi ? this.glass : this.solid, U = V(b).sub(V(a)), W = V(d).sub(V(a)), n = U.cross(W).normalize(), k = rgb(color), r = art ? atlas(art) : [spot.u, spot.v, spot.u, spot.v], o = B.n, N = [n.x, n.y, n.z];
    this._put(B, a, N, k, r[0], r[1]); this._put(B, b, N, k, r[2], r[1]); this._put(B, c, N, k, r[2], r[3]); this._put(B, d, N, k, r[0], r[3]);
    B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    return this;
  }
  /** A picture on a wall: centre, size, and the way it faces (h). */
  art(name, x, y, z, w, h, turn = 0, { pitch = 0, tint = '#ffffff' } = {}) {
    if (!this.mid && w * h < 0.12) return this;
    const k = this.kind; this.as('sign');
    this.in(x, y, z, turn, () => this.plate([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], tint, { art: name }), { pitch });
    this.kind = k;
    return this;
  }

  /** A road wheel about the x axis: tyre with a tread, rim, dished steel or spoked middle. side = which way it shows its face. */
  tyre(x, y, z, r, w, { rim = '#b9c0c6', style = 'steel', side = 1, spin = true } = {}) {
    const old = this.wheel, k = this.kind, n = this.seg(38, 10), f = w / 2, R = r * (style === 'spoke' ? 0.8 : 0.62);
    if (spin) this.wheel = [y, z, 1 / r];
    const lathe = (prof, color) => this.sheet(prof.length - 1, n, (u, v) => { const i = u * (prof.length - 1), a = Math.floor(i + 1e-6), t = i - a, p = prof[a], q = prof[Math.min(prof.length - 1, a + 1)], b = v * 6.28319, rr = lerp(p[0], q[0], t); return [x + side * lerp(p[1], q[1], t), y + Math.sin(b) * rr, z + Math.cos(b) * rr]; }, color, { loop: true });
    this.as('rubber');
    lathe([[R, -f * 0.8], [lerp(R, r, 0.6), -f], [r * 0.97, -f * 0.86], [r, -f * 0.6], [r, 0], [r, f * 0.6], [r * 0.97, f * 0.86], [lerp(R, r, 0.6), f], [R, f * 0.8]], '#1d1e21');
    if (this.hi) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28319; for (const s of [-1, 1]) this.in(x + s * f * 0.42, y + Math.sin(a) * r, z + Math.cos(a) * r, 0, () => this.box(0, -0.012, 0, f * 0.72, 0.024, r * 0.13, '#17181a', { r: 0 }), { pitch: -a + 1.5708 }); }
    this.as('metal');
    if (style === 'spoke') {
      lathe([[R * 1.02, f * 0.7], [R * 0.95, f * 0.62], [R * 0.9, f * 0.1], [R * 0.9, -f * 0.5]], rim);
      this.tube([[x - f * 0.9, y, z, r * 0.13], [x + f * 0.9, y, z, r * 0.13]], '#8a9298', { seg: 10, sub: 1 });
      const c = this.hi ? 10 : 6;
      for (let i = 0; i < c; i++) { const a = (i / c) * 6.28319; this.tube([[x + side * f * 0.2, y + Math.sin(a) * r * 0.1, z + Math.cos(a) * r * 0.1, r * 0.045], [x + side * f * 0.2, y + Math.sin(a) * R * 0.95, z + Math.cos(a) * R * 0.95, r * 0.035]], rim, { seg: 6, sub: 1, cap: false }); }
      if (!this.mid) lathe([[R, 0], [0.001, 0.01]], '#50565b');
    } else if (style === 'cap') {
      lathe([[R, f * 0.8], [R * 0.97, f * 0.9], [R * 0.9, f * 0.84], [R * 0.82, f * 0.62]], rim);
      this.as('chrome'); lathe([[R * 0.84, f * 0.64], [R * 0.8, f * 0.78], [R * 0.62, f * 0.92], [R * 0.36, f * 0.96], [R * 0.3, f * 1.08], [R * 0.16, f * 1.16], [0.001, f * 1.18]], '#e4e9ec');
      this.as('metal'); lathe([[R, -f * 0.8], [R * 0.6, -f * 0.3], [0.001, -f * 0.3]], '#2a2c2f');
    } else {
      lathe([[R, f * 0.8], [R * 0.97, f * 0.88], [R * 0.9, f * 0.8], [R * 0.84, f * 0.3], [R * 0.62, f * 0.22], [R * 0.5, f * 0.5], [R * 0.3, f * 0.56], [R * 0.24, f * 0.95], [R * 0.16, f * 1.02], [0.001, f * 1.03]], (u) => (u > 0.72 ? '#8d959b' : rim));
      lathe([[R, -f * 0.8], [R * 0.6, -f * 0.3], [0.001, -f * 0.3]], '#2a2c2f');
      if (this.hi) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28319; this.ball(x + side * f * 0.56, y + Math.sin(a) * R * 0.38, z + Math.cos(a) * R * 0.38, 0.016, 0.02, 0.02, '#5a6066', { seg: 7 }); const b = a + 0.52; this.ball(x + side * f * 0.24, y + Math.sin(b) * R * 0.7, z + Math.cos(b) * R * 0.7, 0.012, R * 0.09, R * 0.09, '#17181a', { seg: 8 }); }
    }
    this.kind = k; this.wheel = old;
    return this;
  }

  /**
   * The skin of a van, bus or cab: a rounded rectangle seen from above, drawn upwards row by row.
   * rows: [[y, how much narrower on each side, front moved back, rear moved forward], ...] from the sill to the roof edge.
   * holes: windows { on: 'l' | 'r' | 'f' | 'b', a, b, y0, y1, open }: from a to b along the wall. open leaves out the pane.
   * arches: [[z, radius, height of the axle]]. paint(y, z, wall) gives the colour.
   */
  coach({ w, front, back, rows, r = 0.18, rb = r, holes = [], arches = [], paint, roof, crown = 0.05, gasket = '#17191b', inside = '#3a3f45', trim = this }) {
    const hw = w / 2, mid = (front + back) / 2, n = this.hi ? 6 : this.mid ? 3 : 1;
    const track = (c) => (y) => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1]; return lerp(a[c] || 0, b[c] || 0, clamp((y - a[0]) / (b[0] - a[0] || 1), 0, 1)); };
    const inset = track(1), fo = track(2), bo = track(3);
    // Stations round the outline: [x share, z, wall].
    const st = [], along = (on, a, b, step) => {
      const cut = new Set([a, b]);
      for (const h of holes) if (h.on === on) for (const v of [h.a, h.b]) if ((v - a) * (v - b) < 0) cut.add(v);
      if (on === 'l' || on === 'r') for (const [z, R] of arches) { const k = this.hi ? 14 : this.mid ? 8 : 4; for (let i = 0; i <= k; i++) { const v = z - Math.cos((i / k) * Math.PI) * R; if ((v - a) * (v - b) < 0) cut.add(v); } for (const v of [z - R - 0.002, z + R + 0.002]) if ((v - a) * (v - b) < 0) cut.add(v); }
      let l = [...cut].sort((p, q) => (b > a ? p - q : q - p));
      const more = [];
      l.forEach((v, i) => { more.push(v); const d = l[i + 1] - v, k = Math.floor(Math.abs(d) / step); for (let j = 1; j <= k; j++) if (i + 1 < l.length) more.push(v + (d * j) / (k + 1)); });
      return more;
    };
    const F = front - r, Bk = back + rb, big = this.hi ? 0.35 : 1.2;
    for (const x of along('f', -hw + r, hw - r, big)) st.push([x, front, 'f']);
    for (let i = 1; i < n; i++) { const a = (i / n) * 1.5708; st.push([hw - r + Math.sin(a) * r, F + Math.cos(a) * r, 'c']); }
    for (const z of along('l', F, Bk, big)) st.push([hw, z, 'l']);
    for (let i = 1; i < n; i++) { const a = (i / n) * 1.5708; st.push([hw - rb + Math.cos(a) * rb, Bk - Math.sin(a) * rb, 'c']); }
    for (const x of along('b', hw - rb, -hw + rb, big)) st.push([x, back, 'b']);
    for (let i = 1; i < n; i++) { const a = (i / n) * 1.5708; st.push([-hw + rb - Math.sin(a) * rb, Bk - Math.cos(a) * rb, 'c']); }
    for (const z of along('r', Bk, F, big)) st.push([-hw, z, 'r']);
    for (let i = 1; i < n; i++) { const a = (i / n) * 1.5708; st.push([-hw + r - Math.cos(a) * r, F + Math.sin(a) * r, 'c']); }
    st.push([...st[0]]);
    const lean = (z) => { const t = clamp((z - mid) / (front - mid), 0, 1); return t * t; }, tail = (z) => { const t = clamp((mid - z) / (mid - back), 0, 1); return t * t * t; };
    const at = (s, y) => [s[0] * (1 - inset(y) / hw), y, s[1] - fo(y) * lean(s[1]) + bo(y) * tail(s[1])];
    // Heights: every row, every window edge, and some in between.
    const y0 = rows[0][0], y1 = rows[rows.length - 1][0], ys = [...new Set([...rows.map((q) => q[0]), ...holes.flatMap((h) => [h.y0, h.y1]), ...(paint.cuts || [])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
    const low = (s) => { let y = y0; if (s[2] === 'l' || s[2] === 'r') for (const [z, R, c] of arches) { const d = Math.abs(s[1] - z); if (d < R) y = Math.max(y, c + Math.sqrt(R * R - d * d)); } return y; };
    const norm = (s, i, y) => {
      const a = st[(i - 1 + st.length - 1) % (st.length - 1)], b = st[(i + 1) % (st.length - 1)], p = at(a, y), q = at(b, y);
      let X = p[2] - q[2], Z = q[0] - p[0];
      if (s[2] === 'f') { X = 0; Z = 1; } if (s[2] === 'b') { X = 0; Z = -1; } if (s[2] === 'l') { X = 1; Z = 0; } if (s[2] === 'r') { X = -1; Z = 0; }
      const e = 0.03, u = at(s, y + e), d = at(s, y - e), l = Math.hypot(X, Z) || 1; X /= l; Z /= l;
      return [X, -((u[0] - d[0]) * X + (u[2] - d[2]) * Z) / (2 * e), Z];
    };
    const put = (B, s, i, y, c) => this._put(B, at(s, y), norm(s, i, y), rgb(c), spot.u, spot.v);
    for (let i = 0; i + 1 < st.length; i++) for (let k = 0; k + 1 < ys.length; k++) {
      const s = st[i], t = st[i + 1], La = Math.max(ys[k], low(s)), Lb = Math.max(ys[k], low(t)), top = ys[k + 1], ym = (ys[k] + top) / 2;
      if (La >= top && Lb >= top) continue;
      const wall = s[2] === 'c' ? t[2] : t[2] === 'c' ? s[2] : s[2] === t[2] ? s[2] : 'c', along_ = wall === 'f' || wall === 'b' ? (s[0] + t[0]) / 2 : (s[1] + t[1]) / 2;
      const h = s[2] !== 'c' && t[2] !== 'c' && holes.find((q) => q.on === wall && ym > q.y0 && ym < q.y1 && (along_ - q.a) * (along_ - q.b) < 0);
      if (h?.open && this.mid) continue;
      const B = h ? (this.hi ? trim.glass : trim.solid) : this.solid, kind = this.kind, zc = (s[1] + t[1]) / 2;
      const c = h ? (this.hi ? '#ffffff' : '#2b3a44') : paint(ym, zc, wall, along_);
      if (h) this.as('dark');
      const a = put(B, s, i, Math.min(La, top), c), b = put(B, t, i + 1, Math.min(Lb, top), c), d = put(B, t, i + 1, top, c), e = put(B, s, i, top, c);
      B.idx.push(a, b, d, a, d, e);
      this.kind = kind;
    }
    // The roof closes over towards the middle.
    const m = this.hi ? 6 : 2;
    this.sheet(m, st.length - 1, (u, v) => { const s = st[Math.round(v * (st.length - 1))], p = at(s, y1), f = 1 - u; return [p[0] * f, y1 + crown * (1 - f * f), mid + Math.sign(p[2] - mid) * (u < 1 ? Math.abs(p[2] - mid) * (1 - u * 0.35) : Math.abs(p[2] - mid) * 0.65)]; }, roof || ((u, v) => paint(y1, 0, 'c', 0)), { loop: true, out: [0, 1, 0] });
    // Rubber round the panes.
    if (this.mid) for (const h of holes) {
      const q = [[h.a, h.y0], [h.b, h.y0], [h.b, h.y1], [h.a, h.y1]].map(([a, y]) => { const s = h.on === 'f' ? [a, front, 'f'] : h.on === 'b' ? [a, back, 'b'] : [h.on === 'l' ? hw : -hw, a, h.on], p = at(s, y), o = 0.006; return [p[0] + (h.on === 'l' ? o : h.on === 'r' ? -o : 0), p[1], p[2] + (h.on === 'f' ? o : h.on === 'b' ? -o : 0), h.frame || 0.014]; }), k = trim.kind;
      trim.as('plastic');
      for (let i = 0; i < 4; i++) trim.tube([q[i], q[(i + 1) % 4]], h.gasket || gasket, { seg: 6, sub: 1 });
      trim.kind = k;
    }
    // Wheel wells and a floor, so nobody looks through.
    if (this.mid && inside) {
      const k = trim.kind; trim.as('rubber');
      for (const [z, R, c] of arches) for (const s of [-1, 1]) trim.sheet(this.hi ? 14 : 7, 1, (u, v) => { const a = u * Math.PI; return [s * (hw - 0.02 - v * 0.42), c + Math.sin(a) * R, z - Math.cos(a) * R]; }, '#16181a', { out: [0, -1, 0] });
      trim.kind = k;
    }
    return this;
  }

  /** Takes in a ready-made geometry. */
  mesh(g, color = null, off = [0, 0, 0], glass = false) {
    const B = glass && this.hi ? this.glass : this.solid, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, k = color && rgb(color), N = g.index ? g.index.count : p.count, seen = new Map();
    for (let e = 0; e < N; e++) {
      const i = g.index ? g.index.getX(e) : e, x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = n.getX(i), Y = n.getY(i), Z = n.getZ(i);
      const key = g.index ? i : (Math.round(x * 2000) * 32768 + Math.round(y * 2000)) * 32768 + Math.round(z * 2000);
      // Corners that meet at one place are the same corner if they also face the same way.
      let l = seen.get(key), q = -1;
      if (!l) seen.set(key, (l = []));
      for (let v = 0; v < l.length; v += 4) if (Math.abs(l[v] - X) + Math.abs(l[v + 1] - Y) + Math.abs(l[v + 2] - Z) < 0.002) { q = l[v + 3]; break; }
      if (q < 0) { q = this._put(B, [x + off[0], y + off[1], z + off[2]], [X, Y, Z], k || [c.getX(i), c.getY(i), c.getZ(i)], spot.u, spot.v); l.push(X, Y, Z, q); }
      B.idx.push(q);
    }
    return this;
  }

  get tris() { return (this.solid.idx.length + this.glass.idx.length) / 3; }
  /** One geometry: group 0 is solid, group 1 see-through. */
  geometry() {
    const g = new THREE.BufferGeometry(), A = this.solid, B = this.glass, n = A.n, join = (k) => (B.n ? A[k].concat(B[k]) : A[k]);
    const small = (k, n, T, max) => { const a = join(k), o = new T((a.length / n) * 4); for (let i = 0, j = 0; i < a.length; j += 4) for (let q = 0; q < n; q++, i++) o[j + q] = Math.round(a[i] * max); return new THREE.BufferAttribute(o, 4, true); };
    const w = join('uv');
    g.setAttribute('position', new THREE.Float32BufferAttribute(join('pos'), 3));
    g.setAttribute('normal', small('nor', 3, Int8Array, 127));
    g.setAttribute('color', small('col', 3, Uint16Array, 65535));
    { const c = g.attributes.color; for (let i = 3; i < c.array.length; i += 4) c.array[i] = 65535; }
    g.setAttribute('uv', new THREE.BufferAttribute(Uint16Array.from(w, (v) => Math.round(v * 65535)), 2, true));
    g.setAttribute('aSkin', small('rm', 3, Uint8Array, 255));
    if (join('spin').some(Boolean)) g.setAttribute('aSpin', new THREE.Float32BufferAttribute(join('spin'), 3));
    if (join('limb').some(Boolean)) g.setAttribute('aLimb', new THREE.Float32BufferAttribute(join('limb'), 4));
    const idx = A.idx.concat(B.idx.map((i) => i + n));
    g.setIndex(n + B.n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    g.addGroup(0, A.idx.length, 0);
    if (B.idx.length) g.addGroup(A.idx.length, B.idx.length, 1);
    g.computeBoundingSphere();
    g.userData.shared = true;
    return g;
  }
}

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** A smooth curve through rows of numbers. */
export function curve(p, i, t) {
  const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t2 = t * t, t3 = t2 * t;
  return b.map((v, k) => { const A = a[k] ?? v, C = c[k] ?? v, D = d[k] ?? C; return 0.5 * (2 * v + (C - A) * t + (2 * A - 5 * v + 4 * C - D) * t2 + (3 * v - A - 3 * C + D) * t3); });
}

// --- materials ----------------------------------------------------------------------------------------------------
/** Turning wheels: the angle comes from how far the vehicle has come, so nothing needs to be told about it. */
const SPIN = `
if (aSpin.z != 0.0) {
  vec2 f = vec2(modelMatrix[2].x, modelMatrix[2].z);
  float a = mod((modelMatrix[3].x * sign(f.x) + modelMatrix[3].z * sign(f.y)) * aSpin.z * 0.8, 6.28319), s = sin(a), c = cos(a);
  vec2 d = POS.yz - aSpin.xy;
  POS.yz = aSpin.xy + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}`;
/** Walking: aStep is (phase, amount) for each person. Tails (pivot -2) wag even when standing. */
const STEP = `
if (aLimb.y < -1.5) { POS.x += sin(aStep.x * 0.5) * aLimb.x; }
else if (aLimb.y < 0.0) { POS.z += sin(aStep.x + aLimb.w) * aLimb.x * aStep.y; }
else if (aLimb.x != 0.0 && aStep.y != 0.0) {
  float side = sign(aLimb.x);
  if (aLimb.z > 0.0 && POS.y < aLimb.z) {
    float b = max(0.0, sin(aStep.x + 1.1) * side) * 1.0 * aStep.y, s = sin(b), c = cos(b), y = POS.y - aLimb.z, z = POS.z - aLimb.w;
    POS.y = aLimb.z + y * c - z * s; POS.z = aLimb.w + y * s + z * c;
  }
  float a = -sin(aStep.x) * aLimb.x * aStep.y, s = sin(a), c = cos(a), y = POS.y - aLimb.y, z = POS.z - aLimb.w;
  POS.y = aLimb.y + y * c - z * s; POS.z = aLimb.w + y * s + z * c;
}`;
const patch = (m, move, skin) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${move ? 'attribute vec4 aLimb;\nattribute vec2 aStep;' : 'attribute vec3 aSpin;'}\n${skin ? 'attribute vec3 aSkin;\nvarying vec3 vSkin;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${(move ? STEP : SPIN).replaceAll('POS', 'transformed')}\n${skin ? 'vSkin = aSkin;' : ''}`);
    if (skin) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSkin.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSkin.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vSkin.z;');
  };
  m.customProgramCacheKey = () => `clay${move}${skin}`;
  m.userData.shared = true;
  return m;
};
let hard = null, soft = null, shiny = null;
/** For vehicles and loads: [solid, glass]. */
export const clayMat = () => (hard ||= [
  patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas.texture(), envMapIntensity: 1.15, side: THREE.DoubleSide }), false, true),
  Object.assign(new THREE.MeshStandardMaterial({ color: '#16242b', roughness: 0.04, metalness: 0.35, envMapIntensity: 2, transparent: true, opacity: 0.42, depthWrite: false }), { userData: { shared: true } }),
]);
/** For people and animals. */
export const folkMat = () => (soft ||= patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true, false));
/** The same for those who carry brass, silver and drums. */
export const showMat = () => (shiny ||= patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas.texture(), side: THREE.DoubleSide }), true, true));
