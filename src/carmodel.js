// Car bodies built in code. Each body is a dense loft with real wheel openings; lamps, grilles,
// shut lines and stripes are projected onto that surface so they follow its curves.
import * as THREE from 'three';
import { buildTruck, dressTaxi, cabin } from './vehicles.js';
import { Clay, clayMat } from './clay.js';
import { SKIN } from './body.js';
import { blobShadow } from './textures.js';
import { clamp, lerp, smoothstep } from './util.js';

/*
 * st    stations from tail to nose: [z (-.5...5 of length), half width factor, sill y, deck y]
 * fen   [front fender rise, rear fender rise]   how far the wings stand above the deck
 * flare [front, rear] extra width over the wheels, waist: how far the doors are pulled in
 * bow   [nose, tail] how far the corners are swept back
 * cab   [z tail base, z roof rear, z roof front, z screen base, roof y, half width at belt, at roof]
 * head/tail/grille  quads seen from the front or rear: [x0,y0, x1,y1, x2,y2, x3,y3], mirrored left/right
 */
const SHAPES = {
  // The white cab: a modern compact saloon with a tall roof and a short boot.
  taxi: {
    st: [[-0.5, 0.82, 0.4, 0.84], [-0.488, 0.9, 0.27, 0.985], [-0.43, 0.94, 0.2, 1.01], [-0.2, 0.965, 0.175, 0.97], [0.08, 0.965, 0.175, 0.94], [0.27, 0.965, 0.175, 0.9], [0.4, 0.94, 0.18, 0.83], [0.475, 0.87, 0.2, 0.71], [0.5, 0.76, 0.26, 0.56]],
    fen: [0.03, 0.025], flare: [0.035, 0.035], waist: 0.02, bow: [0.2, 0.1], crown: 0.035, crease: 1.1, low: 0.03,
    cab: [-0.43, -0.27, 0.03, 0.265, 1.5, 0.87, 0.68], sideGlass: [-0.335, 0.19],
    head: [[0.42, 0.63, 0.82, 0.69, 0.82, 0.83, 0.45, 0.72]], drl: [[0.44, 0.615, 0.81, 0.675, 0.81, 0.69, 0.44, 0.63]],
    grille: [[0, 0.5, 0.36, 0.5, 0.42, 0.69, 0, 0.69], [0, 0.25, 0.56, 0.25, 0.6, 0.38, 0, 0.4]], tail: [[0.42, 0.72, 0.77, 0.71, 0.77, 0.92, 0.48, 0.9]], exhaust: 'one',
  },
  sedan: {
    st: [[-0.5, 0.78, 0.42, 0.8], [-0.488, 0.88, 0.32, 0.89], [-0.4, 0.94, 0.25, 0.94], [-0.2, 0.96, 0.21, 0.95], [0.06, 0.95, 0.2, 0.94], [0.26, 0.95, 0.21, 0.92], [0.4, 0.92, 0.23, 0.89], [0.478, 0.85, 0.28, 0.82], [0.5, 0.74, 0.35, 0.68]],
    fen: [0.05, 0.03], flare: [0.03, 0.03], waist: 0.02, bow: [0.14, 0.1], crown: 0.045, crease: 1.0,
    cab: [-0.37, -0.25, 0.04, 0.2, 1.49, 0.86, 0.68], sideGlass: [-0.29, 0.13], chrome: true, round: true, sill: 'dark', wheel: 'muscle',
    grille: [[0, 0.52, 0.42, 0.52, 0.44, 0.74, 0, 0.76]], exhaust: 'one',
  },
  hatch: {
    st: [[-0.5, 0.82, 0.36, 0.8], [-0.488, 0.9, 0.25, 0.94], [-0.42, 0.95, 0.19, 0.97], [-0.2, 0.97, 0.165, 0.95], [0.08, 0.97, 0.165, 0.93], [0.26, 0.97, 0.165, 0.88], [0.4, 0.94, 0.17, 0.8], [0.475, 0.87, 0.19, 0.68], [0.5, 0.76, 0.25, 0.54]],
    fen: [0.03, 0.02], flare: [0.035, 0.045], waist: 0.02, bow: [0.22, 0.1], crown: 0.035, crease: 0.9,
    cab: [-0.485, -0.42, 0.02, 0.27, 1.43, 0.86, 0.66], spoiler: 'roof', wheel: 'twin5', sideGlass: [-0.44, 0.2],
    head: [[0.42, 0.62, 0.8, 0.66, 0.8, 0.79, 0.46, 0.7]], drl: [[0.44, 0.605, 0.8, 0.645, 0.8, 0.66, 0.44, 0.62]],
    grille: [[0, 0.57, 0.38, 0.6, 0.4, 0.69, 0, 0.67], [0, 0.25, 0.55, 0.25, 0.6, 0.42, 0, 0.44]], exhaust: 'pair',
  },
  // A tall, square off-roader with an upright windscreen.
  jeep: {
    st: [[-0.5, 0.9, 0.52, 0.98], [-0.49, 0.94, 0.42, 1.1], [-0.4, 0.96, 0.38, 1.12], [-0.2, 0.96, 0.36, 1.12], [0.06, 0.96, 0.36, 1.12], [0.2, 0.95, 0.36, 1.11], [0.38, 0.93, 0.38, 1.08], [0.48, 0.9, 0.42, 1.04], [0.5, 0.86, 0.48, 0.98]],
    fen: [0.02, 0.01], flare: [0.08, 0.08], waist: 0.02, bow: [0.05, 0.03], crown: 0.025, crease: 1.3, tall: true,
    cab: [-0.492, -0.475, 0.035, 0.125, 1.82, 0.93, 0.85], sideGlass: [-0.455, 0.09],
    grille: [[0, 0.68, 0.4, 0.68, 0.4, 0.96, 0, 0.96], [0, 0.48, 0.66, 0.48, 0.7, 0.6, 0, 0.6]], exhaust: 'one',
  },
  coupe: {
    st: [[-0.5, 0.74, 0.4, 0.78], [-0.485, 0.86, 0.27, 0.9], [-0.4, 0.93, 0.2, 0.95], [-0.25, 0.96, 0.165, 0.94], [-0.02, 0.93, 0.155, 0.88], [0.22, 0.95, 0.155, 0.83], [0.39, 0.92, 0.165, 0.75], [0.47, 0.82, 0.19, 0.64], [0.5, 0.66, 0.26, 0.5]],
    fen: [0.06, 0.065], flare: [0.035, 0.06], waist: 0.045, bow: [0.3, 0.16], crown: 0.035, crease: 1.0, low: 0.13,
    cab: [-0.44, -0.17, -0.02, 0.21, 1.29, 0.76, 0.58], sideGlass: [-0.3, 0.15], spoiler: 'duck',
    head: [[0.42, 0.55, 0.74, 0.62, 0.74, 0.74, 0.46, 0.64]], drl: [[0.42, 0.535, 0.74, 0.605, 0.74, 0.62, 0.42, 0.55]],
    grille: [[0, 0.27, 0.36, 0.27, 0.42, 0.42, 0, 0.42], [0.5, 0.28, 0.72, 0.32, 0.72, 0.45, 0.52, 0.42]], tail: [[0.4, 0.74, 0.8, 0.76, 0.8, 0.85, 0.42, 0.82]], exhaust: 'pair',
  },
  gt: {
    st: [[-0.5, 0.72, 0.4, 0.76], [-0.485, 0.86, 0.26, 0.9], [-0.4, 0.94, 0.17, 0.95], [-0.25, 0.97, 0.14, 0.94], [-0.04, 0.92, 0.13, 0.87], [0.2, 0.95, 0.13, 0.84], [0.38, 0.93, 0.14, 0.77], [0.47, 0.82, 0.16, 0.64], [0.5, 0.64, 0.22, 0.48]],
    fen: [0.075, 0.075], flare: [0.04, 0.075], waist: 0.06, bow: [0.34, 0.2], crown: 0.04, crease: 1.1, low: 0.15,
    cab: [-0.46, -0.21, -0.07, 0.11, 1.29, 0.74, 0.55], sideGlass: [-0.33, 0.055], spoiler: 'duck', sill: 'dark',
    head: [[0.4, 0.55, 0.7, 0.66, 0.74, 0.8, 0.52, 0.68]], drl: [[0.4, 0.535, 0.7, 0.64, 0.7, 0.66, 0.4, 0.555]],
    grille: [[0, 0.24, 0.5, 0.26, 0.6, 0.46, 0, 0.52]], tail: [[0.38, 0.77, 0.78, 0.74, 0.8, 0.81, 0.4, 0.82]], exhaust: 'quad',
  },
};

