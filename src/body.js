// The human body: faces, hair, hands, clothes. Characters are put together from these in figures.js.
// Everyone faces +z and stands on y = 0; -x is their right hand. Sizes are metres for someone 1.72 m tall.
import { rgb } from './geo.js';

const lerp = (a, b, t) => a + (b - a) * t, mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
const add = (p, d, k = 1) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const tone = (c, k) => rgb(c).map((v) => Math.min(1, v * k));
export const SKIN = ['#9a6240', '#b57a50', '#7d4c31', '#c48e63', '#8a5638', '#a96d45'];
const HAIR = '#1a1412';

/** Smooth rows of a table: [y, side radius, depth, forward]. */
function rowsAt(rows, y) {
  let i = 0;
  while (i < rows.length - 2 && (rows[0][0] < rows[1][0] ? y > rows[i + 1][0] : y < rows[i + 1][0])) i++;
  const a = rows[i], b = rows[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), s = t * t * (3 - 2 * t) * 0.6 + t * 0.4;
  return [lerp(a[1], b[1], s), lerp(a[2], b[2], s), lerp(a[3] || 0, b[3] || 0, s)];
}
/** Cloth hanging round the body: rows from bottom to top. color may be (y, angle) => colour, angle 0 in front. folds grow towards the bottom. */
export function drape(c, rows, color, { seg = 40, up = 14, folds = 0, n = 9, pow = 2.25, front = 0 } = {}) {
  const y0 = rows[0][0], y1 = rows[rows.length - 1][0], e = 2 / pow, f = (v) => Math.sign(v) * Math.abs(v) ** e;
  return c.sheet(c.seg(up, 4), c.seg(seg, 8), (u, v) => {
    const y = lerp(y0, y1, u), [rx, rz, z] = rowsAt(rows, y), a = v * 6.28319, w = (1 - u) ** 0.8;
    let k = 1 + folds * w * (Math.sin(a * n + 0.7) * 0.6 + Math.sin(a * (n + 4) + 2.1) * 0.4);
    if (front) { const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d < 0.62) k += front * Math.cos(d * 2.5) * (0.55 + 0.45 * Math.sin(a * 34)) * (0.35 + 0.65 * w); }
    return [f(Math.sin(a)) * rx * k, y, f(Math.cos(a)) * rz * k + z];
  }, typeof color === 'function' ? (u, v) => color(lerp(y0, y1, u), v > 0.5 ? v * 6.28319 - 6.28319 : v * 6.28319) : color, { loop: true });
}

// --- heads ----------------------------------------------------------------------------------------------------------
/** The skull: a is the angle down from the crown, b round from the nose. */
const skull = (a, b, o, k = 1) => {
  const w = Math.sin(a) ** (a < 1.571 ? 0.74 : 0.9), X = w * Math.sin(b), Y = Math.cos(a), Z = w * Math.cos(b), low = Math.max(0, -Y), jaw = o.kid ? 0.16 : o.fem ? 0.36 : 0.26, wide = o.kid ? 0.087 : o.wide || 0.081;
  return [X * wide * (1 - jaw * low * low) * k, Y * (o.kid ? 0.108 : 0.118) * k, (Z > 0 ? Z * 0.094 + low * low * 0.012 * Z : Z * 0.106 * (1 - 0.3 * low)) * k];
};
const faceZ = (x, y, o) => { const Y = y / (o.kid ? 0.108 : 0.118), low = Math.max(0, -Y), wide = (o.kid ? 0.087 : o.wide || 0.081) * (1 - (o.kid ? 0.16 : o.fem ? 0.36 : 0.26) * low * low), Z = Math.sqrt(Math.max(0, (1 - Y * Y) ** (Y > 0 ? 0.74 : 0.9) - (x / wide) ** 2)); return Z * (0.094 + low * low * 0.012); };

