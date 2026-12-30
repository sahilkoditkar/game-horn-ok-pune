// One continuous skin over a set of bones, for animals. Limbs flow into the body instead of being stuck on.
import { curve } from './clay.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * chains: { pts: [[x, y, z, r], ...], wide, k, limb }. The left half only: everything is mirrored in x.
 * wide squeezes a chain sideways, k is how softly it melts into the rest (metres), limb is [amp, pivot, knee, z].
 */
export class Sculpt {
  constructor(chains) {
    this.parts = chains.map((c) => {
      const p = [], S = 5, w = c.wide || 1;
      for (let i = 0; i + 1 < c.pts.length; i++) for (let j = 0; j < S; j++) p.push(curve(c.pts, i, j / S));
      p.push(c.pts[c.pts.length - 1]);
      const seg = [];
      for (let i = 0; i + 1 < p.length; i++) { const [x, y, z, r] = p[i], q = p[i + 1], a = (q[0] - x) / w, b = q[1] - y, d = q[2] - z; seg.push([x / w, y, z, r, a, b, d, q[3] - r, 1 / (a * a + b * b + d * d || 1)]); }
      // A ball around the whole chain, to pass over it quickly.
      const m = [0, 1, 2].map((k) => seg.reduce((t, s) => t + s[k] + s[k + 4] / 2, 0) / seg.length), R = Math.max(...seg.flatMap((s) => [Math.hypot(s[0] - m[0], s[1] - m[1], s[2] - m[2]) + s[3], Math.hypot(s[0] + s[4] - m[0], s[1] + s[5] - m[1], s[2] + s[6] - m[2]) + s[3] + s[7]]));
      return { ...c, w, seg, m, R };
    });
    const all = chains.flatMap((c) => c.pts), lo = (k) => Math.min(...all.map((p) => p[k] - p[3])) - 0.03, hi = (k) => Math.max(...all.map((p) => p[k] + p[3])) + 0.03;
    this.box = [[-hi(0), lo(1), lo(2)], [hi(0), hi(1), hi(2)]];
  }

  /** How far a point is from one chain. */
  one(P, x, y, z) {
    let m = 1e9; x = Math.abs(x) / P.w;
    for (const s of P.seg) {
      const a = x - s[0], b = y - s[1], c = z - s[2], t = Math.max(0, Math.min(1, (a * s[4] + b * s[5] + c * s[6]) * s[8])), X = a - s[4] * t, Y = b - s[5] * t, Z = c - s[6] * t;
      const d = Math.sqrt(X * X + Y * Y + Z * Z) - s[3] - s[7] * t; if (d < m) m = d;
    }
    return m;
  }

  /** How far a point is from the skin; negative is inside. */
  at(x, y, z) {
    let d = 1e9;
    for (const P of this.parts) {
      const a = Math.abs(x) / P.w - P.m[0], b = y - P.m[1], g = z - P.m[2], D = d + P.k + P.R; if (D > 0 && a * a + b * b + g * g > D * D) continue;
      const e = this.one(P, x, y, z), h = Math.max(P.k - Math.abs(d - e), 0) / P.k; d = Math.min(d, e) - h * h * P.k * 0.25;
    }
    return d;
  }

  normal(x, y, z, e = 0.004) {
    const a = this.at(x + e, y, z) - this.at(x - e, y, z), b = this.at(x, y + e, z) - this.at(x, y - e, z), c = this.at(x, y, z + e) - this.at(x, y, z - e), l = Math.hypot(a, b, c) || 1;
    return [a / l, b / l, c / l];
  }

  /** The nearest place on the skin, and which way it faces there. */
  on(p) {
    let [x, y, z] = p, n;
    for (let i = 0; i < 4; i++) { n = this.normal(x, y, z); const d = this.at(x, y, z); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; }
    return { p: [x, y, z], n };
  }

  /** Swing for a point: full on the leg, fading out where it melts into the body. */
  _limb(x, y, z) {
    let leg = null, dl = 1e9, db = 1e9;
    for (const P of this.parts) { const d = this.one(P, x, y, z); if (!P.limb) db = Math.min(db, d); else if (d < dl) { dl = d; leg = P.limb; } }
    if (!leg) return null;
    if (leg[1] < 0) return dl < db ? [typeof leg[0] === 'function' ? leg[0](x, y, z) : leg[0], leg[1], 0, 0] : null;
    const w = smooth(-0.03, 0.05, db - dl) * smooth(leg[1] + 0.05, leg[1] - 0.12, y);
    return w > 0.01 ? [leg[0] * w * (x < 0 ? -1 : 1), leg[1], leg[2], leg[3]] : null;
  }