// --- helpers -----------------------------------------------------------------------------------

/** Smooth curve through [z, v...] rows; returns column c at z. */
function track(st, c) {
  return (z) => {
    let i = 0;
    while (i < st.length - 2 && z > st[i + 1][0]) i++;
    const a = st[Math.max(0, i - 1)], b = st[i], d = st[i + 1], e = st[Math.min(st.length - 1, i + 2)];
    const h = d[0] - b[0], t = clamp((z - b[0]) / h, 0, 1);
    const m0 = ((d[c] - a[c]) / (d[0] - a[0])) * h, m1 = ((e[c] - b[c]) / (e[0] - b[0])) * h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[c] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * d[c] + (t3 - t2) * m1;
  };
}

/** Un-indexed triangles with normals smoothed only across edges flatter than `deg`. */
function creased(tris, deg = 32) {
  const n = tris.length / 9, fn = new Float32Array(n * 3), map = new Map(), lim = Math.cos((deg * Math.PI) / 180);
  const key = (i) => (Math.round(tris[i] * 2000) * 32768 + Math.round(tris[i + 1] * 2000)) * 32768 + Math.round(tris[i + 2] * 2000);
  const keep = [];
  for (let t = 0; t < n; t++) {
    const o = t * 9;
    const ux = tris[o + 3] - tris[o], uy = tris[o + 4] - tris[o + 1], uz = tris[o + 5] - tris[o + 2];
    const vx = tris[o + 6] - tris[o], vy = tris[o + 7] - tris[o + 1], vz = tris[o + 8] - tris[o + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
    if (l < 1e-9) continue;
    keep.push(t);
    fn[t * 3] = x / l; fn[t * 3 + 1] = y / l; fn[t * 3 + 2] = z / l;
    for (let k = 0; k < 3; k++) { const q = key(o + k * 3); if (!map.has(q)) map.set(q, []); map.get(q).push([t, l]); }
  }
  const pos = new Float32Array(keep.length * 9), nor = new Float32Array(keep.length * 9);
  keep.forEach((t, j) => {
    for (let k = 0; k < 3; k++) {
      const o = t * 9 + k * 3;
      let x = 0, y = 0, z = 0;
      for (const [f, a] of map.get(key(o))) {
        const d = fn[f * 3] * fn[t * 3] + fn[f * 3 + 1] * fn[t * 3 + 1] + fn[f * 3 + 2] * fn[t * 3 + 2];
        if (d >= lim) { x += fn[f * 3] * a; y += fn[f * 3 + 1] * a; z += fn[f * 3 + 2] * a; }
      }
      const l = Math.hypot(x, y, z) || 1, p = j * 9 + k * 3;
      pos[p] = tris[o]; pos[p + 1] = tris[o + 1]; pos[p + 2] = tris[o + 2];
      nor[p] = x / l; nor[p + 1] = y / l; nor[p + 2] = z / l;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

const quadTo = (out, a, b, c, d) => { out.push(...a, ...b, ...c, ...a, ...c, ...d); };

/** Closed rings joined into a skin, with flat ends. Rings run clockwise seen from the nose. */
function skin(rings, out = [], ends = true) {
  const M = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < M; k++) {
    const j = (k + 1) % M;
    quadTo(out, rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]);
  }
  if (ends) for (const [r, flip] of [[rings[0], 0], [rings[rings.length - 1], 1]]) {
    const m = r.reduce((s, p) => [s[0] + p[0] / M, s[1] + p[1] / M, s[2] + p[2] / M], [0, 0, 0]);
    for (let k = 0; k < M; k++) { const j = (k + 1) % M; if (flip) out.push(...m, ...r[k], ...r[j]); else out.push(...m, ...r[j], ...r[k]); }
  }
  return out;
}

// --- bodies ------------------------------------------------------------------------------------

/**
 * A car body. body: painted parts, white; extra: everything with a colour of its own; lights and tails light up.
 * One Clay can be given for all four, with the colour to paint it.
 */
function buildBody(car, q, all = null, coat = '#ffffff') {
  const S = SHAPES[car.body], L = car.len, W = car.wid / 2, r = car.wheel, R = r * 1.13;
  const body = all || new Clay(q), c = all || new Clay(q), lights = all || new Clay(q), tails = all || new Clay(q), HEAD = all ? '#fff8e2' : '#ffffff', TAIL = all ? '#c3190f' : '#ffffff';
  const wz = [car.wb / 2, -car.wb / 2].map((z) => z + 0.015 * L);
  const fw = track(S.st, 1), fb = track(S.st, 2), ft = track(S.st, 3);
  // Wings always clear the tyres, even where the bonnet is lower than the wheel.
  const fen = wz.map((z, i) => Math.max(S.fen[i], r + R + 0.035 - ft(z / L)));
  const near = (z, w, s) => Math.exp(-(((z - w) / s) ** 2));
  const paint = [], glass = [], strips = [];
  const DARK = '#0c0d0f', CARBON = '#1a1c1f', CHROME = '#dfe4e7';

  /** Half cross-section at z (metres), bottom centre to top centre. */
  const cacheS = new Map(), half = c.seg(42, 14);
  const section = (z, arch = true) => {
    const k = z.toFixed(4) + arch;
    if (cacheS.has(k)) return cacheS.get(k);
    const n = z / L, front = near(z, wz[0], r * 1.7), rear = near(z, wz[1], r * 1.8), mid = smoothstep(0.75, 0, Math.abs(z - (wz[0] + wz[1]) / 2) / (car.wb / 2));
    const w = fw(n) * W + front * S.flare[0] + rear * S.flare[1], yb = fb(n), yt = ft(n), H = yt - yb;
    const taper = smoothstep(0.5, 0.34, Math.abs(n)), rise = (front * fen[0] + rear * fen[1]) * taper, pull = mid * S.waist;
    const cr = 0.007 * S.crease;
    const rough = [
      [0, yb], [0.8 * w - pull * 0.5, yb], [0.93 * w - pull * 0.6, yb + 0.03], [0.965 * w - pull, yb + H * 0.16], [0.955 * w - pull * 1.15, yb + H * 0.36],
      [0.975 * w - pull * 0.8, yb + H * 0.54], [0.995 * w - pull * 0.15 + cr, yb + H * 0.665], [0.99 * w - pull * 0.1 - cr, yb + H * 0.7],
      [0.965 * w, yb + H * 0.83 + rise * 0.62], [0.91 * w, yb + H * 0.94 + rise * 0.95], [0.82 * w, yt - 0.005 + rise], [0.7 * w, yt + rise * 0.74 + S.crown * 0.1],
      [0.55 * w, yt + rise * 0.24 + S.crown * 0.35], [0.3 * w, yt + S.crown * 0.78], [0, yt + S.crown],
    ];
    const at = [track(rough.map((v, i) => [i, v[0]]), 1), track(rough.map((v, i) => [i, v[1]]), 1)];
    const p = arch ? Array.from({ length: half + 1 }, (_, i) => { const t = (i / half) * 14; return [Math.max(0, at[0](t)), at[1](t)]; }) : rough;
    if (arch) for (const a of wz) {
      const d = Math.abs(z - a);
      if (d >= R) continue;
      const ya = r + Math.sqrt(R * R - d * d);
      p.forEach((q, i) => {
        const t = (i / half) * 14;
        if (!i) q[1] = Math.max(q[1], Math.min(ya, yt - 0.06));
        else if (t < 12 && q[1] < ya + t * 0.004) q[1] = ya + t * 0.004;
      });
    }
    cacheS.set(k, p);
    return p;
  };
  const bow = (z, fx) => {
    const n = z / L;
    return -S.bow[0] * fx * fx * smoothstep(0.2, 0.5, n) + S.bow[1] * fx * fx * smoothstep(-0.24, -0.5, n);
  };

  // Rows, packed closer round the wheel openings and at both ends.
  const zs = new Set();
  const nz = c.seg(64, 14), na = c.seg(28, 7);
  for (let i = 0; i <= nz; i++) zs.add(lerp(-0.5, 0.5, i / nz) * L);
  for (const n of !c.mid ? [-0.488, 0.488] : [-0.496, -0.492, -0.486, -0.478, 0.478, 0.486, 0.492, 0.496]) zs.add(n * L);
  for (const a of wz) {
    for (let i = 0; i <= na; i++) zs.add(a - Math.cos((i / na) * Math.PI) * R * 0.9999);
    zs.add(a - R - 0.001); zs.add(a + R + 0.001);
  }
  const rows = [...zs].sort((a, b) => a - b).filter((z, i, l) => !i || z - l[i - 1] > 0.0008);
  const ringAt = (z) => {
    const p = section(z), w = Math.max(...p.map((q) => q[0])) || 1;
    const pt = (q, s) => [s * q[0], q[1], z + bow(z, q[0] / w)];
    const out = p.map((q) => pt(q, 1));
    for (let i = p.length - 2; i > 0; i--) out.push(pt(p[i], -1));
    return out;
  };
  skin(rows.map(ringAt), paint, false);
  // Both ends are closed from side to side, following their curve.
  for (const [z, dir] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {
    const p = section(z), w = Math.max(...p.map((q) => q[0])) || 1, n = c.seg(24, 6), P = (i, k) => { const x = (1 - (2 * k) / n) * p[i][0]; return [x, p[i][1], z + bow(z, x / w)]; };
    for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < n; k++) { const a = P(i, k), b = P(i, k + 1), d = P(i + 1, k + 1), e = P(i + 1, k); if (dir > 0) quadTo(paint, a, e, d, b); else quadTo(paint, a, b, d, e); }
  }

  // --- projections onto the skin ---
  const topY = (x, z) => {
    const p = section(z, false), a = Math.abs(x);
    for (let i = p.length - 1; i > 6; i--) if (a <= p[i - 1][0]) { const t = (a - p[i][0]) / Math.max(1e-6, p[i - 1][0] - p[i][0]); return lerp(p[i][1], p[i - 1][1], t); }
    return p[8][1];
  };
  const sideX = (y, z) => {
    const p = section(z, false);
    let best = -1;
    for (let i = 1; i < p.length - 1; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[i + 1];
      if ((y - y0) * (y - y1) <= 0 && Math.abs(y1 - y0) > 1e-6) best = Math.max(best, lerp(x0, x1, (y - y0) / (y1 - y0)));
    }
    return best;
  };
  const endRaw = (x, y, dir) => {
    // Walk in from the end until the section contains (x, y), then refine.
    const has = (z) => { const h = sideX(y, z); return h >= Math.abs(x) && y <= topY(x, z) + 0.002; };
    let out = dir * L * 0.4999, z = out;
    for (let i = 0; i < 60 && !has(z); i++) { out = z; z -= dir * L * 0.006; }
    let inn = z;
    for (let i = 0; i < 12; i++) { const m = (out + inn) / 2; if (has(m)) inn = m; else out = m; }
    return inn;
  };
  const swept = (x, z) => z + bow(z, Math.abs(x) / Math.max(...section(z, false).map((q) => q[0])));
  const endZ = (x, y, dir) => swept(x, endRaw(x, y, dir));
  const endPt = (x, y, dir, o) => {
    // Points above or outside the nose wrap onto the bonnet and the wings instead of tearing away.
    const lim = L / 2 - 0.3, z = endRaw(x, y, dir);
    if (Math.abs(z) >= lim) return [x, y, swept(x, z) + dir * o];
    const side = sideX(y, dir * lim);
    if (side > 0) x = Math.min(x, side);
    return [x, Math.min(y, topY(x, dir * lim)) + o, swept(x, dir * lim) + dir * o];
  };
  const mir = (p, s) => { p[0] *= s; return p; };
  /** Lays a quad given in projection coordinates onto the body. fn maps (u, v) to a 3D point. */
  const lay = (dst, q, fn, color, nu = 8, nv = 4, want = null) => dst.sheet(c.seg(nu * 1.6, 2), c.seg(nv * 1.6, 2), (s, t) => { const u = lerp(lerp(q[0], q[2], s), lerp(q[6], q[4], s), t), v = lerp(lerp(q[1], q[3], s), lerp(q[7], q[5], s), t); return fn(u, v); }, color, { out: want });
  const lift = c.hi ? 0 : c.mid ? 0.012 : 0.022;
  const onFront = (dst, q, col, o = 0.008, nu, nv) => { for (const s of [1, -1]) lay(dst, q, (x, y) => mir(endPt(x, y, 1, o + lift), s), col, nu, nv, [0, 0, 1]); };
  const onRear = (dst, q, col, o = 0.008, nu, nv) => { for (const s of [1, -1]) lay(dst, q, (x, y) => mir(endPt(x, y, -1, o + lift), s), col, nu, nv, [0, 0, -1]); };
  const onTop = (dst, q, col, o = 0.006, nu = 3, nv = 10, both = true) => { for (const s of both ? [1, -1] : [1]) lay(dst, q, (x, z) => [s * x, topY(x, z) + o, z + bow(z, x / (fw(z / L) * W))], col, nu, nv, [0, 1, 0]); };
  const onSide = (dst, q, col, o = 0.006, nu = 10, nv = 3) => { for (const s of [1, -1]) lay(dst, q, (z, y) => [s * (sideX(y, z) + o), y, z + bow(z, 1)], col, nu, nv, [s, 0, 0]); };

  // Floor and wheel wells, so nothing shows through the openings.
  const inner = Math.min(...wz.map((z) => Math.max(...section(z, false).map((q) => q[0])))) - 0.31;
  c.as('plastic').box(0, 0.16, 0, inner * 2, 0.2, wz[0] - wz[1], DARK, { r: 0.01 });
  for (const z of wz) c.box(0, 0.16, z, inner * 2, Math.min(0.62, ft((z + R) / L) - 0.1, ft((z - R) / L) - 0.1) - 0.16, R * 2, DARK, { r: 0.01 });

  const outer = Math.max(...section(wz[0], false).map((q) => q[0])), outerR = Math.max(...section(wz[1], false).map((q) => q[0]));

  // --- cabin ---
  const belt = (z) => topY(Math.min(S.cab ? S.cab[5] * W : 0.5, fw(z / L) * W * 0.9), z) - 0.02;
  if (S.cab) {
    const [z0, z1, z2, z3, yR, wB, wT] = S.cab, yb0 = topY(0, z0 * L) - 0.03, yb3 = topY(0, z3 * L) - 0.03;
    // Centre line from the foot of the rear window over the roof to the foot of the windscreen.
    const pts = [[z0 * L, yb0], [lerp(z0, z1, 0.55) * L, lerp(yb0, yR, 0.68)], [z1 * L, yR - 0.012], [lerp(z1, z2, 0.5) * L, yR + 0.012], [z2 * L, yR - 0.008], [lerp(z2, z3, 0.5) * L, lerp(yR, yb3, 0.42)], [z3 * L, yb3]];
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const curve = pts.map((p, i) => [cum[i], p[0], p[1]]), cz = track(curve, 1), cy = track(curve, 2), T = cum[cum.length - 1];
    const halfAt = (y, z) => lerp(wB, wT, smoothstep(0, 1, clamp((y - lerp(yb0, yb3, 0.5)) / (yR - lerp(yb0, yb3, 0.5)), 0, 1)) * 0.75 + clamp((y - lerp(yb0, yb3, 0.5)) / (yR - lerp(yb0, yb3, 0.5)), 0, 1) * 0.25) * W * (z < z0 * L + 0.3 ? 0.97 : 1);
    const N = c.seg(64, 16), M = c.seg(24, 6), tz1 = cum[2], tz2 = cum[4];
    const surf = (t, u, o = 0) => {
      const y = cy(t) + o, z = cz(t), w = halfAt(y, z), f = t < tz1 ? 1 - t / tz1 : t > tz2 ? (t - tz2) / (T - tz2) : 0;
      const sweep = (t < tz1 ? 0.16 : -0.2) * f * u * u;
      return [u * w, y - 0.05 * u * u * (1 - f) - 0.035 * Math.abs(u) ** 6, z + sweep + (t < tz1 ? -o : t > tz2 ? o : 0)];
    }, P = (i, j) => surf((i / N) * T, (j / M) * 2 - 1);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const t = ((i + 0.5) / N) * T, u = Math.abs(((j + 0.5) / M) * 2 - 1);
      const isRoof = t > tz1 - 0.02 && t < tz2 + 0.02, pillar = u > 0.86;
      const dst = isRoof || pillar ? paint : glass;
      const a = P(i, j), b = P(i, j + 1), d = P(i + 1, j + 1), e = P(i + 1, j);
      quadTo(dst, a, e, d, b);
    }
    // Side windows between the roof edge and the belt line.
    const [g0, g1] = (S.sideGlass || [z1, z2]).map((z) => z * L);
    for (const s of [0, 1]) for (let i = 0; i < N; i++) {
      const K = c.seg(12, 4), E = [P(i, s ? M : 0), P(i + 1, s ? M : 0)], F = E.map((e) => { const z = e[2], b = Math.min(belt(z), e[1]); return [(s ? 1 : -1) * wB * W, b, z]; });
      for (let k = 0; k < K; k++) {
        const at = (n, v) => { const e = E[n], f = F[n], q = v * v * 0.35 + v * 0.65; return [lerp(e[0], f[0], q), lerp(e[1], f[1], v), lerp(e[2], f[2], v)]; };
        const a = at(0, k / K), b = at(1, k / K), d = at(1, (k + 1) / K), e = at(0, (k + 1) / K), zc = (a[2] + d[2]) / 2, tall = E[0][1] - F[0][1];
        const bp = Math.abs(zc - lerp(g0, g1, 0.36)) < 0.045;
        const isGlass = k > 0 && zc > g0 && zc < g1 && tall > 0.09 && !bp;
        const q = s ? [a, b, d, e] : [a, e, d, b];
        if (isGlass) quadTo(glass, ...q); else quadTo((bp && k > 0) || (zc > g0 && zc < g1 && k > 0) ? strips : paint, ...q);
      }
    }
    // Seals round the front and rear windows, and bright strips along the side ones.
    if (c.mid) {
      const e = 0.862, seal = (t0, t1) => { const p = []; for (let k = 0; k <= 6; k++) p.push(surf(lerp(t0, t1, k / 6), -e, 0.004)); for (let k = 1; k <= 6; k++) p.push(surf(t1, lerp(-e, e, k / 6), 0.004)); for (let k = 1; k <= 6; k++) p.push(surf(lerp(t1, t0, k / 6), e, 0.004)); return p; };
      c.as('rubber'); c.tube(seal(0.05, tz1 - 0.02).map((v) => [...v, 0.0125]), '#121315', { seg: 8, sub: 2 }).tube(seal(T - 0.05, tz2 + 0.02).map((v) => [...v, 0.0125]), '#121315', { seg: 8, sub: 2 });
      c.as(S.chrome ? 'chrome' : 'rubber');
      for (const s of [1, -1]) for (const v of [0, 1]) { const p = []; for (let i = 0; i <= N; i++) { const e = P(i, s > 0 ? M : 0), b = Math.min(belt(e[2]), e[1]); if (e[2] > g0 - 0.03 && e[2] < g1 + 0.03 && e[1] - b > 0.13) p.push(v ? [s * (wB * W + 0.004), b + 0.004, e[2], 0.009] : [lerp(e[0], s * wB * W, 0.07) + s * 0.004, lerp(e[1], b, 0.1), e[2], 0.007]); } if (p.length > 2) c.tube(p.filter((_, i) => !(i % 3)), S.chrome ? CHROME : '#121315', { seg: 7, sub: 3 }); }
      c.as('plastic'); for (const u of [-0.62, 0.04]) c.tube([[...surf(T - 0.01, u, 0.012), 0.01], [...surf(T - 0.12, u + 0.28, 0.018), 0.007]], '#121315', { seg: 6, sub: 1 }).tube([0, 0.5, 1].map((k) => [...surf(T - 0.06 - k * 0.2, u + 0.05 + k * 0.5, 0.012), 0.008]), '#121315', { seg: 6, sub: 2 });
    }
    if (c.hi) cabin(c, car, S, (z) => topY(0, z), car.id === 'taxi' ? 'taxi' : car.own ? { skin: SKIN[1], top: '#f2b705', hair: 'short', glasses: '#17191f', low: S.low || 0 } : car.id === 'hatch' ? { skin: SKIN[3], fem: true, hair: 'open', top: '#e64980', shoulder: 0.15, glasses: '#17191f' } : { skin: SKIN[2], top: '#eef1f4', hair: 'bald', tash: 1.4, hairC: '#8f8a80' });
    // Mirrors.
    const mz = (z3 - 0.055) * L, mx = Math.max(wB * W, 0.9 * fw(mz / L) * W), my = topY(mx * 0.95, mz) + 0.07;
    for (const s of [-1, 1]) {
      c.as(S.chrome ? 'chrome' : 'plastic').tube([[s * (mx - 0.1), my - 0.06, mz, 0.014], [s * (mx + 0.02), my - 0.01, mz + 0.01, 0.014], [s * (mx + 0.08), my + 0.03, mz, 0.018]], S.chrome ? CHROME : CARBON, { seg: 9, sub: 3 });
      if (S.chrome) c.ball(s * (mx + 0.1), my + 0.06, mz, 0.08, 0.058, 0.04, CHROME, { seg: 20 }); else body.as('paint').ball(s * (mx + 0.1), my + 0.05, mz, 0.1, 0.066, 0.065, coat, { seg: 20 });
      c.as('chrome').ball(s * (mx + 0.1), my + 0.055, mz - (S.chrome ? 0.03 : 0.052), S.chrome ? 0.068 : 0.082, 0.05, 0.018, '#a9bcc8', { seg: 16 });
    }
    body.as('paint').mesh(creased(paint, 40), coat);
    if (glass.length) c.as('dark').mesh(creased(glass, 50), c.hi ? '#ffffff' : '#26343d', undefined, true);
    if (strips.length) c.as('plastic').mesh(creased(strips, 30), CARBON);
  }

  // --- an off-roader's hardware ---
  function offroad() {
    const zf = endZ(0, 0.8, 1), zb = endZ(0, 0.8, -1), top = S.cab[4], z0 = S.cab[1] * L, z1 = S.cab[2] * L, rw = S.cab[6] * W;
    // Bright slots between round lamps, a winch bumper and spotlights.
    c.as('plastic').box(0, 0.66, zf - 0.01, W * 1.72, 0.33, 0.04, DARK, { r: 0.03 });
    body.as('paint'); for (let i = 0; i < 8; i++) body.box((i - 3.5) * 0.105, 0.69, zf + 0.018, 0.05, 0.27, 0.02, coat, { r: 0.01 });
    for (const s of [-1, 1]) {
      c.as('chrome').tube([[s * 0.66, 0.84, zf - 0.03, 0.115], [s * 0.66, 0.84, zf + 0.03, 0.122]], CHROME, { seg: 30, sub: 1, cap: 0.08 }); lights.as('lamp').ball(s * 0.66, 0.84, zf + 0.03, 0.102, 0.102, 0.034, HEAD, { seg: 26 });
      c.as('lamp').ball(s * 0.66, 0.66, zf + 0.012, 0.06, 0.03, 0.022, '#ff9a1f', { seg: 16 });
      c.as('plastic').ball(s * 0.34, 0.62, zf + 0.13, 0.085, 0.085, 0.045, DARK, { seg: 22 }); lights.as('lamp').ball(s * 0.34, 0.62, zf + 0.15, 0.07, 0.07, 0.035, HEAD, { seg: 22 });
      // Steps, and lamps on the back corners.
      c.as('metal').tube([[s * (W + 0.02), 0.34, wz[1] + R * 1.1, 0.032], [s * (W + 0.05), 0.33, 0, 0.034], [s * (W + 0.02), 0.34, wz[0] - R * 1.1, 0.032]], '#2b2e33', { seg: 12, sub: 5 });
      c.as('plastic').box(s * (W * 0.84), 0.74, zb - 0.012, 0.13, 0.3, 0.05, DARK, { r: 0.015 }); tails.as('lamp').box(s * (W * 0.84), 0.86, zb - 0.032, 0.1, 0.15, 0.04, TAIL, { r: 0.015 }); c.as('lamp').box(s * (W * 0.84), 0.77, zb - 0.032, 0.1, 0.07, 0.04, '#ff9a1f', { r: 0.012 });
    }
    c.as('metal').box(0, 0.45, zf + 0.06, W * 1.9, 0.17, 0.16, '#2b2e33', { r: 0.03 }).box(0, 0.45, zb - 0.06, W * 1.8, 0.14, 0.12, '#2b2e33', { r: 0.03 });
    // The spare wheel in the middle of the back door.
    c.in(0, 0.98, zb - 0.16, Math.PI / 2, () => c.tyre(0, 0, 0, r * 0.94, 0.2, { style: 'spoke', rim: '#c3cad0', side: 1, spin: false }));
    // A rack on the roof: bedrolls, a can of water and a rope round it all.
    c.as('metal'); const bar = (p) => c.tube(p.map((q) => [...q, 0.016]), '#2b2e33', { seg: 9, sub: 2 }), a = z0 + 0.16, b = z1 - 0.1, h = top + 0.1;
    for (const s of [-1, 1]) { bar([[s * rw * 0.86, h, a], [s * rw * 0.86, h, b]]); for (const z of [a, (a + b) / 2, b]) bar([[s * rw * 0.84, top - 0.03, z], [s * rw * 0.86, h, z]]); }
    for (let k = 0; k <= 5; k++) { const z = lerp(a, b, k / 5); bar([[-rw * 0.86, h - (k % 5 ? 0.05 : 0), z], [rw * 0.86, h - (k % 5 ? 0.05 : 0), z]]); }
    c.as('cloth'); [['#c2410c', 0.28], ['#2f6f86', 0.5]].forEach(([col, z]) => c.tube([[-0.42, h + 0.05, a + z, 0.09], [0.3, h + 0.05, a + z, 0.09]], (u, v) => (Math.sin(v * 31) > 0.6 ? '#f3ead2' : col), { seg: 24, sub: 1, cap: 0.3 }));
    c.as('plastic').box(0.1, h - 0.03, b - 0.34, 0.5, 0.2, 0.34, '#3b5d2a', { r: 0.04 }).box(-0.36, h - 0.03, b - 0.34, 0.2, 0.28, 0.3, '#e9c46a', { r: 0.03 });
    if (c.mid) for (const z of [0.28, 0.5]) for (const x of [-0.28, 0.16]) c.as('cloth').tube(Array.from({ length: 9 }, (_, k) => [x, h + 0.05 + Math.sin(k * 0.785) * 0.094, a + z + Math.cos(k * 0.785) * 0.094, 0.01]), '#2b2118', { seg: 6, sub: 2 });
  }

  // --- faces ---
  c.as('plastic'); for (const q of S.grille || []) onFront(c, q, DARK, 0.007, 10, 4);
  if (!S.round && !S.tall && c.mid) { c.as('chrome'); for (let i = 0; i < 4; i++) { const y = 0.29 + i * 0.036; for (const s of [-1, 1]) c.tube(Array.from({ length: 6 }, (_, k) => { const x = (k / 5) * 0.5; return [s * x, y, endZ(x, y, 1) + 0.014, 0.006]; }), '#8d959b', { seg: 6, sub: 2 }); } c.ball(0, 0.63, endZ(0, 0.63, 1) + 0.01, 0.055, 0.055, 0.014, CHROME, { seg: 22 }); }
  for (const q of S.head || []) {
    c.as('chrome'); onFront(c, q, '#59646b', 0.008, 10, 5);
    const m = [0, 2, 4, 6].reduce((s, i) => [s[0] + q[i] / 4, s[1] + q[i + 1] / 4], [0, 0]);
    for (const k of [-0.24, 0.24]) { const x = m[0] + k * (q[2] - q[0]), y = m[1] + k * (q[3] - q[1]), z = endZ(x, y, 1); for (const s of [-1, 1]) lights.as('lamp').ball(s * x, y, z + 0.012, 0.05, 0.046, 0.022, HEAD, { seg: 20 }); }
  }
  lights.as('lamp'); for (const q of S.drl || []) onFront(lights, q, HEAD, 0.014, 10, 1);
  for (const q of S.tail || []) {
    c.as(S.chrome ? 'chrome' : 'plastic'); onRear(c, q.map((v, i) => v + (i % 2 ? (i > 3 ? 0.014 : -0.014) : 0)), S.chrome ? CHROME : DARK, 0.006, 10, 3);
    tails.as('lamp'); onRear(tails, q, TAIL, 0.014, 10, 3);
  }
  if (S.tall) offroad();
  if (!S.round && !S.tail && !S.tall) for (const s of [-1, 1]) {
    // Tall lamps on the corners, red over amber over white.
    const x = 0.7, z = endZ(x, 0.84, -1); c.as('plastic').ball(s * x, 0.85, z + 0.02, 0.09, 0.16, 0.05, DARK, { seg: 24 });
    tails.as('lamp').ball(s * x, 0.9, z + 0.006, 0.075, 0.095, 0.05, TAIL, { seg: 24 }); c.as('lamp').ball(s * x, 0.785, z + 0.006, 0.066, 0.036, 0.048, '#ff9a1f', { seg: 18 }).ball(s * x, 0.73, z + 0.012, 0.05, 0.03, 0.042, '#f1f3f5', { seg: 18 });
  }
  if (S.round) {
    // Pontoon headlamps faired into the wings.
    for (const s of [-1, 1]) {
      const x = 0.6 * W, y = 0.575, z = endZ(x, y, 1);
      body.as('paint').ball(s * x, y, z - 0.13, 0.118, 0.118, 0.17, coat, { seg: 32 });
      c.as('chrome').tube([[s * x, y, z - 0.06, 0.1], [s * x, y, z + 0.018, 0.108]], CHROME, { seg: 30, sub: 1, cap: 0.08 });
      lights.as('lamp').ball(s * x, y, z + 0.018, 0.09, 0.09, 0.032, HEAD, { seg: 26 }).ball(s * 0.42, 0.42, endZ(0.42, 0.42, 1), 0.044, 0.044, 0.03, HEAD, { seg: 16 });
      c.as('lamp').ball(s * (x + 0.02), y - 0.17, z - 0.02, 0.04, 0.034, 0.03, '#ff9a1f', { seg: 14 });
      { const y = 0.71, x = 0.62, t = endZ(x, y, -1); c.as('chrome').ball(s * x, y, t + 0.012, 0.062, 0.125, 0.036, CHROME, { seg: 22 }); tails.as('lamp').ball(s * x, y + 0.02, t - 0.006, 0.05, 0.085, 0.034, TAIL, { seg: 22 }); c.as('lamp').ball(s * x, y - 0.075, t - 0.004, 0.042, 0.034, 0.032, '#ff9a1f', { seg: 16 }); }
      const t = endZ(0.46, 0.55, -1); c.as('chrome').tube([[s * 0.46, 0.55, t + 0.05, 0.055], [s * 0.46, 0.55, t - 0.022, 0.06]], CHROME, { seg: 24, sub: 1, cap: 0.08 }); tails.as('lamp').ball(s * 0.46, 0.55, t - 0.022, 0.05, 0.05, 0.025, TAIL, { seg: 18 });
    }
    // A wide smiling grille with bars, and a badge on the bonnet.
    c.as('chrome'); const n = c.hi ? 17 : 7; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 0.78, y1 = 0.735; c.tube([[x, 0.53, endZ(x, 0.53, 1) + 0.012, 0.0075], [x, 0.63, endZ(x, 0.63, 1) + 0.016, 0.0075], [x, y1, endZ(x, y1, 1) + 0.012, 0.0075]], CHROME, { seg: 7, sub: 3 }); }
    for (const y of [0.52, 0.745]) c.tube(Array.from({ length: 11 }, (_, k) => { const x = (k / 5 - 1) * 0.43; return [x, y, endZ(x, y, 1) + 0.014, 0.013]; }), CHROME, { seg: 9, sub: 2 });
    { const z = 0.44 * L; c.tube([[0, topY(0, z) - 0.004, z, 0.012, 0.012], [0, topY(0, z - 0.12) + 0.012, z - 0.12, 0.01, 0.018]], CHROME, { seg: 10, sub: 4 }); }
  }
  const bumper = (dir, y, xm) => { const p = (o, h) => Array.from({ length: 15 }, (_, i) => { const x = (i / 7 - 1) * xm; return [x, y + o, endZ(x, y, dir) + dir * 0.045, 0.026, h]; }); c.as('chrome').tube(p(0, 0.05), CHROME, { seg: 16, sub: 2 }); for (const s of [-1, 1]) { const x = s * xm * 0.5, z = endZ(x, y, dir) + dir * 0.075; c.tube([[x, y - 0.07, z, 0.026], [x, y, z, 0.03], [x, y + 0.075, z, 0.022]], CHROME, { seg: 14, sub: 3 }); } };
  if (S.chrome) { bumper(1, 0.36, fw(0.48) * W * 0.97); bumper(-1, 0.42, fw(-0.48) * W * 0.97); }
  if (car.id !== 'taxi') { const n = car.body === 'hatch' ? 'mh14' : 'mh12b', y = S.tall ? 0.48 : S.round ? 0.44 : 0.47; c.art(n, 0, y, S.tall ? endZ(0, 0.8, 1) + 0.148 : endZ(0, y, 1) + (S.round ? 0.07 : 0.02), 0.44, 0.107, 0).art(n, S.tall ? -0.42 : 0, S.tall ? 0.48 : 0.56, S.tall ? endZ(0, 0.8, -1) - 0.127 : endZ(0, 0.56, -1) - 0.02, 0.44, 0.107, Math.PI); }

  // --- shut lines, handles, sills ---
  const line = (q) => c.mid && onSide(c.as('rubber'), q, '#0e0f11', 0.003, 1, 8);
  const lineH = (z0, z1, y0, y1) => c.mid && onSide(c.as('rubber'), [z0, y0, z1, y0, z1, y1, z0, y1], '#0e0f11', 0.003, 14, 1);
  const sill = (z) => section(z, false)[0][1], dz0 = wz[1] + R * 1.12, dz1 = wz[0] - R * 1.18;
  const doorTop = (z) => section(z, false)[9][1] - 0.01;
  for (const z of [dz0, dz1]) { const a = sill(z) + 0.1, b = doorTop(z); line([z - 0.005, a, z + 0.005, a, z + 0.005, b, z - 0.005, b]); }
  { const y = sill((dz0 + dz1) / 2) + 0.1; lineH(dz0, dz1, y - 0.004, y + 0.004); }
  // Handles you could pull, a keyhole, a fuel cap.
  { const z = dz0 + 0.2, y = section(z, false)[7][1] + 0.03, x = sideX(y, z) + 0.012; for (const s of [-1, 1]) { c.as('chrome').tube([[s * (x - 0.012), y, z - 0.085, 0.009], [s * (x + 0.018), y + 0.004, z - 0.06, 0.012], [s * (x + 0.018), y + 0.004, z + 0.06, 0.012], [s * (x - 0.012), y, z + 0.085, 0.009]], S.chrome ? CHROME : '#8d959b', { seg: 10, sub: 4 }); if (c.hi) c.ball(s * (x - 0.008), y - 0.05, z - 0.05, 0.006, 0.013, 0.013, CHROME, { seg: 10 }); } }
  if (c.mid) { const z = -0.36 * L, y = 0.74, x = sideX(y, z); c.as('rubber').ring(x + 0.002, y, z, 0.085, 0.004, '#0e0f11', { axis: 'x', seg: 26, tube: 5 }); }
  for (const s of [-1, 1]) c.as(S.sill ? 'plastic' : 'plastic').tube(Array.from({ length: 7 }, (_, i) => { const z = lerp(wz[1] + R * 1.04, wz[0] - R * 1.04, i / 6), p = section(z, false); return [s * (p[2][0] + (S.sill ? 0.03 : 0.004)), p[2][1] - 0.005, z, S.sill ? 0.034 : 0.026]; }), CARBON, { seg: 12, sub: 3 });
  // Bonnet and boot.
  const hoodZ0 = S.cab ? (S.cab[3] + 0.012) * L : 0.09 * L, hoodZ1 = 0.435 * L, hx = fw(0.3) * W * 0.66;
  if (c.mid) for (const x of [hx]) onTop(c.as('rubber'), [x - 0.004, hoodZ0, x + 0.004, hoodZ0, x * 0.86 + 0.004, hoodZ1, x * 0.86 - 0.004, hoodZ1], '#0e0f11', 0.003, 1, 16);
  if (c.mid) onTop(c.as('rubber'), [0, hoodZ1 - 0.005, hx * 0.86, hoodZ1 - 0.005, hx * 0.86, hoodZ1 + 0.005, 0, hoodZ1 + 0.005], '#0e0f11', 0.003, 10, 1);

  // --- hardware ---
  const yRear = fb(-0.485), tw = fw(-0.48) * W;
  if (!S.chrome) onRear(c.as('plastic'), [0, yRear + 0.02, tw * 0.8, yRear + 0.02, tw * 0.8, yRear + 0.13, 0, yRear + 0.13], CARBON, 0.01, 10, 2);
  const ex = { pair: [[0.5, 0.045]], quad: [[0.46, 0.04], [0.57, 0.04]], one: [[0.42, 0.055]] }[S.exhaust];
  const exY = yRear - 0.015;
  for (const [x, rad] of ex) for (const s of S.exhaust === 'one' ? [1] : [-1, 1]) { const z = endZ(x, Math.max(exY, yRear + 0.04), -1); c.as('chrome').tube([[s * x, exY, z + 0.2, rad], [s * x, exY, z - 0.05, rad]], '#c2c8cc', { seg: 18, sub: 1, cap: 0.05 }).as('plastic').ball(s * x, exY, z - 0.05, rad * 0.82, rad * 0.82, 0.004, DARK, { seg: 14 }); }
  if (S.spoiler === 'duck') body.as('paint').tube(Array.from({ length: 13 }, (_, i) => { const x = (i / 6 - 1) * tw * 0.86, z = -0.476 * L; return [x, topY(x, z) + 0.022, z + bow(z, Math.abs(x) / tw) + 0.02, 0.075, 0.03]; }), coat, { seg: 16, sub: 2 });
  if (S.spoiler === 'roof') body.as('paint').box(0, S.cab[4] - 0.03, S.cab[1] * L - 0.06, S.cab[6] * W * 1.84, 0.035, 0.24, coat, { r: 0.018 });
  if (car.id === 'taxi') dressTaxi(c, car, (y, z) => sideX(y, z), endZ);
  const wheel = (k, w, side, spin, x = 0, z = 0) => k.tyre(x, spin ? r : 0, z, r, w, { style: S.chrome ? 'cap' : car.alloy ? 'spoke' : 'steel', rim: S.chrome ? '#e8dfc8' : '#c3cad0', side, spin });
  return { body, extra: c, lights, tails, wz, r, outer: [outer, outerR], decals: [], wheel: (w, side) => wheel(new Clay(q), w, side, false), roll: (w, side, x, z) => wheel(c, w, side, true, x, z) };
}

// --- materials ---------------------------------------------------------------------------------

const headMat = new THREE.MeshStandardMaterial({ color: '#fdfbf0', emissive: '#fff4d6', emissiveIntensity: 1.5, roughness: 0.15 });
const shadowMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
for (const m of [headMat, shadowMat]) m.userData.shared = true;
let clearcoat = true;
/** Clear-coat paint looks best but costs more; low quality turns it off. */
export const setClearcoat = (on) => { clearcoat = on; };

const TYRE = [0.2, 0.21], geoCache = new Map();
function carGeometry(car) {
  if (geoCache.has(car.id)) return geoCache.get(car.id);
  const p = car.body === 'truck' ? buildTruck(car) : buildBody(car, 1), tw = car.body === 'truck' ? [0.26, 0.3] : TYRE, geo = (c) => (c.tris ? c.geometry() : null);
  const g = {
    wz: p.wz, r: p.r, tw: tw[1], track: tw.map((w, i) => p.outer[i] - w / 2 + 0.004),
    body: geo(p.body), extra: geo(p.extra), lights: geo(p.lights), tails: geo(p.tails), wheels: tw.map((w) => [1, -1].map((s) => p.wheel(w, s).geometry())),
    decals: p.decals, shadow: new THREE.PlaneGeometry(car.wid * 1.3, car.len * 1.12).rotateX(-Math.PI / 2),
  };
  for (const d of g.decals) d.geo.userData.shared = true;
  g.shadow.userData.shared = true;
  geoCache.set(car.id, g);
  return g;
}

const MARK = '#7b3fa1', plain = new Map(), painted = new Map();
/** The whole car as one geometry for traffic, at detail q, in any colour. Its wheels turn by themselves. */
export function bakedCar(car, color, q = 1) {
  const id = `${car.id}|${q}`, key = `${id}|${color}`;
  if (painted.has(key)) return painted.get(key);
  if (!plain.has(id)) {
    const c = new Clay(q), p = buildBody(car, q, c, MARK);
    p.wz.forEach((z, i) => { for (const s of [1, -1]) p.roll(TYRE[i], s, s * (p.outer[i] - TYRE[i] / 2 + 0.004), z); });
    const g = c.geometry(), a = g.attributes.color.array, m = new THREE.Color(MARK).toArray().map((v) => Math.round(v * 65535)), at = [];
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - m[0]) + Math.abs(a[i + 1] - m[1]) + Math.abs(a[i + 2] - m[2]) < 9) at.push(i);
    plain.set(id, { g, at });
  }
  const { g, at } = plain.get(id), out = new THREE.BufferGeometry(), a = g.attributes.color.array.slice(), k = new THREE.Color(color).toArray().map((v) => Math.round(v * 65535));
  for (const i of at) { a[i] = k[0]; a[i + 1] = k[1]; a[i + 2] = k[2]; }
  for (const n in g.attributes) out.setAttribute(n, n === 'color' ? new THREE.BufferAttribute(a, 4, true) : g.attributes[n]);
  out.setIndex(g.index); for (const v of g.groups) out.addGroup(v.start, v.count, v.materialIndex);
  out.boundingSphere = g.boundingSphere; out.userData.shared = true;
  painted.set(key, out);
  return out;
}