/** Head with face and hair, centred on y = o.headY. face: smile | grin | shout | calm | sing. */
export function head(c, o) {
  const s = (o.head || 1.2) * (o.kid ? 1.2 : 1), y = o.headY || 1.605, skin = o.skin, hair = o.hairC || HAIR, F = (x, y, d = 0) => [x, y, faceZ(x, y, o) + d];
  c.in(0, y, 0.012, o.turn || 0, () => {
    c.as('skin').sheet(c.seg(22, 6), c.seg(28, 8), (u, v) => skull(u * Math.PI, v * 6.28319, o), (u, v) => { const b = Math.cos(v * 6.28319); return u > 0.5 && u < 0.72 && b > 0.35 && b < 0.93 ? tone(skin, 1.09) : skin; }, { loop: true });
    if (c.mid) {
      const lip = o.lip || (o.fem ? '#a8323f' : tone(skin, 0.72)), eye = o.kid ? 1.22 : o.fem ? 1.12 : 1;
      for (const e of [-1, 1]) {
        const [ex, ey, ez] = F(e * 0.0325, 0.01);
        c.ball(ex, ey, ez - 0.0035, 0.0165 * eye, 0.0118 * eye, 0.009, '#fdfaf4', { seg: 12 }).ball(ex - e * 0.0008 + (o.look || 0) * 0.004, ey, ez + 0.0035 * eye, 0.0078 * eye, 0.0088 * eye, 0.0036, '#241208', { seg: 10 });
        if (c.hi) {
          c.ball(ex + 0.003, ey + 0.004, ez + 0.0066 * eye, 0.0019, 0.0019, 0.0014, '#ffffff', { seg: 5 });
          c.tube([[ex - 0.0175 * eye, ey - 0.001, ez - 0.001, 0.0016], [ex - 0.008 * eye, ey + 0.0105 * eye, ez + 0.0045, 0.0026], [ex + 0.008 * eye, ey + 0.0105 * eye, ez + 0.0045, 0.0026], [ex + 0.0175 * eye, ey - 0.001, ez - 0.001, 0.0016]], o.fem ? '#17100e' : tone(skin, 0.45), { seg: 6, sub: 3 });
        }
        const br = o.browC || (hair === HAIR ? HAIR : hair), t = o.brow || 0;
        c.tube([[...F(e * 0.014, 0.0385 - t * 0.005, 0.002), 0.0036], [...F(e * 0.033, 0.0425, 0.003), 0.0044], [...F(e * 0.052, 0.0335 + t * 0.003, 0.002), 0.002]], br, { seg: 6, sub: 3 });
        const ear = o.kid ? 0.087 : 0.08;
        if (!o.earsHid) { c.ball(e * ear, -0.002, -0.006, 0.011, 0.026, 0.018, skin, { seg: 12 }); if (c.hi) c.ball(e * (ear + 0.006), 0, -0.004, 0.006, 0.015, 0.01, tone(skin, 0.8), { seg: 8 }); }
        if (o.jhumka) { c.as('gold').ball(e * (ear + 0.004), -0.031, -0.002, 0.007, 0.008, 0.007, '#ffc83d', { seg: 8 }); c.ball(e * (ear + 0.004), -0.044, -0.002, 0.0095, 0.006, 0.0095, '#ffc83d', { seg: 8 }); c.as('skin'); }
        if (o.glasses) c.as('metal').ring(ex, ey, ez + 0.011, 0.0225, 0.0021, o.glasses, { axis: 'z', seg: 18, tube: 5 }).tube([[ex + e * 0.022, ey + 0.004, ez + 0.009, 0.0018], [e * 0.083, 0.012, 0, 0.0018]], o.glasses, { seg: 5, sub: 1 }).as('skin');
        if (c.hi) c.ball(...F(e * 0.0095, -0.027, 0.006), 0.0068, 0.0055, 0.0075, tone(skin, 0.94), { seg: 8 });
      }
      if (o.glasses) c.as('metal').tube([[...F(-0.011, 0.013, 0.012), 0.0018], [...F(0.011, 0.013, 0.012), 0.0018]], o.glasses, { seg: 5, sub: 1 }).as('skin');
      const nz = faceZ(0, -0.02, o), k = o.kid ? 0.72 : o.fem ? 0.86 : 1.06;
      c.tube([[0, 0.022, faceZ(0, 0.022, o) - 0.003, 0.0055 * k], [0, 0.002, nz + 0.004 * k, 0.0068 * k], [0, -0.019, nz + 0.0135 * k, 0.0098 * k]], skin, { seg: 9, sub: 3 });
      const face = o.face || 'smile';
      if (face === 'shout' || face === 'sing') {
        const h = face === 'sing' ? 0.0135 : 0.0165;
        c.ball(...F(0, -0.061, -0.003), 0.0195, h, 0.0085, '#4a1210', { seg: 14 }).ring(...F(0, -0.061, 0.0035), 0.0165, 0.0036, lip, { axis: 'z', seg: 16, tube: 6, sx: 1.15 });
        if (c.hi) c.box(0, -0.0535, faceZ(0, -0.052, o) + 0.0015, 0.024, 0.006, 0.006, '#fffdf6', { r: 0.002 });
      } else if (face === 'grin') {
        c.sheet(c.seg(10, 4), 3, (u, v) => { const x = (u * 2 - 1) * 0.03, a = -0.05 - 0.004 * (1 - (u * 2 - 1) ** 2), b = -0.05 - 0.023 * (1 - (u * 2 - 1) ** 2); return F(x, lerp(a, b, v), 0.0028); }, (u, v) => (v > 0.7 ? '#7a2420' : '#fffdf6'), { out: [0, 0, 1] });
        c.tube([-1, -0.5, 0, 0.5, 1].map((x) => [...F(x * 0.031, -0.05 - 0.0235 * (1 - x * x), 0.0025), 0.0034]), lip, { seg: 6, sub: 3 }).tube([-1, 0, 1].map((x) => [...F(x * 0.031, -0.05 - 0.003 * (1 - x * x), 0.0028), 0.0028]), lip, { seg: 6, sub: 3 });
      } else {
        const d = face === 'smile' ? 0.0105 : face === 'grim' ? -0.005 : 0.0025;
        c.tube([-1, -0.5, 0, 0.5, 1].map((x) => [...F(x * 0.026, -0.053 - d * (1 - x * x), 0.0015), 0.0046 - Math.abs(x) * 0.0022]), lip, { seg: 7, sub: 3 });
      }
      if (o.tash) for (const e of [-1, 1]) { const m = o.tash; c.tube([[...F(e * 0.001, -0.0395, 0.004), 0.0065 * m], [...F(e * 0.018, -0.0425, 0.005), 0.0085 * m], [...F(e * 0.034, -0.045, 0.004), 0.0058 * m], [...F(e * 0.045, -0.037 - 0.008 * (m < 1.2), 0.004), 0.0022 * m]], hair, { seg: 8, sub: 3 }); }
      if (o.beard) c.sheet(c.seg(10, 4), c.seg(20, 7), (u, v) => { const b = (v * 2 - 1) * 1.62, a = lerp(1.78 + 0.36 * Math.cos(b * 0.95) ** 2, 2.95, u); return skull(a, b, o, 1.035 + 0.02 * u); }, hair, { out: [0, -0.4, 1] });
      if (o.bindi) c.ball(...F(0, 0.036, 0.001), 0.0052, 0.0052, 0.0025, o.bindi, { seg: 8 });
      if (o.tilak) { for (const e of o.tilak === 'v' ? [-1, 1] : [0]) c.tube([[...F(e * 0.008, 0.066, 0.001), 0.0027], [...F(e * 0.004, 0.026, 0.0025), 0.0027]], o.tilak === 'v' ? '#fff1cf' : '#d9480f', { seg: 6, sub: 2 }); if (o.tilak === 'v') c.ball(...F(0, 0.03, 0.002), 0.004, 0.004, 0.002, '#1c1512', { seg: 6 }); }
      if (o.nath) c.as('gold').ring(0.012, -0.032, nz + 0.016, 0.0095, 0.002, '#ffd43b', { axis: 'z', seg: 12, tube: 5 }).as('skin');
    }
    hairdo(c, o, hair);
    o.hat?.(c, o);
  }, { s, pitch: o.nod || 0, roll: o.tilt || 0 });
  c.as('skin').tube([[0, y - 0.21, -0.006, 0.054], [0, y - 0.13, -0.002, 0.045], [0, y - 0.06, 0.004, 0.046]].map((p) => (o.fem || o.kid ? [p[0], p[1], p[2], p[3] * 0.86] : p)), skin, { seg: 14, sub: 3, cap: false });
}