  /** Puts the skin into c, in cells of h metres. color(p, n) paints it. */
  into(c, h, color) {
    const [lo, hi] = this.box, half = Math.ceil(hi[0] / h), nx = half * 2 + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
    const f = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => (i * ny + j) * nz + k, B = 4, far = h * B * 1.25;
    // Only the blocks near the skin are worked out in full.
    for (let i = half; i < nx; i += B) for (let j = 0; j < ny; j += B) for (let k = 0; k < nz; k += B) {
      const d = this.at((i + 1.5 - half) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), skip = Math.abs(d) > far;
      for (let a = i; a < Math.min(nx, i + B); a++) for (let b = j; b < Math.min(ny, j + B); b++) for (let e = k; e < Math.min(nz, k + B); e++) f[id(a, b, e)] = f[id(2 * half - a, b, e)] = skip ? d : this.at((a - half) * h, lo[1] + b * h, lo[2] + e * h);
    }
    const vert = new Int32Array(f.length).fill(-1), S = c.solid, old = c.bone, E = [];
    for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) if (!(a & s)) E.push([a, a | s]);
    for (let i = 0; i + 1 < nx; i++) for (let j = 0; j + 1 < ny; j++) for (let k = 0; k + 1 < nz; k++) {
      const o = id(i, j, k), v = [f[o], f[id(i + 1, j, k)], f[id(i, j + 1, k)], f[id(i + 1, j + 1, k)], f[o + 1], f[id(i + 1, j, k + 1)], f[id(i, j + 1, k + 1)], f[id(i + 1, j + 1, k + 1)]];
      let in_ = 0; for (const q of v) if (q < 0) in_++;
      if (!in_ || in_ === 8) continue;
      let X = 0, Y = 0, Z = 0, m = 0;
      for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
      let x = (i - half + X / m) * h, y = lo[1] + (j + Y / m) * h, z = lo[2] + (k + Z / m) * h, n = this.normal(x, y, z);
      const d = Math.max(-h, Math.min(h, this.at(x, y, z))); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; n = this.normal(x, y, z);
      c.bone = this._limb(x, y, z); vert[o] = c.dot([x, y, z], n, color([x, y, z], n));
    }
    c.bone = old;
    const quad = (a, b, e, d, flip) => { if (a < 0 || b < 0 || e < 0 || d < 0) return; if (flip) S.idx.push(a, e, b, a, d, e); else S.idx.push(a, b, e, a, e, d); };
    for (let i = 1; i + 1 < nx; i++) for (let j = 1; j + 1 < ny; j++) for (let k = 1; k + 1 < nz; k++) {
      const o = id(i, j, k), s = f[o] < 0, X = ny * nz, Y = nz;
      if (s !== f[o + X] < 0) quad(vert[o - Y - 1], vert[o - 1], vert[o], vert[o - Y], !s);
      if (s !== f[o + Y] < 0) quad(vert[o - X - 1], vert[o - X], vert[o], vert[o - 1], !s);
      if (s !== f[o + 1] < 0) quad(vert[o - X - Y], vert[o - Y], vert[o], vert[o - X], !s);
    }
    return c;
  }

  /** The same animal from far away: plain tubes. */
  rough(c, color) {
    for (const P of this.parts) for (const s of P.pts.some((p) => p[0]) ? [1, -1] : [1]) {
      const L = P.limb, draw = () => c.tube(P.pts.map(([x, y, z, r]) => [x * s, y, z, r * P.w, r]), (u) => { const p = curve(P.pts, Math.min(P.pts.length - 2, Math.floor(u * (P.pts.length - 1))), u * (P.pts.length - 1) % 1); return color([p[0] * s, p[1], p[2]], [0, 0.3, 0]); }, { seg: 14, sub: 3 });
      if (L && L[1] > 0) c.swing(L[0] * s, L[1], L[2], L[3], draw); else draw();
    }
    return c;
  }
}