/** The car the player drives. `set(car, pose)` copies pose, steering and wheel spin from the physics. */
export class CarModel {
  constructor(car, color = car.color) {
    this.car = car;
    const g = (this.parts = carGeometry(car)), mat = clayMat();
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.body = new THREE.Group();
    this.root.add(this.tilt);
    this.tilt.add(this.body);
    this.paint = clearcoat
      ? new THREE.MeshPhysicalMaterial({ roughness: 0.42, metalness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.35, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.25, envMapIntensity: 1.5, side: THREE.DoubleSide });
    this.tail = new THREE.MeshStandardMaterial({ color: '#8a1410', emissive: '#ff2510', emissiveIntensity: 0.55, roughness: 0.2 });
    const add = (geo, m, cast = false) => { if (!geo) return; const o = new THREE.Mesh(geo, m); o.castShadow = cast; this.body.add(o); };
    add(g.body, this.paint, true); add(g.extra, mat, true); add(g.lights, headMat); add(g.tails, this.tail);
    for (const d of g.decals) add(d.geo, d.mat);
    this.wheels = [];
    g.wz.forEach((z, i) => [1, -1].forEach((s, k) => {
      const w = new THREE.Mesh(g.wheels[i][k], mat);
      w.position.set(s * g.track[i], g.r, z);
      w.rotation.order = 'YXZ';
      w.castShadow = true;
      this.tilt.add(w);
      this.wheels.push(w);
    }));
    shadowMat.map ||= blobShadow();
    this.shadow = new THREE.Mesh(g.shadow, shadowMat);
    this.shadow.position.y = 0.025;
    this.shadow.renderOrder = 2;
    this.tilt.add(this.shadow);
    this.setColor(color);
    this._up = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._h = new THREE.Quaternion(); this._y = new THREE.Vector3(0, 1, 0);
  }