function hairdo(c, o, hair) {
  const style = o.hair || 'short';
  if (style === 'none') return;
  c.as('cloth');
  const line = style === 'bald' ? (b) => (Math.abs(b) < 1.5 ? 0.02 : 1.95) : null;
  const long = o.fem && style !== 'crop', deep = 1 + (o.puff || (long ? 0.075 : 0.085));
  // From the crown down to the hairline.
  const edge = (b) => { const k = Math.abs(b); if (line) return line(b); if (long && k < 1.2) return 0.74 + 0.72 * (k / 1.2) ** 0.8; const front = o.brush ? 0.9 : 0.95, side = long ? 1.62 : 1.5, back = long ? 2.35 : 2.18; return k < 0.95 ? lerp(front, front + 0.06, (k / 0.95) ** 3) : k < 1.45 ? lerp(front + 0.06, side, (k - 0.95) / 0.5) : k < 1.8 ? side + 0.04 : lerp(side + 0.04, back, Math.min(1, (k - 1.8) / 0.5)); };
  if (style !== 'bald') c.sheet(c.seg(12, 4), c.seg(36, 8), (u, v) => {
    const b = v * 6.28319 - Math.PI, a = u * edge(b) + 0.0001, part = long ? 1 - 0.035 * Math.exp(-((b / 0.13) ** 2)) * (u > 0.1) : 1, wavy = 1 + (o.curl || 0.012) * Math.sin(b * (o.curl ? 11 : 17) + u * 7) * Math.sin(u * 9);
    const lift = o.brush && Math.cos(b) > 0 ? 1 + o.brush * Math.cos(b) * u * (1.1 - u) * 2.4 : 1;
    const p = skull(a, b, o, (u > 0.97 ? 1.012 : deep) * part * wavy); p[1] *= lift; return p;
  }, (u, v) => (Math.sin(v * 95) > 0.55 ? tone(hair, 1.7) : hair), { loop: true });
  else c.sheet(c.seg(6, 3), c.seg(20, 6), (u, v) => { const b = 1.35 + v * (6.28319 - 2.7); return skull(lerp(1.15, 2.1, u), b, o, 1.05); }, hair, { out: [0, 0, -1] });
  const flowers = (x, y, z, R, axis, n = 18) => { if (c.mid) for (let i = 0; i < (c.hi ? n : n >> 1); i++) { const a = (i / (c.hi ? n : n >> 1)) * 6.28319, p = Math.cos(a) * R, q = Math.sin(a) * R; c.ball(x + p, axis === 'z' ? y + q : y, axis === 'z' ? z : z + q, 0.0125, 0.0125, 0.0125, i % 5 ? '#fffdf4' : '#ffb3c7', { seg: 6 }); } };
  if (style === 'bun') { c.ball(0, -0.028, -0.122, 0.05, 0.047, 0.04, hair, { seg: 16 }); if (c.hi) c.ring(0, -0.028, -0.152, 0.022, 0.011, tone(hair, 1.6), { axis: 'z', seg: 16, tube: 6 }); if (o.gajra) flowers(0, -0.028, -0.118, 0.056, 'z'); }
  if (style === 'braid') {
    const n = c.hi ? 9 : c.mid ? 5 : 0;
    for (let i = 0; i < n; i++) { const t = i / (n - 1); for (const s of c.hi ? [-1, 1] : [0]) c.ball(s * 0.011 * (1 - t * 0.4) + 0.004, -0.06 - t * 0.33, -0.118 - Math.sin(t * 2.6) * 0.02, 0.021 * (1 - t * 0.35), 0.031, 0.019 * (1 - t * 0.3), i % 2 ? tone(hair, 1.4) : hair, { seg: 8 }); }
    if (!n) c.tube([[0, -0.05, -0.11, 0.022], [0, -0.4, -0.13, 0.012]], hair, { sub: 1 });
    c.ball(0.004, -0.405, -0.13, 0.013, 0.017, 0.013, o.tie || '#e03131', { seg: 8 });
    if (o.gajra) for (let i = 0; i < (c.hi ? 16 : 6); i++) { const t = i / 15; c.ball(Math.sin(t * 9) * 0.02, -0.04 - t * 0.12, -0.137 - t * 0.012, 0.0125, 0.0125, 0.0125, '#fffdf4', { seg: 6 }); }
  }
  if (style === 'pony') c.tube([[0, 0.03, -0.108, 0.02], [0, 0.035, -0.15, 0.028], [0, -0.06, -0.175, 0.031], [0.004, -0.19, -0.155, 0.02], [0.006, -0.26, -0.13, 0.005]], (u, v) => (Math.sin(v * 40) > 0.4 ? tone(hair, 1.6) : hair), { seg: 14, sub: 5 }).ring(0, 0.032, -0.122, 0.02, 0.006, o.tie || '#ff6b9d', { axis: 'z', seg: 12, tube: 5 });
  if (style === 'open') c.sheet(c.seg(14, 4), c.seg(26, 7), (u, v) => { const b = 1.32 + v * (6.28319 - 2.64), p = skull(Math.min(1.75, 1.1 + u * 1.3), b, o, 1.1), k = Math.max(0, u - 0.42); return [p[0] * (1 + k * 0.35), p[1] - k * 0.36, p[2] - k * 0.02 + 0.006 * Math.sin(v * 60) * u]; }, (u, v) => (Math.sin(v * 60) > 0.4 ? tone(hair, 1.6) : hair), { out: [0, 0, -1] });
}

// --- hands, arms, legs ---------------------------------------------------------------------------------------------------
/** palm: which way the palm looks. grip: fingers closed. */
export function hand(c, W, E, skin, { palm = null, grip = false, spread = 0, size = 1 } = {}, side = 1) {
  const d = unit(add(W, E, -1)), n = palm || [-side, 0, 0], k = n[0] * d[0] + n[1] * d[1] + n[2] * d[2], a = unit(add(n, d, -k)), s = cross(d, a), z = 1.12 * size;
  c.as('skin');
  if (!c.mid) return c.ball(...add(W, d, 0.045 * z), 0.034 * z, 0.05 * z, 0.034 * z, skin, { seg: 8 });
  const at = (along, across, out) => add(add(add(W, d, along * z), s, across * z), a, out * z);
  c.tube([[...W, 0.024 * z, 0.019 * z], [...at(0.035, 0, 0), 0.034 * z, 0.017 * z], [...at(0.078, 0, 0.003), 0.036 * z, 0.015 * z]], skin, { seg: 14, sub: 3, ref: a });
  const T = -side; // the thumb: in front when the arm hangs down
  if (c.hi) {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0175, l = [0.052, 0.062, 0.066, 0.056][T > 0 ? i : 3 - i], f = x * (1 + spread * 5), b = [...at(0.078, x, 0.002), 0.0092 * z];
      c.tube(grip ? [b, [...at(0.104, x, 0.012), 0.0092 * z], [...at(0.098, x, 0.037), 0.0085 * z], [...at(0.07, x, 0.04), 0.0076 * z]] : [b, [...at(0.078 + l * 0.55, (x + f) / 2, 0.006), 0.0088 * z], [...at(0.078 + l, f, 0.016), 0.0072 * z]], skin, { seg: 8, sub: 3 });
    }
  } else c.tube(grip ? [[...at(0.07, 0, 0.004), 0.034 * z, 0.014 * z], [...at(0.1, 0, 0.02), 0.032 * z, 0.014 * z], [...at(0.075, 0, 0.038), 0.03 * z, 0.012 * z]] : [[...at(0.076, 0, 0.003), 0.035 * z, 0.013 * z], [...at(0.135, 0, 0.012), 0.028 * z, 0.009 * z]], skin, { seg: 8, sub: 2, ref: a });
  c.tube([[...at(0.022, T * 0.026, 0.004), 0.0125 * z], [...at(0.05, T * 0.045, 0.012), 0.011 * z], [...at(grip ? 0.075 : 0.082, T * (grip ? 0.03 : 0.052), grip ? 0.035 : 0.014), 0.0085 * z]], skin, { seg: 8, sub: 3 });
  return c;
}