  setColor(color) { this.paint.color.set(color); }

  set(car, pose) {
    this.root.position.set(pose.x, pose.y, pose.z);
    this._up.set(-car.nx, 1, -car.nz).normalize();
    this._q.setFromUnitVectors(this._y, this._up);
    this.tilt.quaternion.copy(this._q).multiply(this._h.setFromAxisAngle(this._y, pose.h));
    this.body.rotation.set(car.pitch, 0, car.rollB);
    // The contact shadow lies on the ground, whatever the car above it is doing.
    if (car.gy !== undefined) { const up = pose.y - car.gy; this.shadow.position.y = 0.025 - up; this.shadow.scale.setScalar(Math.max(0.35, 1 - Math.max(0, up) * 0.16)); }
    const st = (car.delta || 0) * 1.15;
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      if (i < 2 || !car.input.handbrake) w.rotation.x = car.wheelSpin;
      if (i < 2) w.rotation.y = clamp(st, -0.6, 0.6);
      w.position.y = this.parts.r + (car.wy ? car.wy[i] : 0);
    }
    this.tail.emissiveIntensity = car.input.brake > 0.1 || car.input.handbrake ? 3 : 0.55;
    this.shadow.visible = car.gap < 1.5;
  }

  dispose() {
    this.paint.dispose(); this.tail.dispose();
    this.root.removeFromParent();
  }
}