/** Where the arms are: [elbow, wrist] for the left side; x is mirrored for the right. */
const POSE = {
  down: [[0.245, 1.105, -0.03], [0.255, 0.87, 0.055]], loose: [[0.262, 1.115, -0.045], [0.285, 0.885, 0.03]],
  wave: [[0.345, 1.45, 0.02], [0.4, 1.71, 0.05]], up: [[0.33, 1.52, 0.02], [0.3, 1.8, 0.05]], hip: [[0.355, 1.17, -0.09], [0.205, 1.0, 0.055]],
  hold: [[0.255, 1.13, 0.0], [0.17, 1.13, 0.24]], carry: [[0.245, 1.1, -0.01], [0.15, 1.03, 0.22]], call: [[0.29, 1.17, 0.09], [0.128, 1.45, 0.075]], strap: [[0.27, 1.15, -0.02], [0.14, 1.26, 0.13]],
};
/**
 * The pose for an arm that holds a bar: P is the middle of the grip, t the way the bar runs, palm roughly where the palm faces.
 * elbow: which way the elbow points when the arm is bent, and how far out there is room for it.
 */
export function holding(s, o, P, t, palm, elbow = [0.55, -0.83, -0.1]) {
  const S = [s * (o.shoulder || 0.17) * (o.build || 1) * 0.9, 1.362, -0.004], z = 1.12 * (o.kid ? 0.95 : o.fem ? 0.9 : 1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let W = P, d, E;
  t = unit(t);
  for (let k = 0; k < 4; k++) {
    const way = unit(add(W, S, -1)), L = Math.hypot(...add(W, S, -1)), up = 0.285, low = 0.265, a = Math.min(1, (up * up + L * L - low * low) / (2 * up * L));
    for (let x = elbow[0]; x > -0.5; x -= 0.1) {
      const p = [s * x, elbow[1], elbow[2]], out = unit(add(p, way, -dot(p, way)));
      E = add(add(S, way, L > up + low ? L * 0.52 : up * a), out, L > up + low ? 0 : up * Math.sqrt(Math.max(0, 1 - a * a)));
      if (s * E[0] < (elbow[3] || 1)) break;
    }
    const f = unit(add(W, E, -1));
    d = unit(add(f, t, -dot(f, t))); // across the bar, as the forearm comes
    let n = cross(d, t); if (dot(n, palm) < 0) n = n.map((v) => -v);
    W = add(add(P, d, -0.088 * z), n, -0.019 * z);
  }
  return [[s * E[0], E[1], E[2]], [s * W[0], W[1], W[2]], d];
}
/** One arm. s: 1 left, -1 right. sleeve: how far down the cloth goes, 0 to 2 (1 = elbow, 2 = wrist). */
export function arm(c, s, o, pose, { palm, grip, spread, amp = -0.42, sleeve = o.sleeve ?? 0.72, color = o.top, r = 1, bangles = null, cuff = null, wide = 0 } = {}) {
  const [E0, W0, aim] = typeof pose === 'string' ? POSE[pose] : pose, S = [s * (o.shoulder || 0.17) * (o.build || 1) * 0.9, 1.362, -0.004], E = [s * E0[0], E0[1], E0[2]], W = [s * W0[0], W0[1], W0[2]], k = (o.fem ? 0.84 : o.kid ? 0.86 : 1) * r;
  const draw = () => {
    const P = (t) => (t <= 1 ? mix(S, E, t) : mix(E, W, t - 1)), R = (t) => (t <= 1 ? lerp(0.049, 0.039, t) : lerp(0.039, 0.0255, t - 1)) * k;
    c.as('skin').tube([[...P(0.2), R(0.2) * 0.96], [...P(0.5), R(0.5)], [...E, R(1)], [...P(1.4), R(1.4) * 1.05], [...W, R(2)]], o.skin, { seg: 14, sub: 3 });
    if (sleeve > 0) {
      const p = [], n = sleeve > 1 ? 5 : 3, bend = Math.round(n / sleeve); // a long sleeve goes round the elbow, not past it
      for (let i = 0; i <= n; i++) { const t = i === bend && i < n ? 1 : (i / n) * sleeve; p.push([...P(t), R(t) + 0.0125 + wide * (t / sleeve)]); }
      c.as('cloth').tube(p, cuff ? (u) => (u > 0.93 ? cuff : typeof color === 'function' ? color(1.2, 1) : color) : typeof color === 'function' ? color(1.2, 1) : color, { seg: 18, sub: 3, cap: 0.35 });
      // The seam where the sleeve meets the shoulder.
      const col = typeof color === 'function' ? color(1.35, 1.4) : color; { const R0 = R(0) + 0.0128 + wide * 0.2; c.ball(...S, R0, R0, R0, col, { seg: 20 }); }
    }
    if (bangles && c.mid) { const d = unit(add(E, W, -1)); for (let i = 0; i < (c.hi ? 5 : 2); i++) { const q = add(W, d, 0.012 + i * 0.011); c.as('gold').tube([[...add(q, d, -0.0035), 0.031 * k], [...add(q, d, 0.0035), 0.031 * k]], bangles[i % bangles.length], { seg: 14, sub: 1, cap: 0.2 }); } }
    hand(c, W, aim ? add(W, aim, -1) : E, o.skin, { palm, grip, spread, size: o.kid ? 0.95 : o.fem ? 0.9 : 1 }, s);
  };
  if (amp) c.swing(s * amp, 1.375, 0, 0, draw); else draw();
  return [S, E, W];
}

/** Both legs. Trousers with colour o.legs down to `len` (1 = ankle, 0.5 = above the knee). */
export function legs(c, o, { len = 1, r = 1, amp = 0.55, flare = 0, L = null, R = null, shoe = o.shoe || '#2a2320', hem = null } = {}) {
  for (const s of [1, -1]) {
    const q = (s > 0 ? L : R) || [[0.087, 0.87, 0], [0.093, 0.475, 0.016], [0.088, 0.09, -0.012]], [H, K, A] = q.map((p) => [q === L || q === R ? p[0] : s * p[0], p[1], p[2]]);
    const draw = () => {
      const straight = !L && !R, P = (t) => (t < 0.5 ? mix(H, K, t * 2) : mix(K, A, t * 2 - 1)), k = (o.fem ? 0.93 : o.kid ? 0.9 : 1);
      if (len < 0.98) c.as('skin').tube([[...P(0.3), 0.068 * k], [...K, 0.05 * k], [...P(0.68), 0.053 * k], [...A, 0.033 * k]], o.skin, { seg: 14, sub: 4 });
      const p = [], n = 6;
      for (let i = 0; i <= n; i++) { const t = (i / n) * len; p.push([...P(t), (t < 0.5 ? lerp(0.078, 0.062, t * 2) : lerp(0.064, 0.05 + flare, t * 2 - 1)) * r * k + (i === n ? 0.003 : 0)]); if (straight && t < 0.42) p[i].push(p[i][3] + 0.03 * (1 - t / 0.42)); else p[i].push(p[i][3]); }
      if (len > 0) c.as('cloth').tube(p, (u) => (hem && u > 0.93 ? hem : o.legs), { seg: 18, sub: 3, cap: 0.3 });
      foot(c, A, s, o, shoe);
    };
    if (amp) c.swing(s * amp, 0.88, 0.475, 0, draw); else draw();
  }
}
/** shoe: a colour, 'chappal' or 'bare'. */
export function foot(c, A, s, o, shoe) {
  const x = A[0], y = A[1] - 0.09, z = A[2] + 0.012, bare = shoe === 'chappal' || shoe === 'bare' || shoe === 'mojdi', k = o.kid ? 0.9 : o.fem ? 0.88 : 1, out = s * 0.012;
  c.as(bare ? 'skin' : 'plastic').tube([[x, y + 0.05, z - 0.07 * k, 0.031 * k, 0.04], [x, y + 0.056, z - 0.015, 0.035 * k, 0.048], [x + out * 0.4, y + 0.046, z + 0.06 * k, 0.042 * k, 0.034], [x + out, y + 0.032, z + 0.135 * k, 0.044 * k, 0.02], [x + out, y + 0.028, z + 0.172 * k, 0.03 * k, 0.014]], bare ? (shoe === 'mojdi' ? '#c0812f' : o.skin) : shoe, { seg: 14, sub: 3 });
  if (shoe !== 'bare') c.as('rubber').tube([[x, y + 0.011, z - 0.085 * k, 0.034 * k, 0.012], [x + out * 0.5, y + 0.011, z + 0.05, 0.042 * k, 0.012], [x + out, y + 0.011, z + 0.17 * k, 0.04 * k, 0.012]], bare ? '#5b3a22' : o.sole || '#f1efe8', { seg: 10, sub: 3, cap: 0.6 });
  if (shoe === 'chappal' && c.hi) for (const e of [-1, 1]) c.as('plastic').tube([[x + out, y + 0.052, z + 0.12 * k, 0.005], [x + out + e * 0.03, y + 0.052, z + 0.085, 0.006], [x + e * 0.038, y + 0.024, z + 0.045, 0.006]], '#3b2415', { seg: 6, sub: 3 });
}

// --- clothes ----------------------------------------------------------------------------------------------------------------
/** The chest and shoulders, as rows for drape(). b: belly, wide: build. */
const chest = (o) => { const w = (o.build || 1) * (o.fem ? 0.9 : o.kid ? 0.93 : 1), b = o.belly || 0; return [[1.02, 0.146 * w + b * 0.35, 0.106 + b * 0.55, b * 0.5], [1.12, 0.153 * w + b * 0.3, 0.112 + b * 0.5, b * 0.5], [1.25, 0.171 * w + b * 0.1, (o.fem ? 0.124 : 0.12) + b * 0.12, 0.004], [1.34, 0.18 * w, 0.108, -0.002], [1.395, 0.162 * w, 0.086, -0.006], [1.428, 0.112 * w, 0.068, -0.006], [1.455, 0.056, 0.054, -0.004]]; };
/** Shirt or T-shirt, hem at `hem`. */
export function shirt(c, o, { hem = 0.86, buttons = true, collar = true, tuck = false, pocket = false, folds = 0.012 } = {}) {
  const w = o.build || 1, b = o.belly || 0, col = o.top;
  c.as('cloth');
  drape(c, [[tuck ? 0.9 : hem, (tuck ? 0.157 : 0.18) * w + b * 0.3, (tuck ? 0.113 : 0.134) + b * 0.42, b * 0.36], [0.95, (tuck ? 0.156 : 0.166) * w + b * 0.35, 0.112 + b * 0.5, b * 0.45], ...chest(o)], col, { folds, up: 18, pow: 2.35 });
  if (c.mid && collar) for (const s of [-1, 1]) c.tube([[s * 0.012, 1.4, 0.082, 0.0085, 0.013], [s * 0.05, 1.44, 0.055, 0.011, 0.017], [s * 0.062, 1.462, -0.005, 0.011, 0.018], [s * 0.03, 1.468, -0.058, 0.01, 0.016], [0, 1.47, -0.062, 0.01, 0.016]], tone(typeof col === 'function' ? col(1.44, 0.3) : col, 1.08), { seg: 8, sub: 3 });
  const front = (y) => { const [, rz, z] = rowsAt([[hem, 0, 0.134 + b * 0.42, b * 0.36], [0.95, 0, 0.112 + b * 0.5, b * 0.45], ...chest(o)], y); return rz + z; };
  if (c.hi && buttons) for (let i = 0; i < 6; i++) { const y = 1.36 - i * 0.078; if (y > hem + 0.02) c.as('plastic').ball(0, y, front(y) + 0.002, 0.0062, 0.0062, 0.004, o.button || '#fffaf0', { seg: 7 }); }
  if (c.hi && pocket) c.as('cloth').box(0.082, 1.19, front(1.22) - 0.016, 0.07, 0.075, 0.012, tone(typeof col === 'function' ? col(1.2, 0.5) : col, 0.93), { r: 0.006 });
  return front;
}
export function belt(c, o, y = 0.905, color = '#2a1c14') { const w = o.build || 1, b = o.belly || 0; c.as('plastic'); drape(c, [[y - 0.022, 0.168 * w + b * 0.33, 0.124 + b * 0.46, b * 0.38], [y + 0.022, 0.167 * w + b * 0.34, 0.123 + b * 0.5, b * 0.42]], color, { up: 2 }); if (c.hi) c.as('metal').box(0, y - 0.018, 0.122 + b * 0.92, 0.05, 0.036, 0.01, '#d9dde0', { r: 0.004 }); }
export function hips(c, o) { const b = o.belly || 0; c.as('cloth'); drape(c, [[0.82, 0.15, 0.1, 0], [0.87, 0.158, 0.11 + b * 0.25, b * 0.2], [0.96, 0.143 + b * 0.3, 0.1 + b * 0.45, b * 0.4]], o.legs, { up: 5 }); }
/** Knee-length kurta. */
export function kurta(c, o, { hem = 0.54, trim = null, neck = null, folds = 0.05 } = {}) {
  const w = o.build || 1, b = o.belly || 0, col = o.top, base = typeof col === 'function' ? col : () => col;
  c.as('cloth').swing((p) => Math.max(0, (0.9 - p[1]) / 0.4) * p[0] * 1.5, 0.95, 0, 0, () => drape(c, [[hem, 0.198 * w + b * 0.3, 0.148 + b * 0.35, b * 0.2], [0.72, 0.186 * w + b * 0.3, 0.138 + b * 0.38, b * 0.25], [0.88, 0.166 * w + b * 0.33, 0.124 + b * 0.45, b * 0.36], ...chest(o)], trim ? (y, a) => (y < hem + 0.045 ? trim : base(y, a)) : col, { folds, n: 7, up: 26, pow: 2.3 }));
  if (!c.mid) return;
  const z = (y) => rowsAt([[0.88, 0, 0.124 + b * 0.45, b * 0.36], ...chest(o)], y);
  const pl = []; for (let i = 0; i <= 5; i++) { const y = 1.44 - i * 0.055, q = z(y); pl.push([0, y, q[1] + q[2] - 0.004, 0.013, 0.007]); }
  c.tube(pl, neck || tone(base(1.2, 0), 0.9), { seg: 8, sub: 2 });
  if (c.hi) for (let i = 1; i < 5; i++) { const y = 1.44 - i * 0.055, q = z(y); c.as('gold').ball(0, y, q[1] + q[2] + 0.005, 0.0055, 0.0055, 0.004, '#ffe6a3', { seg: 6 }); }
  c.as('cloth').ring(0, 1.452, -0.004, 0.056, 0.0125, neck || tone(base(1.4, 0), 1.05), { seg: 22, tube: 7, flat: 1.5 });
}
/** A dhoti: full cloth round each leg, pleats in front. */
export function dhoti(c, o, color = '#f6f1e3', edge = '#c92a2a') {
  for (const s of [1, -1]) c.swing(s * 0.5, 0.88, 0.47, 0, () => {
    c.as('cloth').tube([[s * 0.072, 0.9, 0, 0.098], [s * 0.095, 0.7, 0.006, 0.106], [s * 0.1, 0.46, 0.016, 0.092], [s * 0.094, 0.24, 0, 0.07]], (u, v) => (u > 0.92 ? edge : Math.sin(v * 44) > 0.72 ? tone(color, 0.9) : color), { seg: 26, sub: 4, cap: 0.2 });
    c.as('skin').tube([[s * 0.09, 0.4, 0.01, 0.05], [s * 0.088, 0.09, -0.012, 0.032]], o.skin, { seg: 12, sub: 2 });
    foot(c, [s * 0.088, 0.09, -0.012], s, o, o.shoe || 'chappal');
  });
  c.swing(0.12, 0.9, 0, 0, () => c.cloth([[0.01, 0.9, 0.115], [0.015, 0.7, 0.14], [0.015, 0.47, 0.135], [0.02, 0.3, 0.115]], [[0.035, 0, 0], [0.055, 0, 0], [0.065, 0, 0], [0.07, 0, 0]], color, { fold: 0.012, folds: 5, nv: 26, edge }));
}
/** A sari: skirt with pleats, blouse, and the loose end over the left shoulder. col: main, border, blouse. nauvari: nine-yard, tucked between the legs. */
export function sari(c, o, [main, gold, blouse], { dots = true, nauvari = false } = {}) {
  const b = o.belly || 0, band = (y) => (y < 0.115 ? gold : (y > 0.135 && y < 0.155) || y > 1.012 ? gold : main), print = (y, a) => { const k = band(y); return k === main && dots && c.hi && Math.sin(a * 13 + Math.round(y * 16) * 1.57) * Math.sin(y * 50) > 0.8 ? tone(gold, 0.95) : k; };
  c.as('cloth').swing((p) => p[0] * 1.9 * Math.min(1, (0.98 - p[1]) / 0.5), 0.96, 0, 0, () => {
    if (!nauvari) drape(c, [[0.022, 0.222, 0.198, 0.008], [0.14, 0.212, 0.187, 0.006], [0.5, 0.196 + b * 0.2, 0.166 + b * 0.2, 0], [0.8, 0.185 + b * 0.3, 0.145 + b * 0.4, b * 0.1], [0.9, 0.174 + b * 0.35, 0.134 + b * 0.5, b * 0.3], [1.03, 0.142 + b * 0.35, 0.109 + b * 0.5, b * 0.42]], print, { seg: 84, up: 34, folds: 0.028, n: 11, front: 0.055, pow: 2 });
  });
  if (nauvari) {
    for (const s of [1, -1]) c.swing(s * 0.42, 0.88, 0.47, 0, () => { c.as('cloth').tube([[s * 0.062, 0.985, 0, 0.066, 0.088], [s * 0.078, 0.9, 0, 0.096, 0.108], [s * 0.098, 0.7, 0.004, 0.112], [s * 0.104, 0.42, 0.01, 0.094], [s * 0.096, 0.15, -0.004, 0.06]], (u) => (u > 0.88 ? gold : main), { seg: 26, sub: 5, cap: 0.2 }); foot(c, [s * 0.09, 0.09, -0.012], s, o, 'chappal'); });
    drape(c, [[0.94, 0.152, 0.114, 0], [1.03, 0.142, 0.109, 0]], gold, { up: 3 });
    c.cloth([[0, 0.96, 0.12], [0, 0.72, 0.145], [0, 0.45, 0.11]], [[0.05, 0, 0], [0.075, 0, 0], [0.06, 0, 0]], main, { fold: 0.014, folds: 5, nv: 24, edge: gold });
    c.cloth([[0, 0.97, -0.12], [0, 0.72, -0.15], [0, 0.4, -0.08]], [[0.035, 0, 0], [0.05, 0, 0], [0.03, 0, 0]], gold, { fold: 0.008, folds: 3, nv: 10, out: [0, 0, -1] });
  } else for (const s of [1, -1]) c.swing(s * 0.4, 0.88, 0, 0, () => foot(c, [s * 0.075, 0.09, 0.04], s, o, 'chappal'));
  c.as('skin'); drape(c, [[0.93, 0.138 + b * 0.35, 0.103 + b * 0.5, b * 0.4], [1.06, 0.13 + b * 0.3, 0.096 + b * 0.45, b * 0.42], [1.12, 0.128 + b * 0.15, 0.096 + b * 0.25, b * 0.15]], o.skin, { up: 5, seg: 26 });
  c.as('cloth'); drape(c, [[1.085, 0.143 + b * 0.25, 0.113 + b * 0.35, b * 0.25], ...chest(o).slice(2)], blouse, { up: 12, seg: 30 });
  if (c.hi) for (let i = -3; i <= 3; i++) c.as('gold').ball(i * 0.018, 1.386 - (9 - i * i) * 0.0052, 0.098 + (9 - i * i) * 0.0022, 0.0075, 0.0075, 0.006, '#ffc83d', { seg: 6 });
  // Over the front, over the shoulder, and down the back.
  c.as('cloth').cloth([[-0.125, 1.0, 0.075 + b * 0.75], [-0.05, 1.1, 0.135 + b * 0.8], [0.025, 1.23, 0.152 + b * 0.3], [0.092, 1.36, 0.115], [0.112, 1.435, 0.02], [0.112, 1.4, -0.085], [0.108, 1.15, -0.142], [0.112, 0.8, -0.175 - b * 0.2], [0.118, 0.5, -0.19]], [[0.045, 0.1, 0.05], [0.1, 0.1, 0.0], [0.1, 0.078, -0.012], [0.082, 0.035, -0.018], [0.062, -0.012, 0], [0.07, 0, 0], [0.095, 0, 0], [0.115, 0, 0], [0.125, 0, 0]], main, { nu: 48, nv: 22, fold: 0.006, folds: 5, edge: gold });
}
