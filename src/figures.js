// Everybody in the game: passengers, the crowd, and the people in the processions. Bodies and clothes come from body.js.
import * as THREE from 'three';
import { Clay, LEVELS, NEAR, folkMat, showMat } from './clay.js';
import { SKIN, tone, drape, head, hand, arm, legs, foot, shirt, belt, hips, kurta, dhoti, sari } from './body.js';
import { horse } from './beasts.js';
import { Shape, AHEAD, castAs } from './shapes.js';

const pick = (l, i) => l[((i % l.length) + l.length) % l.length];

// --- things on heads ---------------------------------------------------------------------------------------------------
/** A Gandhi topi: a folded boat of white cloth. */
const topi = (c) => c.in(0, 0.058, -0.012, 0, () => c.as('cloth').sheet(c.seg(9, 3), c.seg(30, 8), (u, v) => {
  const a = v * 6.28319, k = 1 - 0.5 * u ** 2.2, rise = u * 0.082 + 0.016 * Math.cos(a) * u;
  return [Math.sin(a) * 0.094 * k * (1 - 0.25 * u), rise, Math.cos(a) * 0.123 * (1 - 0.1 * u)];
}, (u) => (u < 0.4 && u > 0.3 ? '#d9d6cc' : '#fbfaf5'), { loop: true }).sheet(2, c.seg(30, 8), (u, v) => { const a = v * 6.28319, k = 1 - u; return [Math.sin(a) * 0.037 * k, 0.082 + 0.016 * Math.cos(a) - 0.012 * u, Math.cos(a) * 0.111 * k]; }, '#efece2', { loop: true, out: [0, 1, 0] }), { pitch: -0.06 });
/** A pheta: a turban wound from a long cloth, with a fan on top and the tail down the back. */
const pheta = (col, gold = '#ffd43b', jewel = false) => (c) => {
  c.as('cloth');
  const n = c.hi ? 6 : c.mid ? 4 : 2;
  c.ball(0, 0.078, -0.012, 0.094, 0.062, 0.112, col, { seg: 20 });
  for (let i = 0; i < n; i++) { const t = i / (n - 1 || 1); c.in(0, 0.052 + t * 0.058, -0.012, 0, () => c.ring(0, 0, 0, 0.102 - Math.abs(t - 0.42) * 0.022, n > 3 ? 0.019 : 0.03, i % 3 === 1 ? tone(col, 1.18) : i % 3 ? tone(col, 0.86) : col, { seg: 30, tube: 8, sx: 0.86 }), { pitch: 0.13 * (i % 2 ? 1 : -1) - 0.05, roll: 0.16 * (i % 2 ? 1 : -1) }); }
  // The fan.
  c.sheet(c.seg(8, 3), c.seg(20, 6), (u, v) => { const a = (v - 0.5) * 1.75, r = 0.025 + u * 0.125; return [0.035 + Math.sin(a) * r, 0.118 + Math.cos(a) * r, -0.022 + (Math.round(v * 20) % 2 ? 0.011 : -0.007) * (0.3 + u)]; }, (u) => (u > 0.84 ? gold : col), { out: [0, 0, 1] });
  c.cloth([[-0.02, 0.055, -0.118], [-0.03, -0.1, -0.142], [-0.035, -0.32, -0.178]], [[0.028, 0, 0], [0.036, 0, 0], [0.044, 0, 0]], col, { nu: 12, nv: 10, fold: 0.006, edge: gold, out: [0, 0, -1] });
  if (jewel) c.as('gold').ball(0, 0.088, 0.106, 0.018, 0.026, 0.011, '#e03131', { seg: 12 }).ring(0, 0.088, 0.105, 0.024, 0.0045, '#ffd43b', { axis: 'z', seg: 16, tube: 6 }).tube([[0, 0.112, 0.1, 0.005], [0.006, 0.17, 0.085, 0.011], [0.018, 0.21, 0.06, 0.003]], '#ffffff', { seg: 8, sub: 3 });
};
const sunhat = (col, band) => (h) => h.in(0, 0.022, 0, 0, (c) => c.as('cloth').turn(0, -0.012, [[0.0, 0.142], [0.05, 0.14], [0.083, 0.115], [0.094, 0.062]].reverse(), (u) => (u < 0.42 ? band : col), { seg: 26 }).turn(0, -0.012, [[0.178, 0.028], [0.15, 0.05], [0.092, 0.062]], col, { seg: 30, wave: (a) => 1 + 0.03 * Math.sin(a * 3) }), { pitch: -0.08 });
const cap = (col, brim = col) => (c) => { c.as('cloth').ball(0, 0.036, -0.01, 0.097, 0.106, 0.116, col, { seg: 26, to: 0.5 }); c.sheet(4, c.seg(12, 5), (u, v) => { const a = (v - 0.5) * 2; return [Math.sin(a) * (0.092 + u * 0.012), 0.044 - u * 0.012 - 0.012 * a * a * u, Math.cos(a) * (0.1 + u * 0.075)]; }, brim, { out: [0, 1, 0] }); };

// --- things in hands -----------------------------------------------------------------------------------------------------
const bag = (c, x, y, z, w, h, d, col, { turn = 0, strap = 0.16, kind = 'cloth' } = {}) => c.in(x, y, z, turn, () => { c.as(kind).box(0, -h, 0, w, h, d, col, { r: 0.028 }); if (c.mid) { for (const s of [-1, 1]) c.tube([[-w * 0.28, -0.01, s * d * 0.38, 0.0065], [-w * 0.2, strap * 0.75, s * 0.01, 0.0065], [w * 0.2, strap * 0.75, s * 0.01, 0.0065], [w * 0.28, -0.01, s * d * 0.38, 0.0065]], tone(col, 0.7), { seg: 6, sub: 4 }); c.box(0, -h * 0.72, 0, w * 1.01, 0.02, d * 1.01, tone(col, 1.35), { r: 0.006 }); } });
/** A cloth shoulder bag with its strap across the chest. */
const jhola = (c, o, col, s = -1) => { c.as('cloth').tube([[-s * 0.1, 1.415, 0.055, 0.014, 0.006], [0, 1.27, 0.125 + (o.belly || 0) * 0.4, 0.016, 0.006], [s * 0.15, 1.04, 0.115 + (o.belly || 0), 0.016, 0.006], [s * 0.215, 0.88, 0.03, 0.014, 0.006]], tone(col, 0.8), { seg: 8, sub: 5 }); c.tube([[-s * 0.1, 1.42, -0.05, 0.014, 0.006], [0.02 * s, 1.22, -0.125, 0.016, 0.006], [s * 0.21, 0.88, -0.03, 0.014, 0.006]], tone(col, 0.8), { seg: 8, sub: 5 }); c.box(s * 0.225, 0.6, 0, 0.07, 0.29, 0.25, col, { r: 0.03 }); if (c.mid) c.box(s * 0.225, 0.64, 0, 0.075, 0.035, 0.252, tone(col, 1.5), { r: 0.008 }); };
const backpack = (c, col, { big = 0, trim = '#17191f' } = {}) => {
  const z = -0.2 - big * 0.04;
  c.as('cloth').box(0, 0.94, z, 0.3 + big * 0.05, 0.44 + big * 0.14, 0.17 + big * 0.07, col, { r: 0.07 }).box(0, 0.96, z - 0.105 - big * 0.035, 0.22, 0.2, 0.07, tone(col, 0.82), { r: 0.03 });
  for (const s of [-1, 1]) c.tube([[s * 0.095, 1.38, -0.12, 0.024, 0.009], [s * 0.112, 1.435, -0.01, 0.026, 0.01], [s * 0.115, 1.33, 0.105, 0.026, 0.01], [s * 0.135, 1.12, 0.1, 0.02, 0.008], [s * 0.15, 1.0, -0.06, 0.012, 0.007]], trim, { seg: 10, sub: 4 });
  if (c.hi) c.as('metal').tube([[-0.13, 1.34 + big * 0.1, z - 0.06, 0.004], [0, 1.37 + big * 0.1, z - 0.08, 0.004], [0.13, 1.34 + big * 0.1, z - 0.06, 0.004]], '#ced4da', { seg: 5, sub: 4 }).as('plastic').box(0, 1.11, z - 0.145 - big * 0.035, 0.16, 0.012, 0.01, trim, { r: 0.003 });
};
const phone = (c, x, y, z, turn = 0) => c.as('dark').in(x, y, z, turn, () => c.box(0, -0.075, 0, 0.014, 0.155, 0.074, '#17191f', { r: 0.006 }).box(-0.007, -0.045, 0, 0.002, 0.11, 0.06, '#3b5bdb', { r: 0.001 }), { pitch: 0.25 });
const flowers = (c, pts, n, r, cols) => { const m = c.hi ? n : c.mid ? Math.ceil(n * 0.6) : Math.ceil(n * 0.35), k = c.hi ? 1 : c.mid ? 1.35 : 2; for (let i = 0; i < m; i++) { const t = (i / (m - 1 || 1)) * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(t)), f = t - a, p = pts[a].map((v, j) => v + (pts[a + 1][j] - v) * f); c.ball(p[0], p[1], p[2], r * k, r * k, r * k, cols[i % cols.length], { seg: 7 }); } };
/** A garland hanging round the neck. */
const haar = (c, o, { len = 0.92, r = 0.021, cols = ['#ff922b', '#ffc83d', '#ff922b', '#fffdf4'], n = 46 } = {}) => { const b = o.belly || 0, p = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * Math.PI, dip = Math.sin(a); p.push([Math.cos(a) * 0.115 * (1 - 0.12 * dip), 1.41 - dip * (1.41 - len), 0.03 + dip ** 0.6 * (0.115 + b * 0.8)]); } c.as('cloth'); flowers(c, p, n, r, cols); c.ball(0, len - 0.035, 0.145 + b * 0.8, r * 1.7, r * 2, r * 1.6, '#c2255c', { seg: 10 }); };
const sash = (c, col, gold, s = 1) => c.as('cloth').cloth([[s * 0.13, 1.41, -0.04], [s * 0.1, 1.39, 0.07], [0, 1.2, 0.137], [-s * 0.13, 0.97, 0.115], [-s * 0.17, 0.74, 0.08]], [[0.04, 0, 0], [0.05, 0.015, 0], [0.045, 0.045, 0], [0.035, 0.05, 0.02], [0.05, 0, 0.02]], col, { nu: 26, nv: 10, fold: 0.005, edge: gold });

/** A big barrel drum hung in front. It lies across, skins left and right. */
function dhol(c, y = 0.96, z = 0.37) {
  const R = 0.245, L = 0.3, prof = (t) => R * (1 + 0.16 * (1 - (t * 2 - 1) ** 2));
  c.as('old').sheet(c.seg(12, 4), c.seg(40, 10), (u, v) => { const a = v * 6.28319, r = prof(u); return [(u * 2 - 1) * L, y + Math.sin(a) * r, z + Math.cos(a) * r]; }, (u, v) => (u > 0.42 && u < 0.58 ? '#ff7a1a' : Math.floor(v * 20) % 2 ? '#8a4b1f' : '#a35c28'), { loop: true });
  for (const s of [-1, 1]) {
    c.as('skin').sheet(c.seg(5, 2), c.seg(40, 10), (u, v) => { const a = v * 6.28319, r = R * 1.03 * u; return [s * (L + 0.012 * (1 - u * u)), y + Math.sin(a) * r, z + Math.cos(a) * r]; }, (u) => (u < 0.34 && s > 0 ? '#2a211c' : '#f3e8cf'), { loop: true, out: [s, 0, 0] });
    c.as('cloth').ring(s * L * 0.97, y, z, R * 1.05, 0.02, '#c92a2a', { axis: 'x', seg: 40, tube: 8 });
  }
  if (!c.mid) return;
  // Rope, zig-zag from rim to rim.
  const n = c.hi ? 22 : 12, p = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28319, s = i % 2 ? 1 : -1; p.push([s * L * 0.94, y + Math.sin(a) * R * 1.09, z + Math.cos(a) * R * 1.09]); if (i < n) { const b = a + 3.14159 / n; p.push([0, y + Math.sin(b) * R * 1.19, z + Math.cos(b) * R * 1.19]); } }
  c.tube(p.map((q) => [...q, 0.0075]), '#fff4e0', { seg: 5, sub: 2 });
  for (const s of [-1, 1]) c.tube([[s * 0.13, 1.41, -0.03, 0.022, 0.008], [s * 0.14, 1.36, 0.085, 0.022, 0.008], [s * 0.2, 1.17, 0.27, 0.02, 0.008]], '#c92a2a', { seg: 8, sub: 4 });
}
const stick = (c, p, q, r = 0.012, col = '#d9a86a') => c.as('old').tube([[...p, r], [...q, r * 0.85]], col, { seg: 8, sub: 1 });

// --- characters -------------------------------------------------------------------------------------------------------------
const base = (i, more) => ({ skin: pick(SKIN, i), i, ...more });
/** Plain arms: one may wave. */
function both(c, o, wave, opt = {}, [l, r] = ['down', 'down']) {
  arm(c, 1, o, l, opt);
  arm(c, -1, o, wave ? 'wave' : r, wave ? { ...opt, palm: [0, 0.1, 1], spread: 0.09, amp: 0 } : opt);
}
const SARIS = [['#c2255c', '#ffd43b', '#1b7f5f'], ['#e8590c', '#ffe066', '#8a1550'], ['#6741d9', '#ffc9de', '#ffc83d'], ['#0b7285', '#ff922b', '#c2255c'], ['#2b8a3e', '#ffd43b', '#c92a2a'], ['#f3e4c4', '#c92a2a', '#c92a2a']];
const SHIRTS = [(c = '#3a56c5') => (y, a) => (Math.sin(a * 16) > 0.82 || Math.sin(y * 105) > 0.82 ? '#cfd8ff' : c), () => '#d8372a', () => (y, a) => (Math.sin(a * 24) > 0.55 ? '#e6efd8' : '#5c940d'), () => '#eef1f4', () => (y) => (y > 1.12 && y < 1.2 ? '#ffd43b' : '#1c7c8c'), () => '#7a3b8f'];

const LOOKS = {
  sari(c, i, wave) {
    const o = base(i, { fem: true, shoulder: 0.152, sleeve: 0.62, bindi: '#c92a2a', jhumka: true, hair: pick(['bun', 'braid', 'braid', 'bun'], i), gajra: i % 2 === 0, face: pick(['smile', 'calm', 'grin', 'smile'], i), belly: pick([0.015, 0, 0.05, 0.02], i), top: pick(SARIS, i)[2], shoe: 'chappal' });
    sari(c, o, pick(SARIS, i), { dots: i % 3 !== 1 }); head(c, o);
    const opt = { bangles: [['#2f9e44', '#ffd43b'], ['#e03131', '#ffd43b'], ['#ffd43b'], ['#1971c2', '#ffd43b']][i % 4] };
    if (i % 4 === 1) { arm(c, 1, o, 'down', opt); arm(c, -1, o, wave ? 'wave' : 'down', { ...opt, grip: !wave, ...(wave ? { palm: [0, 0, 1], amp: 0 } : {}) }); if (!wave) c.swing(0.42, 1.375, 0, 0, () => bag(c, -0.258, 0.66, 0.07, 0.3, 0.32, 0.13, '#0b7a53', { turn: 1.5 })); }
    else if (i % 4 === 2) { arm(c, 1, o, 'strap', { ...opt, grip: true, amp: 0 }); arm(c, -1, o, wave ? 'wave' : 'down', wave ? { ...opt, palm: [0, 0, 1], amp: 0 } : opt); c.as('plastic').tube([[0.145, 1.41, 0.02, 0.008], [0.21, 1.2, 0.09, 0.008], [0.22, 0.98, 0.06, 0.008]], '#7a3b22', { seg: 6, sub: 4 }).box(0.225, 0.78, 0.03, 0.09, 0.2, 0.26, '#a5481f', { r: 0.03 }).as('gold').box(0.272, 0.9, 0.03, 0.01, 0.03, 0.05, '#ffd43b', { r: 0.004 }); }
    else both(c, o, wave, opt, ['down', i % 4 === 3 ? 'hip' : 'down']);
  },
  aaji(c, i, wave, load) {
    const o = base(2 + i, { skin: SKIN[0], fem: true, shoulder: 0.152, belly: 0.06, sleeve: 0.95, hairC: '#e6e3dc', browC: '#cfcbc2', hair: 'bun', gajra: true, face: 'grin', glasses: '#4a4f55', bindi: '#c92a2a', nath: true, jhumka: true, top: '#a61e4d', headY: 1.6 });
    sari(c, o, ['#2b8a3e', '#ffd43b', '#a61e4d']); head(c, o);
    const opt = { bangles: ['#2f9e44', '#2f9e44', '#ffd43b'] };
    if (load === 'pot') {
      for (const s of [1, -1]) arm(c, s, o, [[0.255, 1.12, 0.02], [0.155, 1.0, 0.25]], { ...opt, amp: 0, palm: [-s, 0.2, 0.3] });
      c.as('metal').turn(0, 0.33, [[0.02, 0.93], [0.1, 0.935], [0.155, 0.98], [0.165, 1.04], [0.14, 1.1], [0.105, 1.13], [0.105, 1.14], [0.135, 1.16]], '#c9d0d6', { seg: 34 }).as('chrome').ring(0, 1.16, 0.33, 0.13, 0.008, '#eef2f5', { seg: 30 });
      c.as('skin').sheet(3, c.seg(24, 8), (u, v) => [Math.sin(v * 6.283) * 0.12 * u, 1.135 + 0.008 * Math.sin(v * 25) * u, 0.33 + Math.cos(v * 6.283) * 0.12 * u], (u, v) => (Math.sin(v * 44 + u * 9) > 0.75 ? '#5c940d' : '#ffe08a'), { loop: true, out: [0, 1, 0] });
    } else both(c, o, wave, opt, ['down', 'hip']);
  },
  salwar(c, i, wave) {
    const [K, S, D] = pick([['#e64980', '#fff0f6', '#ffd43b'], ['#1098ad', '#e3fafc', '#ff922b'], ['#7048e8', '#1f2937', '#ffc9de'], ['#f59f00', '#2b3a55', '#0b7285']], i);
    const o = base(i + 1, { fem: true, shoulder: 0.15, sleeve: 1.15, top: (y, a) => (Math.sin(a * 12) * Math.sin(y * 62) > 0.86 ? tone(D, 1.1) : K), legs: S, shoe: 'chappal', hair: pick(['open', 'braid', 'pony', 'open'], i), bindi: i % 2 ? '#c92a2a' : null, face: pick(['smile', 'grin'], i), jhumka: true, glasses: i % 4 === 3 ? '#2a1c14' : null });
    legs(c, o, { r: 0.95 }); kurta(c, o, { hem: 0.6, trim: D }); head(c, o);
    c.as('cloth').cloth([[0.13, 0.98, -0.16], [0.13, 1.28, -0.15], [0.105, 1.43, -0.02], [0.06, 1.33, 0.13], [0.0, 1.29, 0.145], [-0.06, 1.33, 0.13], [-0.105, 1.43, -0.02], [-0.13, 1.28, -0.15], [-0.13, 0.92, -0.17]], [[0.05, 0, 0], [0.05, 0, 0], [0.03, 0.02, 0.02], [0.012, 0.04, 0.01], [0, 0.045, 0.01], [-0.012, 0.04, 0.01], [-0.03, 0.02, 0.02], [-0.05, 0, 0], [-0.05, 0, 0]], D, { nu: 40, nv: 10, fold: 0.006 });
    if (i % 2) { arm(c, 1, o, 'call', { grip: true, amp: 0, palm: [-1, 0, 0] }); phone(c, 0.116, 1.565, 0.05); arm(c, -1, o, 'down', { bangles: ['#ffd43b'] }); } else { both(c, o, wave); jhola(c, o, '#c2410c'); }
  },
  kurta(c, i, wave) {
    const col = pick(['#f4efe2', '#ffd35c', '#9fc9ef', '#e98b6b', '#cfe3b4', '#b23a48'], i), o = base(i, { top: col, legs: i % 3 === 2 ? '#3a3f55' : '#f8f4ea', sleeve: 1.92, shoe: 'mojdi', belly: pick([0.03, 0.075, 0, 0.05], i), build: 1.03, hairC: pick(['#1a1412', '#9b978f', '#1a1412', '#e6e3dc'], i), tash: pick([1.1, 1.5, 0, 1.3], i), hair: pick(['short', 'bald', 'short', 'short'], i), glasses: i % 4 === 3 ? '#3a3f45' : null, face: pick(['smile', 'grin', 'calm', 'smile'], i), tilak: i % 3 === 0 ? 'dot' : null, hat: i % 2 ? topi : null });
    legs(c, o, { r: 1.04 }); kurta(c, o); head(c, o);
    if (i % 4 === 2) { c.as('cloth').cloth([[0.13, 1.02, 0.13], [0.115, 1.3, 0.13], [0.1, 1.43, 0], [0.12, 1.25, -0.13], [0.12, 0.95, -0.15]], [[0.05, 0, 0], [0.045, 0, 0], [0.04, 0, 0], [0.045, 0, 0], [0.05, 0, 0]], '#c2255c', { nu: 22, nv: 8, fold: 0.006, edge: '#ffd43b' }); }
    if (i % 4 === 0) jhola(c, o, '#a5481f');
    both(c, o, wave, {}, i % 4 === 3 ? ['loose', 'hip'] : ['down', 'down']);
    if (i % 4 === 1) { c.swing(-0.42, 1.375, 0, 0, () => { c.as('cloth').tube([[0.262, 0.8, 0.03, 0.013], [0.262, 0.8, 0.13, 0.013]], '#5a3a22', { seg: 8, sub: 1 }); c.as('plastic').tube([[0.262, 0.8, 0.08, 0.016], [0.262, 0.42, 0.07, 0.03], [0.262, 0.1, 0.06, 0.008]], '#23272b', { seg: 10, sub: 3 }); }); }
  },
  shirt(c, i, wave) {
    const j = i % 6, o = base(i + 2, { top: pick(SHIRTS, i)(), legs: pick(['#2b3a55', '#8a7a5c', '#22252b', '#4c5a70', '#5b4636', '#2f4a68'], j), shoe: pick(['#2a2320', '#e9ecef', 'chappal', '#5b3a22', '#c92a2a', '#2a2320'], j), sleeve: pick([0.78, 0.72, 1.9, 0.75, 0.7, 1.05], j), belly: pick([0, 0, 0.085, 0.02, 0, 0.05], j), hair: j === 2 ? 'bald' : 'short', brush: j === 1 ? 0.22 : j === 4 ? 0.3 : 0.08, curl: j === 4 ? 0.04 : 0, tash: pick([0, 0, 1.35, 1, 0, 1.2], j), beard: j === 1 || j === 5, glasses: j === 3 ? '#1f2226' : null, face: pick(['smile', 'grin', 'smile', 'calm', 'smile', 'calm'], j), build: pick([1, 0.97, 1.08, 1, 0.94, 1.05], j) });
    legs(c, o); hips(c, o);
    if (j === 4) shirt(c, o, { hem: 0.87, collar: false, buttons: false }); else shirt(c, o, { hem: j === 3 ? 0.9 : 0.84, tuck: j === 3, pocket: j !== 1, folds: 0.016 });
    if (j === 3) belt(c, o);
    head(c, o);
    if (j === 1) { arm(c, 1, o, [[0.262, 1.13, 0.05], [0.115, 1.19, 0.24]], { grip: true, amp: 0, palm: [-0.6, 0, -0.8] }); phone(c, 0.05, 1.26, 0.29, 1.5); arm(c, -1, o, wave ? 'wave' : 'down', wave ? { palm: [0, 0, 1], amp: 0 } : {}); }
    else if (j === 5) { arm(c, 1, o, 'down', { grip: true }); c.swing(-0.42, 1.375, 0, 0, () => { for (const [x, col] of [[0, '#f8f9fa'], [0.04, '#c0eb75']]) c.as('plastic').in(0.262 + x, 0.77, 0.07, 0, () => c.sheet(c.seg(9, 4), c.seg(18, 6), (u, v) => { const a = v * 6.283, r = 0.02 + 0.095 * Math.sin(u ** 0.7 * 3.0); return [Math.sin(a) * r * 0.55, 0.03 - u * 0.33, Math.cos(a) * r * (1 + 0.06 * Math.sin(a * 6))]; }, col, { loop: true })); }); arm(c, -1, o, wave ? 'wave' : 'down', wave ? { palm: [0, 0, 1], amp: 0 } : {}); }
    else both(c, o, wave, {}, j === 2 ? ['hip', 'down'] : ['down', 'down']);
    if (j === 0 && c.hi) c.as('metal').ring(0.253, 0.888, 0.05, 0.03, 0.006, '#ced4da', { seg: 16, tube: 6 });
  },
  student(c, i, wave) {
    // Late again: hurrying, tie of the bag flapping, hair on end.
    const o = base(i, { top: (y) => (y > 1.15 && y < 1.24 ? '#ffffff' : '#4aa3ff'), legs: '#2d3f63', shoe: '#f1f3f5', sole: '#e8590c', sleeve: 0.72, brush: 0.32, face: 'shout', brow: -1.4, glasses: '#17191f', build: 0.93, headY: 1.61 });
    const run = wave ? { L: [[0.087, 0.87, 0], [0.095, 0.53, 0.2], [0.092, 0.165, 0.06]], R: [[-0.087, 0.87, 0], [-0.09, 0.47, -0.06], [-0.088, 0.135, -0.3]] } : {};
    c.in(0, wave ? -0.035 : 0, 0, 0, () => {
      legs(c, o, { ...run, hem: '#8fa8d8' }); hips(c, o); shirt(c, o, { hem: 0.86, collar: false, buttons: false, folds: 0.02 }); head(c, o); backpack(c, '#e8590c', { trim: '#3b2415' });
      arm(c, 1, o, wave ? [[0.25, 1.13, -0.15], [0.225, 1.07, 0.1]] : 'strap', { grip: true, amp: wave ? 0 : -0.1 }); arm(c, -1, o, wave ? 'up' : 'down', wave ? { palm: [0, 0, 1], spread: 0.12, amp: 0 } : {});
    });
    if (c.mid) c.as('cloth').box(-0.2, 0.93, -0.2, 0.05, 0.2, 0.09, '#339af0', { r: 0.02 });
  },
  office(c) {
    const o = base(1, { top: (y, a) => (Math.sin(a * 26) > 0.78 ? '#b9cfe8' : '#f3f6f9'), legs: '#343a46', shoe: '#1d1613', sleeve: 1.93, belly: 0.1, build: 1.07, hair: 'bald', hairC: '#3b332d', tash: 1.5, glasses: '#1f2226', face: 'sing', brow: 1, tilt: 0.1, headY: 1.61 });
    legs(c, o, { r: 1.1 }); hips(c, o); const f = shirt(c, o, { hem: 0.88, tuck: true, pocket: true }); belt(c, o, 0.9); head(c, o);
    c.as('cloth').box(0, 1.395, 0.074, 0.045, 0.045, 0.03, '#a61e1e', { r: 0.012 });
    const p = []; for (let k = 0; k <= 6; k++) { const y = 1.4 - k * 0.075; p.push([0, y, Math.max(f(y), 0.08) + 0.006, 0.017 + k * 0.0042, 0.005]); } p.push([0, 0.92, f(0.93) + 0.012, 0.004, 0.003]);
    c.tube(p, (u) => (Math.sin(u * 55) > 0.4 ? '#ffd43b' : '#c92a2a'), { seg: 10, sub: 4 });
    arm(c, 1, o, 'call', { grip: true, amp: 0, cuff: '#dfe7ee' }); phone(c, 0.118, 1.575, 0.05);
    arm(c, -1, o, 'down', { grip: true, cuff: '#dfe7ee' }); c.swing(0.42, 1.375, 0, 0, () => { c.as('plastic').box(-0.262, 0.44, 0.07, 0.11, 0.29, 0.42, '#5a3320', { r: 0.03 }).tube([[-0.262, 0.73, 0.0, 0.009], [-0.262, 0.775, 0.03, 0.01], [-0.262, 0.775, 0.11, 0.01], [-0.262, 0.73, 0.14, 0.009]], '#3b2115', { seg: 7, sub: 3 }); c.as('gold').box(-0.32, 0.62, -0.02, 0.012, 0.03, 0.045, '#ffd43b', { r: 0.004 }).box(-0.32, 0.62, 0.16, 0.012, 0.03, 0.045, '#ffd43b', { r: 0.004 }); });
    if (c.hi) c.as('gold').ring(-0.262, 0.905, 0.045, 0.031, 0.006, '#ffd43b', { seg: 16, tube: 6 });
  },
  cook(c, i, wave) {
    const o = base(4, { top: '#fbf6ea', legs: '#4b586b', shoe: 'chappal', sleeve: 0.8, belly: 0.11, build: 1.08, tash: 1.7, hairC: '#3a3230', hair: 'short', face: 'grin', hat: topi });
    legs(c, o, { r: 1.08 }); hips(c, o); shirt(c, o, { hem: 0.82 }); head(c, o);
    c.as('cloth').sheet(c.seg(18, 5), c.seg(18, 5), (u, v) => { const y = 0.56 + u * 0.76, a = (v - 0.5) * (u > 0.72 ? 1.25 : 2.1), b = 0.11 * Math.max(0, Math.sin(Math.min(1, Math.max(0, (y - 0.72) / 0.6)) * 3.14)); const f = Math.max(0, Math.min(1, (1.02 - y) / 0.14)) * 0.036; return [Math.sin(a) * (0.2 + b * 0.4 + f), y, Math.cos(a) * (0.158 + b * 0.92 + f * (1 - b * 4)) + b * 0.12 + f * 0.6]; }, (u, v) => (u > 0.95 || v < 0.05 || v > 0.95 || (u > 0.28 && u < 0.32) ? '#ffd43b' : '#d6331f'), { out: [0, 0, 1] });
    if (c.mid) c.tube([[-0.07, 1.3, 0.13, 0.008], [-0.085, 1.42, 0.03, 0.008], [0, 1.45, -0.07, 0.008], [0.085, 1.42, 0.03, 0.008], [0.07, 1.3, 0.13, 0.008]], '#ffd43b', { seg: 6, sub: 4 });
    c.cloth([[-0.13, 1.18, 0.12], [-0.13, 1.42, 0.01], [-0.13, 1.15, -0.13]], [[0.05, 0, 0], [0.05, 0, 0], [0.055, 0, 0]], '#f1efe8', { nu: 16, nv: 6, fold: 0.005, edge: '#e03131' });
    arm(c, 1, o, 'hip', { amp: 0 }); arm(c, -1, o, wave ? [[0.33, 1.33, 0.12], [0.33, 1.55, 0.27]] : 'hold', { grip: true, amp: 0 });
    // The ladle, dripping red.
    const w = wave ? [-0.33, 1.6, 0.3] : [-0.17, 1.13, 0.3]; c.as('metal').tube([[w[0], w[1] - 0.12, w[2] - 0.02, 0.008], [w[0], w[1] + 0.3, w[2] + 0.06, 0.008], [w[0], w[1] + 0.36, w[2] + 0.11, 0.009]], '#d5dbe0', { seg: 8, sub: 3 }); c.ball(w[0], w[1] + 0.35, w[2] + 0.155, 0.062, 0.055, 0.062, '#d5dbe0', { seg: 18, from: 0.5 }); c.as('plastic').ball(w[0], w[1] + 0.35, w[2] + 0.155, 0.057, 0.012, 0.057, '#d9480f', { seg: 16 });
  },
  artist(c, i, wave) {
    const o = base(1, { top: '#d9824a', legs: '#ece5d3', sleeve: 1.1, shoe: 'chappal', hair: 'short', curl: 0.05, puff: 0.15, beard: true, tash: 1, face: 'smile', brow: 0.3 }), clay = '#a8593a';
    legs(c, o); kurta(c, o, { hem: 0.66 }); head(c, o);
    c.as('cloth').sheet(c.seg(12, 4), c.seg(16, 5), (u, v) => { const a = (v - 0.5) * 2.2, y = 0.52 + u * 0.46; return [Math.sin(a) * 0.222, y, Math.cos(a) * 0.178]; }, (u, v) => (Math.sin(u * 17 + v * 5) * Math.sin(v * 23) > 0.62 ? clay : u > 0.94 ? '#5a4632' : '#8a7657'), { out: [0, 0, 1] });
    c.as('clay'); if (c.hi) for (const [x, y, z, r] of [[0.06, 1.18, 0.12, 0.018], [-0.08, 1.05, 0.12, 0.024], [0.1, 0.95, 0.13, 0.014]]) c.ball(x, y, z, r, r, 0.006, clay, { seg: 8 });
    const skin = o.skin; o.skin = '#b0694a'; arm(c, 1, o, 'carry', { amp: 0, palm: [-0.5, 1, 0] }); arm(c, -1, o, wave ? 'wave' : 'carry', wave ? { amp: 0, palm: [0, 0, 1] } : { amp: 0, palm: [0.5, 1, 0] }); o.skin = skin;
    // A small unpainted Ganpati on his palm.
    c.as('clay').in(0.13, 1.075, 0.32, 0, () => c.ball(0, 0.045, 0, 0.055, 0.05, 0.045, clay).ball(0, 0.115, 0, 0.034, 0.034, 0.032, clay).ball(-0.04, 0.118, -0.004, 0.022, 0.028, 0.008, clay, { seg: 10 }).ball(0.04, 0.118, -0.004, 0.022, 0.028, 0.008, clay, { seg: 10 }).tube([[0, 0.11, 0.028, 0.013], [0.004, 0.075, 0.048, 0.01], [0.022, 0.06, 0.05, 0.007]], clay, { seg: 9 }).turn(0, 0, [[0.03, 0.14], [0.026, 0.16], [0.004, 0.19]], clay, { seg: 14 }));
    if (c.mid) c.as('old').tube([[0.075, 1.735, 0.03, 0.005], [0.088, 1.62, -0.08, 0.005]], '#d9a86a', { seg: 6, sub: 1 });
  },
  shop(c, i, wave) {
    const o = base(3, { top: (y, a) => (Math.sin(a * 7 + Math.floor(y * 14) * 2.2) * Math.sin(y * 44) > 0.72 ? '#ffd43b' : '#d8372a'), legs: '#23272f', shoe: '#5b3a22', sleeve: 0.76, belly: 0.05, tash: 0, beard: true, face: 'grin', hat: cap('#ffd43b', '#d8372a'), hair: 'short' });
    legs(c, o); hips(c, o); shirt(c, o, { hem: 0.82 }); head(c, o);
    // A string of red crackers round his neck, rockets under his arm, a sparkler in his hand.
    for (const s of [-1, 1]) { const n = c.hi ? 15 : c.mid ? 8 : 0; for (let k = 0; k < n; k++) { const t = k / n; c.as('plastic').in(s * (0.105 - t * 0.012), 1.4 - t * 0.5, 0.075 + Math.sin(t * 2.6) * 0.09, 0, () => { for (const e of [-1, 1]) c.tube([[0, 0, 0, 0.0085], [e * 0.034, -0.012, 0.004, 0.0085]], k % 4 ? '#e03131' : '#ffd43b', { seg: 7, sub: 1, cap: 0.3 }); }); } if (c.mid) c.tube([[s * 0.105, 1.41, 0.06, 0.004], [s * 0.1, 1.15, 0.16, 0.004], [s * 0.094, 0.9, 0.12, 0.004]], '#2a2320', { seg: 5, sub: 3 }); }
    arm(c, 1, o, 'carry', { amp: 0, grip: true });
    for (let k = 0; k < (c.mid ? 3 : 1); k++) c.in(0.2 + k * 0.05, 1.02, 0.18 - k * 0.04, 0, () => { c.as('old').tube([[0, -0.42, 0, 0.005], [0, 0.1, 0, 0.005]], '#d9b071', { seg: 5, sub: 1 }); c.as('plastic').tube([[0, 0.02, 0, 0.026], [0, 0.22, 0, 0.026]], ['#1971c2', '#9c36b5', '#2f9e44'][k], { seg: 14, sub: 1, cap: 0.1 }).turn(0, 0, [[0.036, 0.22], [0.002, 0.3]], '#ffd43b', { seg: 14 }).ring(0, 0.12, 0, 0.026, 0.005, '#ffd43b', { seg: 14, tube: 5 }); }, { pitch: -0.35, roll: -0.15 });
    arm(c, -1, o, wave ? [[0.35, 1.36, 0.1], [0.4, 1.6, 0.2]] : 'hold', { amp: 0, grip: true });
    const w = wave ? [-0.41, 1.66, 0.23] : [-0.17, 1.15, 0.31]; c.as('metal').tube([[...w, 0.004], [w[0] - 0.02, w[1] + 0.24, w[2] + 0.05, 0.004]], '#868e96', { seg: 5, sub: 1 });
    if (c.mid) { c.as('lamp').ball(w[0] - 0.02, w[1] + 0.25, w[2] + 0.05, 0.02, 0.02, 0.02, '#fff3bf', { seg: 8 }); for (let k = 0; k < (c.hi ? 22 : 9); k++) { const a = k * 2.4, y = 1 - (2 * k + 1) / (c.hi ? 22 : 9), r = Math.sqrt(1 - y * y), l = 0.07 + (k % 3) * 0.03; c.tube([[w[0] - 0.02, w[1] + 0.25, w[2] + 0.05, 0.003], [w[0] - 0.02 + Math.cos(a) * r * l, w[1] + 0.25 + y * l, w[2] + 0.05 + Math.sin(a) * r * l, 0.0015]], k % 2 ? '#ffd43b' : '#ffffff', { seg: 4, sub: 1 }); } }
  },
  kid(c, i, wave) {
    const j = i % 4, girl = j === 1 || j === 3, o = base(i, { kid: true, fem: girl, shoulder: 0.148, build: 0.88, headY: 1.63, face: pick(['grin', 'smile', 'shout', 'grin'], j), hair: girl ? 'braid' : 'short', tie: '#e03131', brush: j === 0 ? 0.2 : 0, sleeve: 0.68, shoe: pick(['#f1f3f5', '#1d1613', 'chappal', '#1d1613'], j), top: pick([(y) => (Math.sin(y * 42) > 0.2 ? '#ff922b' : '#fff4e0'), '#f8f9fa', '#20a37c', '#f8f9fa'], j), legs: pick(['#2f5fa8', '#1f4e8c', '#5b4636', '#7a1f3d'], j), bindi: girl ? '#c92a2a' : null });
    c.in(0, 0, 0, 0, () => {
      if (girl) {
        legs(c, o, { len: 0 }); c.swing((p) => p[0] * 1.5, 0.95, 0, 0, () => { c.as('cloth'); drape(c, [[0.5, 0.215, 0.185, 0], [0.75, 0.175, 0.15, 0], [0.96, 0.135, 0.102, 0]], (y, a) => (Math.sin(a * 22) > 0.3 ? o.legs : tone(o.legs, 1.35)), { seg: 60, up: 12, folds: 0.03, n: 12 }); });
        for (const s of [1, -1]) c.swing(s * 0.5, 0.88, 0.475, 0, () => c.as('cloth').tube([[s * 0.0915, 0.3, 0.007, 0.0535], [s * 0.09, 0.2, -0.002, 0.047], [s * 0.088, 0.1, -0.012, 0.039]], '#ffffff', { seg: 14, sub: 3, cap: 0.15 }));
      } else { legs(c, o, { len: 0.56, r: 1.08, flare: 0.028 }); hips(c, o); }
      shirt(c, o, { hem: 0.88, collar: j !== 0, buttons: j !== 0 }); head(c, o);
      if (girl) { if (c.mid) c.as('cloth').tube([[0, 1.415, 0.09, 0.015, 0.007], [0, 1.36, 0.118, 0.012, 0.007], [0, 1.2, 0.136, 0.019, 0.007], [0, 1.08, 0.132, 0.021, 0.006], [0, 1.05, 0.13, 0.003, 0.003]], o.legs, { seg: 8, sub: 3 }); backpack(c, pick(['#e64980', '#7048e8'], j >> 1)); both(c, o, wave, {}, ['strap', 'down']); }
      else if (j === 0) { // Batting for Pune.
        arm(c, 1, o, 'down'); arm(c, -1, o, wave ? 'wave' : [[0.27, 1.13, -0.03], [0.24, 1.08, 0.18]], wave ? { amp: 0, palm: [0, 0, 1] } : { grip: true, amp: 0 });
        c.in(wave ? 0.262 : -0.245, wave ? 0.78 : 1.07, wave ? 0.07 : 0.25, 0.2, () => c.as('rubber').tube([[0, 0.12, 0, 0.018], [0, -0.13, 0, 0.018]], '#c92a2a', { seg: 9, sub: 1 }).as('old').box(0, -0.68, 0, 0.11, 0.54, 0.042, '#e3bd84', { r: 0.018 }), { pitch: wave ? 0.15 : 2.5, roll: wave ? 0 : -0.3 });
      } else both(c, o, wave || true, {}, ['hip', 'down']);
    }, { s: [0.7, 0.72, 0.68, 0.66][j] });
  },
  farmer(c) {
    const o = base(2, { skin: SKIN[2], top: '#faf7ee', sleeve: 1.3, tash: 2, hairC: '#d9d5cc', browC: '#8f8a80', face: 'smile', shoe: 'chappal', hat: topi, belly: 0.01, tilak: 'dot' });
    dhoti(c, o, '#f3ecd9', '#2b8a3e'); shirt(c, o, { hem: 0.72, folds: 0.03, pocket: true }); head(c, o);
    c.as('cloth').cloth([[0.13, 1.1, 0.13], [0.125, 1.41, 0.02], [0.13, 1.05, -0.14]], [[0.055, 0, 0], [0.045, 0, 0], [0.055, 0, 0]], '#c92a2a', { nu: 16, nv: 8, fold: 0.006, edge: '#ffd43b' });
    for (const s of [1, -1]) arm(c, s, o, [[0.29, 1.1, 0.03], [0.235, 0.96, 0.26]], { amp: 0, palm: [-s * 0.4, 1, 0] });
    // Today's basket: bhaji for the city.
    const B = [0, 0.9, 0.36]; c.as('old').turn(0, B[2], [[0.02, 0.88], [0.15, 0.885], [0.2, 0.95], [0.235, 1.08], [0.24, 1.085], [0.215, 1.08], [0.19, 0.99]], (u, a) => (Math.sin(a * 26 + u * 40) > 0 ? '#c79a5e' : '#99703c'), { seg: 52 }).ring(0, 1.085, B[2], 0.23, 0.016, '#a87c46', { seg: 34, tube: 7 });
    c.as('plastic'); for (let k = 0; k < (c.hi ? 9 : c.mid ? 6 : 3); k++) { const a = k * 2.4, r = 0.13 * Math.sqrt((k + 0.4) / 9); c.ball(Math.cos(a) * r, 1.09 + (k < 3 ? 0.03 : 0), B[2] + Math.sin(a) * r, 0.048, 0.043, 0.048, k % 3 === 0 ? '#e03131' : k % 3 === 1 ? '#7a2fa0' : '#ef6c2f', { seg: 12 }); }
    if (c.mid) for (let k = 0; k < (c.hi ? 16 : 7); k++) { const a = -0.6 + k * 0.33, y = 1.1; c.tube([[Math.cos(a) * 0.12, y, B[2] - 0.05 + Math.sin(a) * 0.08, 0.004], [Math.cos(a) * 0.2, y + 0.13, B[2] - 0.06 + Math.sin(a) * 0.15, 0.004]], '#74b816', { seg: 4, sub: 2 }); c.ball(Math.cos(a) * 0.21, y + 0.14, B[2] - 0.06 + Math.sin(a) * 0.16, 0.034, 0.05, 0.034, k % 2 ? '#2f9e44' : '#37b24d', { seg: 7 }); }
  },
  groom(c, i, wave) {
    const cream = (y, a) => (y < 0.62 || (Math.abs(a) < 0.12 && y < 1.4) ? '#e0a526' : Math.sin(a * 10 + Math.floor(y * 13) * 1.57) * Math.sin(y * 41) > 0.8 ? '#e9c46a' : '#fdf3dc');
    const o = base(1, { top: cream, legs: '#a61e4d', sleeve: 1.93, face: 'grin', tash: 1.2, shoe: 'mojdi', tilak: 'dot', hat: pheta('#d6245f', '#ffd43b', true), build: 1.03 });
    legs(c, o); kurta(c, o, { hem: 0.55, trim: '#c98f1b', neck: '#e0a526', folds: 0.03 }); head(c, o); sash(c, '#b0183f', '#ffd43b'); haar(c, o, { len: 0.87, r: 0.024, cols: ['#c2255c', '#fffdf4', '#ff922b', '#fffdf4'] });
    c.as('gold').ring(0, 1.36, 0.045, 0.075, 0.008, '#ffc83d', { seg: 24, tube: 6 });
    both(c, o, wave, { cuff: '#e0a526' });
    // The mundavalya: strings of pearls from the turban.
    if (c.mid) for (const s of [-1, 1]) for (let k = 0; k < (c.hi ? 11 : 6); k++) c.as('plastic').ball(s * 0.098, 1.7 - k * 0.022 * (c.hi ? 1 : 1.9), 0.06 - k * 0.001, 0.009, 0.009, 0.009, k % 3 ? '#fffdf4' : '#ffd43b', { seg: 7 });
  },
  trek(c, i, wave) {
    const her = i % 2 === 0; // Riya, and Kabir
    const o = her ? base(3, { fem: true, top: (y) => (y > 1.2 ? '#ff6b9d' : '#ffa8c5'), legs: '#2f3b52', shoe: '#8a5a34', sole: '#17191f', sleeve: 1.85, hair: 'pony', face: 'grin', shoulder: 0.152, headY: 1.6 }) : base(5, { top: '#12a07a', legs: '#8a7a58', shoe: '#5b3a22', sole: '#17191f', sleeve: 0.72, beard: true, tash: 1, hair: 'short', curl: 0.03, face: 'smile', build: 1.08, hat: sunhat('#dcc89a', '#5b4a2f'), headY: 1.64 });
    c.in(0, 0, 0, 0, () => {
      legs(c, o, { len: her ? 1 : 0.6, r: her ? 0.93 : 1.12, flare: her ? 0 : 0.03 });
      if (!her && c.mid) for (const s of [1, -1]) c.swing(s * 0.55, 0.88, 0.475, 0, () => c.as('cloth').tube([[s * 0.09, 0.25, 0.002, 0.056], [s * 0.088, 0.1, -0.012, 0.044]], '#e9e4d4', { seg: 14, sub: 3, cap: 0.3 }));
      hips(c, o); shirt(c, o, { hem: her ? 0.9 : 0.84, collar: !her, buttons: !her, pocket: !her }); head(c, o); backpack(c, her ? '#3b5bdb' : '#c2410c', { big: her ? 0.5 : 1.2 });
      c.as('cloth').tube([[-0.19, 1.52 + (her ? 0 : 0.11), -0.24, 0.062], [0.19, 1.52 + (her ? 0 : 0.11), -0.24, 0.062]], her ? '#ffd43b' : '#2f9e44', { seg: 18, sub: 1, cap: 0.15 });
      if (her) { if (c.mid) c.as('dark').tube([[-0.05, 1.7, 0.09, 0.02, 0.012], [0.05, 1.7, 0.09, 0.02, 0.012]], '#23272b', { seg: 10, sub: 2 }); both(c, o, wave, { cuff: '#ff6b9d' }, ['strap', 'strap']); }
      else { arm(c, -1, o, wave ? 'wave' : [[0.29, 1.16, 0.06], [0.27, 1.12, 0.3]], wave ? { amp: 0, palm: [0, 0, 1] } : { grip: true, amp: 0 }); arm(c, 1, o, 'strap', { grip: true, amp: 0 }); if (!wave) stick(c, [-0.28, 1.36, 0.33], [-0.31, 0.01, 0.42], 0.015, '#8a5a34'); if (c.hi) c.as('dark').box(0.0, 1.1, 0.14, 0.12, 0.08, 0.06, '#1f2226', { r: 0.012 }).tube([[0, 1.14, 0.19, 0.026], [0, 1.14, 0.235, 0.024]], '#101214', { seg: 14, sub: 1, cap: 0.1 }); }
    }, { s: her ? 0.95 : 1.04 });
  },
  // --- the pathak and the wedding ---
  dhol(c, i) {
    const o = base(i + 1, { top: '#fbf8ef', legs: '#fbf8ef', sleeve: 1.05, shoe: 'chappal', face: 'shout', brow: 0.6, tash: i % 2 ? 1 : 0, beard: i % 2 === 0, hat: pheta('#ff7a1a', '#ffe066'), tilak: 'dot' });
    legs(c, o, { r: 1.08 }); kurta(c, o, { hem: 0.6 }); head(c, o); dhol(c);
    c.swing(0.55, 1.375, 0, 0, () => { arm(c, -1, o, [[0.41, 1.29, 0.08], [0.47, 1.33, 0.32]], { grip: true, amp: 0 }); stick(c, [-0.52, 1.25, 0.3], [-0.4, 1.47, 0.4], 0.013); c.ball(-0.4, 1.47, 0.4, 0.02, 0.02, 0.02, '#c92a2a', { seg: 8 }); });
    c.swing(-0.5, 1.375, 0, 0, () => { arm(c, 1, o, [[0.4, 1.2, 0.06], [0.45, 1.13, 0.31]], { grip: true, amp: 0 }); stick(c, [0.52, 1.17, 0.27], [0.34, 1.02, 0.45], 0.009); });
  },
  tasha(c, i) {
    const o = base(i + 3, { top: '#fbf8ef', legs: '#fbf8ef', sleeve: 1.05, shoe: 'chappal', face: 'grin', tash: 1, hat: pheta('#ff7a1a', '#ffe066'), tilak: 'dot', build: 0.95 });
    legs(c, o); kurta(c, o, { hem: 0.6 }); head(c, o);
    // A copper kettle with a tight white skin.
    c.as('metal').turn(0, 0.36, [[0.02, 0.86], [0.1, 0.88], [0.165, 0.94], [0.195, 1.03], [0.2, 1.06]], (u, a) => (Math.sin(a * 20) > 0.86 ? '#ffd9a0' : '#c9772e'), { seg: 44 }).as('skin').turn(0, 0.36, [[0.198, 1.062], [0.1, 1.068], [0.001, 1.07]], '#fbf3df', { seg: 36 }).as('cloth').ring(0, 1.055, 0.36, 0.2, 0.013, '#c92a2a', { seg: 36, tube: 7 });
    if (c.hi) for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, b = a + 0.22; c.tube([[Math.sin(a) * 0.203, 1.05, 0.36 + Math.cos(a) * 0.203, 0.005], [Math.sin(b) * 0.13, 0.9, 0.36 + Math.cos(b) * 0.13, 0.005]], '#fff4e0', { seg: 5, sub: 1 }); }
    c.as('cloth').tube([[-0.12, 1.42, -0.02, 0.02, 0.007], [-0.13, 1.3, 0.12, 0.02, 0.007], [-0.16, 1.08, 0.27, 0.018, 0.007]], '#c92a2a', { seg: 8, sub: 4 }).tube([[-0.12, 1.42, -0.02, 0.02, 0.007], [0.05, 1.2, -0.13, 0.02, 0.007], [0.19, 1.05, 0.05, 0.02, 0.007], [0.17, 1.05, 0.28, 0.018, 0.007]], '#c92a2a', { seg: 8, sub: 4 });
    for (const s of [-1, 1]) c.swing(s * 0.3, 1.375, 0, 0, () => { const y = s > 0 ? 1.2 : 1.27; arm(c, s, o, [[0.29, 1.13, 0.06], [0.2, y, 0.25]], { grip: true, amp: 0 }); stick(c, [s * 0.22, y - 0.02, 0.27], [s * 0.03, y - 0.09 + (s < 0 ? 0.04 : 0), 0.46], 0.006, '#e9c892'); });
  },
  flag(c, i) {
    const o = base(i + 5, { top: '#fbf8ef', legs: '#fbf8ef', sleeve: 1.6, shoe: 'chappal', face: 'shout', tash: 1.3, hat: pheta('#ff7a1a', '#ffe066'), tilak: 'dot', build: 1.05 });
    legs(c, o); kurta(c, o, { hem: 0.58 }); head(c, o); sash(c, '#ff7a1a', '#ffe066', -1);
    arm(c, -1, o, [[0.22, 1.13, 0.1], [0.02, 1.02, 0.27]], { grip: true, amp: 0, palm: [1, 0, 0] }); arm(c, 1, o, [[0.24, 1.17, 0.13], [0.0, 1.33, 0.29]], { grip: true, amp: 0, palm: [-1, 0, 0] });
    c.as('cloth').box(0, 0.84, 0.185, 0.09, 0.1, 0.07, '#7a3b22', { r: 0.02 });
    bhagwa(c, [0, 0.86, 0.27], 2.75, 1.15);
  },
  dancer(c, i) {
    const j = i % 4, cols = ['#e64980', '#3f63e0', '#f2a900', '#0ca678'];
    if (j === 2) { // She has tucked her sari up for this.
      const o = base(3, { fem: true, shoulder: 0.152, top: '#7a1f6b', sleeve: 0.62, hair: 'bun', gajra: true, face: 'grin', bindi: '#c92a2a', nath: true, jhumka: true });
      sari(c, o, ['#f2a900', '#c2255c', '#7a1f6b'], { nauvari: true }); head(c, { ...o, tilt: 0.12 });
      arm(c, -1, o, 'up', { amp: 0.35, palm: [0.6, 0, 1], bangles: ['#2f9e44', '#ffd43b'] }); arm(c, 1, o, 'hip', { amp: 0, bangles: ['#2f9e44', '#ffd43b'] });
      return;
    }
    const o = base(j * 2 + 1, { top: cols[j], legs: j ? '#22252b' : '#fbf8ef', sleeve: j ? 0.75 : 1.9, face: j === 1 ? 'shout' : 'grin', shoe: j ? '#e9ecef' : 'mojdi', tash: j === 3 ? 1.2 : 0, belly: j === 3 ? 0.06 : 0, beard: j === 1, brush: 0.15, hat: j === 0 ? pheta('#ffd43b', '#e8175d') : null });
    const stance = j === 1 ? { L: [[0.087, 0.85, 0], [0.19, 0.53, 0.22], [0.16, 0.24, 0.12]], R: [[-0.087, 0.85, 0], [-0.13, 0.45, 0.06], [-0.13, 0.09, -0.02]] } : { L: [[0.087, 0.86, 0], [0.18, 0.47, 0.1], [0.19, 0.09, 0]], R: [[-0.087, 0.86, 0], [-0.16, 0.48, 0.07], [-0.2, 0.09, -0.03]] };
    legs(c, o, { ...stance, amp: 0.25 }); if (j) { hips(c, o); shirt(c, o, { hem: 0.83 }); } else kurta(c, o, { hem: 0.62, trim: '#ffd43b' });
    head(c, { ...o, tilt: j === 1 ? -0.15 : 0.1, nod: j === 3 ? -0.25 : 0 });
    const P = { palm: [0, 0, 1], spread: 0.1 };
    if (j === 0) { arm(c, 1, o, 'up', { ...P, amp: 0.4 }); arm(c, -1, o, 'up', { ...P, amp: 0.4 }); }
    // The naagin: hands together over the head.
    if (j === 1) { arm(c, 1, o, [[0.3, 1.62, 0.09], [0.035, 1.86, 0.14]], { amp: 0.25, palm: [-1, 0, 0] }); arm(c, -1, o, [[0.3, 1.62, 0.09], [0.035, 1.86, 0.14]], { amp: -0.25, palm: [1, 0, 0] }); }
    // The kite flyer: one hand up, one pulling the string.
    if (j === 3) { arm(c, 1, o, [[0.37, 1.41, 0.05], [0.42, 1.68, 0.1]], { amp: 0.5, grip: true }); arm(c, -1, o, [[0.36, 1.23, 0.02], [0.22, 1.25, 0.25]], { amp: 0.5, grip: true }); c.as('cloth').cloth([[0.44, 1.76, 0.14], [0.5, 1.6, 0.18], [0.46, 1.4, 0.16]], [[0.03, 0, 0.02], [0.07, 0, 0.03], [0.09, 0, 0.03]], '#ff6b9d', { nu: 10, nv: 8, fold: 0.01, edge: '#ffd43b' }); }
  },
  band(c, i) {
    const j = i % 3, red = (y, a) => (Math.abs(a) < 0.07 ? '#ffd43b' : '#b8202a'), o = base(i * 2, { top: red, legs: '#1b1d24', shoe: '#101113', sleeve: 1.93, tash: 1.4, belly: j === 2 ? 0.08 : 0.02, face: j === 2 ? 'smile' : 'calm', headY: 1.61 });
    o.hat = (h) => { h.as('plastic').turn(0, -0.01, [[0.1, 0.045], [0.104, 0.05], [0.104, 0.05], [0.094, 0.175], [0.094, 0.175], [0.001, 0.182]], '#b8202a', { seg: 30 }).as('gold').ring(0, 0.055, -0.01, 0.103, 0.008, '#ffd43b', { seg: 28, tube: 6 }).ring(0, 0.17, -0.01, 0.095, 0.006, '#ffd43b', { seg: 28, tube: 6 }).ball(0, 0.11, 0.091, 0.022, 0.026, 0.008, '#ffd43b', { seg: 12 }); h.as('cloth').tube([[0, 0.17, 0.06, 0.012], [0, 0.24, 0.05, 0.026], [0, 0.3, 0.02, 0.012]], '#ffffff', { seg: 12, sub: 4 }); h.as('dark').sheet(3, h.seg(12, 5), (u, v) => { const a = (v - 0.5) * 2; return [Math.sin(a) * (0.1 + u * 0.01), 0.05 - u * 0.022, Math.cos(a) * (0.1 + u * 0.05) - 0.01]; }, '#101113', { out: [0, 1, 0] }); };
    legs(c, o, {}); if (c.mid) for (const s of [-1, 1]) c.swing(s * 0.55, 0.88, 0.475, 0, () => c.as('gold').tube([[s * 0.178, 0.82, 0, 0.008], [s * 0.158, 0.475, 0.016, 0.008], [s * 0.144, 0.12, -0.01, 0.008]], '#ffd43b', { seg: 6, sub: 3 }));
    hips(c, o); shirt(c, o, { hem: 0.78, buttons: false }); belt(c, o, 0.96, '#f8f9fa'); head(c, o);
    c.as('gold'); for (const s of [-1, 1]) { c.ball(s * 0.17, 1.428, 0, 0.066, 0.018, 0.052, '#ffd43b', { seg: 14 }); if (c.hi) for (let k = 0; k < 9; k++) { const a = -1.6 + k * 0.4; c.tube([[s * (0.17 + Math.cos(a) * 0.058), 1.422, Math.sin(a) * 0.05, 0.004], [s * (0.176 + Math.cos(a) * 0.066), 1.375, Math.sin(a) * 0.056, 0.004]], '#ffd43b', { seg: 4, sub: 1 }); } }
    if (c.mid) for (let k = 0; k < 5; k++) { const y = 1.33 - k * 0.068, z = 0.128 + (o.belly || 0) * Math.min(1, k * 0.4); c.tube([[-0.1 + k * 0.007, y + 0.012, z - 0.012, 0.0055], [0, y, z + 0.006, 0.0055], [0.1 - k * 0.007, y + 0.012, z - 0.012, 0.0055]], '#ffd43b', { seg: 6, sub: 2 }); }
    const B = '#e3aa35';
    if (j === 0) { // Trumpet, with a proper bell.
      arm(c, 1, o, [[0.29, 1.27, 0.14], [0.055, 1.46, 0.31]], { grip: true, amp: 0, cuff: '#ffd43b' }); arm(c, -1, o, [[0.3, 1.27, 0.13], [0.05, 1.47, 0.37]], { grip: true, amp: 0, cuff: '#ffd43b', palm: [1, 0, 0] });
      c.as('gold').in(0, 1.555, 0.128, 0, () => { c.tube([[0, 0, 0, 0.013], [0, 0, 0.03, 0.007], [0, 0, 0.3, 0.0085], [0, 0, 0.44, 0.011]], B, { seg: 12, sub: 2 }); c.sheet(c.seg(12, 4), c.seg(30, 8), (u, v) => { const a = v * 6.283, r = 0.011 + 0.095 * u ** 3.2; return [Math.sin(a) * r, Math.cos(a) * r, 0.42 + u * 0.2]; }, B, { loop: true }); c.tube([[0, 0, 0.36, 0.008], [0, -0.045, 0.4, 0.008], [0, -0.078, 0.34, 0.008], [0, -0.078, 0.18, 0.008], [0, -0.045, 0.12, 0.008], [0, -0.004, 0.16, 0.008]], B, { seg: 9, sub: 5 }); for (let k = 0; k < 3; k++) c.tube([[0, -0.09, 0.21 + k * 0.035, 0.0135], [0, 0.02, 0.21 + k * 0.035, 0.0135], [0, 0.05, 0.21 + k * 0.035, 0.004]], '#f1c761', { seg: 10, sub: 1 }); }, { pitch: -0.12 });
    } else if (j === 1) { // Euphonium.
      arm(c, 1, o, [[0.3, 1.13, 0.1], [0.12, 1.06, 0.32]], { grip: true, amp: 0, cuff: '#ffd43b' }); arm(c, -1, o, [[0.3, 1.14, 0.1], [0.13, 1.2, 0.3]], { grip: true, amp: 0, cuff: '#ffd43b' });
      c.as('gold').tube([[0, 1.545, 0.13, 0.012], [0.01, 1.52, 0.2, 0.009], [0.02, 1.3, 0.2, 0.016], [0.0, 1.0, 0.21, 0.034], [-0.06, 0.92, 0.24, 0.046], [-0.13, 1.0, 0.24, 0.056], [-0.14, 1.28, 0.24, 0.066]], B, { seg: 18, sub: 6, cap: 0.2 }); c.in(-0.14, 1.27, 0.24, 0, () => c.sheet(c.seg(12, 4), c.seg(32, 8), (u, v) => { const a = v * 6.283, r = 0.066 + 0.115 * u ** 2.6; return [Math.sin(a) * r, u * 0.4, Math.cos(a) * r]; }, B, { loop: true }), { roll: 0.16, pitch: 0.12 }); for (let k = 0; k < 3; k++) c.tube([[-0.03 - k * 0.035, 1.05, 0.29, 0.015], [-0.03 - k * 0.035, 1.24, 0.29, 0.015], [-0.03 - k * 0.035, 1.28, 0.29, 0.005]], '#f1c761', { seg: 10, sub: 1 });
    } else { // Side drum.
      c.as('paint').in(0, 0.82, 0.34, 0, () => { c.turn(0, 0, [[0.185, 0], [0.185, 0.24]], '#1d57c9', { seg: 36 }).as('skin').turn(0, 0, [[0.185, 0.24], [0.001, 0.245]], '#fbf6e9', { seg: 30 }).as('chrome').ring(0, 0.236, 0, 0.187, 0.012, '#eef2f5', { seg: 34, tube: 7 }).ring(0, 0.006, 0, 0.187, 0.012, '#eef2f5', { seg: 34, tube: 7 }); if (c.hi) for (let k = 0; k < 10; k++) { const a = k * 0.6283; c.tube([[Math.sin(a) * 0.196, 0.02, Math.cos(a) * 0.196, 0.005], [Math.sin(a) * 0.196, 0.23, Math.cos(a) * 0.196, 0.005]], '#eef2f5', { seg: 5, sub: 1 }); } }, { pitch: 0.18 });
      c.as('cloth').tube([[-0.12, 1.42, -0.02, 0.02, 0.007], [0.05, 1.23, 0.15, 0.02, 0.007], [0.17, 1.02, 0.25, 0.02, 0.007]], '#f8f9fa', { seg: 8, sub: 4 });
      for (const s of [-1, 1]) c.swing(s * 0.28, 1.375, 0, 0, () => { arm(c, s, o, [[0.29, 1.14, 0.05], [0.2, s > 0 ? 1.17 : 1.23, 0.24]], { grip: true, amp: 0, cuff: '#ffd43b' }); stick(c, [s * 0.22, s > 0 ? 1.16 : 1.22, 0.24], [s * 0.04, s > 0 ? 1.1 : 1.17, 0.46], 0.007, '#e9c892'); });
    }
  },
  warkari(c, i) {
    const j = i % 4;
    if (j === 2) { // With the tulsi on her head.
      const o = base(2, { skin: SKIN[4], fem: true, shoulder: 0.152, top: '#1f6b3a', sleeve: 0.95, hair: 'bun', face: 'smile', bindi: '#c92a2a', nath: true, tilak: null });
      sari(c, o, ['#b3202e', '#ffd43b', '#1f6b3a'], { nauvari: true }); head(c, o);
      arm(c, 1, o, [[0.33, 1.52, 0.02], [0.13, 1.8, 0.03]], { amp: 0, palm: [-1, 0, 0], bangles: ['#2f9e44'] }); arm(c, -1, o, 'down', { bangles: ['#2f9e44'] });
      c.as('cloth').ring(0, 1.765, 0, 0.055, 0.022, '#ffd43b', { seg: 20 }).as('metal').turn(0, 0, [[0.045, 1.78], [0.09, 1.82], [0.1, 1.88], [0.075, 1.93], [0.095, 1.96]], '#d08a3a', { seg: 26 }).as('cloth').turn(0, 0, [[0.085, 1.94], [0.001, 1.95]], '#3b2418', { seg: 14 });
      if (c.mid) for (let k = 0; k < 7; k++) { const a = k * 0.9; c.tube([[0, 1.93, 0, 0.006], [Math.cos(a) * 0.05, 2.08, Math.sin(a) * 0.05, 0.004], [Math.cos(a) * 0.09, 2.2, Math.sin(a) * 0.09, 0.002]], '#5b7a3a', { seg: 5, sub: 3 }); }
      const L = c.hi ? 90 : c.mid ? 34 : 6; for (let k = 0; k < L; k++) { const a = k * 2.4, t = (k + 0.5) / L, h = 1 - t * 2, R = Math.sqrt(1 - h * h) * (0.55 + 0.45 * ((k * 0.618) % 1)), z = c.hi ? 1 : c.mid ? 1.7 : 3; c.ball(Math.cos(a) * R * 0.125, 2.1 + h * 0.135, Math.sin(a) * R * 0.125, 0.026 * z, 0.013 * z, 0.02 * z, ['#2f8f3f', '#3fa34d', '#267a35', '#6aa84f'][k % 4], { seg: 6 }); }
      return;
    }
    const o = base(j + 1, { skin: pick([SKIN[2], SKIN[0], 0, SKIN[4]], j), top: '#fbf8ef', sleeve: 1.6, tilak: 'v', tash: 1.7, hairC: j === 1 ? '#1a1412' : '#dcd8cf', face: j === 3 ? 'calm' : 'sing', shoe: 'bare', hat: j === 3 ? pheta('#fbfaf5', '#efeadb') : topi, belly: j === 3 ? 0.05 : 0, beard: j === 3 });
    dhoti(c, o); shirt(c, o, { hem: 0.7, folds: 0.03, collar: false }); head(c, o); sash(c, '#ff7a1a', '#ffd43b');
    // Beads of tulsi wood.
    if (c.hi) for (let k = 0; k < 22; k++) { const a = (k / 21) * Math.PI; c.as('old').ball(Math.cos(a) * 0.075, 1.43 - Math.sin(a) * 0.17, 0.045 + Math.sin(a) * 0.09, 0.0085, 0.0085, 0.0085, '#6b4226', { seg: 6 }); }
    if (j === 1) { arm(c, -1, o, [[0.25, 1.16, 0.09], [0.09, 1.0, 0.24]], { grip: true, amp: 0, palm: [1, 0, 0] }); arm(c, 1, o, [[0.27, 1.17, 0.1], [0.0, 1.33, 0.27]], { grip: true, amp: 0, palm: [-1, 0, 0] }); bhagwa(c, [-0.02, 0.5, 0.25], 2.6, 0.85); } else if (j === 3) { // The veena.
      c.as('old').tube([[-0.24, 0.98, 0.19, 0.028], [0.3, 1.62, 0.13, 0.022]], '#8a4b1f', { seg: 12, sub: 1 }).ball(-0.22, 0.98, 0.21, 0.125, 0.12, 0.1, '#b36a2c', { seg: 22 }).ball(0.28, 1.6, 0.12, 0.06, 0.06, 0.05, '#b36a2c', { seg: 14 }); arm(c, -1, o, [[0.3, 1.14, 0.04], [0.12, 1.08, 0.25]], { amp: 0 }); arm(c, 1, o, [[0.33, 1.19, 0.03], [0.24, 1.42, 0.17]], { amp: 0, grip: true });
    } else for (const s of [-1, 1]) c.swing(s * 0.25, 1.375, 0, 0, () => { arm(c, s, o, [[0.27, 1.13, 0.05], [0.115, 1.25, 0.29]], { grip: true, amp: 0 }); c.as('gold').in(s * 0.035, 1.28, 0.34, 0, () => c.sheet(c.seg(6, 2), c.seg(26, 8), (u, v) => { const a = v * 6.283, r = 0.075 * u; return [s * 0.028 * (1 - u * u), Math.sin(a) * r, Math.cos(a) * r]; }, '#f0b429', { loop: true, out: [s, 0, 0] })); });
  },
};
/** The saffron flag: two tails, rippling. */
function bhagwa(c, [x, y, z], h, w) {
  c.as('old').tube([[x, y, z, 0.019], [x, y + h, z + 0.05, 0.015]], '#8a5a34', { seg: 10, sub: 1 }).as('gold').turn(x, z + 0.05, [[0.02, y + h - 0.01], [0.032, y + h + 0.03], [0.012, y + h + 0.06], [0.002, y + h + 0.13]], '#ffd43b', { seg: 14 });
  const top = y + h - 0.05, H = 0.95;
  c.ripple((p) => Math.max(0, p[0] - x) * 0.14, (p) => -(p[0] - x) * 5 + p[1] * 1.5, () => { for (const k of [0, 1]) c.as('cloth').sheet(c.seg(22, 5), c.seg(8, 3), (u, v) => { const a = top - k * H * 0.44, X = u * w * (k ? 0.86 : 1), hi = a - u * 0.1, lo = a - H * 0.58 + u * (H * 0.46); return [x + X, hi + (lo - hi) * v, z + 0.045 + Math.sin(u * 6 + k) * 0.05 * u]; }, (u, v) => (v < 0.12 || v > 0.9 ? '#ffb03a' : '#f76707'), { out: [0, 0, 1] }); });
}

/** Builds one person at detail q. */
export function sculpt(look, i = 0, { wave = false, load = null, q = 1 } = {}) {
  const c = new Clay(q);
  (LOOKS[look] || LOOKS.shirt)(c, i, wave, load);
  return c;
}
const made = new Map();
/** look: any of LOOKS. The same person is only made once. */
export function person(look, i = 0, { wave = false, load = null, q = 1 } = {}) {
  const key = [look, i, wave, load, q].join();
  if (!made.has(key)) made.set(key, sculpt(look, i, { wave, load, q }).geometry());
  return made.get(key);
}
const here = new THREE.Vector3(), eye = new THREE.Vector3();
/** Swaps between finer and plainer versions as the camera comes and goes. make(q) gives the geometry; now: all of them at once. */
export function levels(make, mat, near = NEAR.folk, now = false) {
  const l = new THREE.LOD(), shapes = LEVELS.map((q) => new Shape(() => make(q)));
  LEVELS.forEach((q, k) => {
    const m = new THREE.Mesh(shapes[now ? k : 2].get(), mat); m.castShadow = k < 2; l.addLevel(m, k ? near[k - 1] : 0);
    if (k < 2) castAs(m, () => shapes[k + 1].g);
  });
  let full = now;
  l.update = (camera) => {
    if (!full) {
      const d = here.setFromMatrixPosition(l.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)) / camera.zoom;
      for (let k = 0; k < 2; k++) {
        const left = d - l.levels[k + 1].distance, s = shapes[k];
        if (!s.g && left < 0 && (k === 0 || d >= l.levels[1].distance)) s.get(); else if (left < AHEAD) s.soon(left);
        if (s.g) l.levels[k].object.geometry = s.g;
      }
      full = !!(shapes[0].g && shapes[1].g);
    }
    THREE.LOD.prototype.update.call(l, camera);
  };
  return l;
}
const SHOW = new Set(['dhol', 'tasha', 'band', 'groom', 'aaji', 'shop', 'cook', 'warkari']);
export const lookMat = (look) => (SHOW.has(look) ? showMat() : folkMat());
export const personMesh = (look, i, opt = {}) => levels((q) => person(look, i, { ...opt, q }), lookMat(look));

// --- on horseback, and carrying ------------------------------------------------------------------------------------------------
/** A white horse in wedding dress, with the groom in the saddle. */
export function weddingHorse(q = 1) {
  const c = new Clay(q); horse(c);
  const cream = (y, a) => (Math.abs(a) < 0.12 && y < 1.4 ? '#e0a526' : Math.sin(a * 10 + Math.floor(y * 13) * 1.57) * Math.sin(y * 41) > 0.8 ? '#e9c46a' : '#fdf3dc');
  const o = base(1, { top: cream, legs: '#a61e4d', sleeve: 1.93, face: 'grin', tash: 1.2, shoe: 'mojdi', tilak: 'dot', hat: pheta('#d6245f', '#ffd43b', true) });
  c.in(0, 0.78, -0.08, 0, () => {
    legs(c, o, { amp: 0, L: [[0.1, 0.88, 0], [0.34, 0.68, 0.2], [0.37, 0.28, 0.08]], R: [[-0.1, 0.88, 0], [-0.34, 0.68, 0.2], [-0.37, 0.28, 0.08]] }); shirt(c, o, { hem: 0.82, collar: false }); head(c, o); sash(c, '#b0183f', '#ffd43b'); haar(c, o, { len: 0.95, r: 0.024, cols: ['#c2255c', '#fffdf4', '#ff922b', '#fffdf4'] });
    c.as('cloth'); for (const s of [-1, 1]) c.cloth([[s * 0.13, 0.98, 0.06], [s * 0.3, 0.8, 0.12], [s * 0.36, 0.55, 0.1]], [[0.02, 0.02, 0.12], [0.02, 0.05, 0.14], [0, 0, 0.15]], '#fdf3dc', { nu: 10, nv: 8, edge: '#e0a526', out: [s, 0.4, 0.3] });
    arm(c, 1, o, [[0.25, 1.13, 0.06], [0.12, 1.02, 0.3]], { amp: 0, grip: true, cuff: '#e0a526' }); arm(c, -1, o, 'wave', { amp: 0, palm: [0, 0, 1], cuff: '#e0a526' });
    if (c.mid) for (const s of [-1, 1]) for (let k = 0; k < (c.hi ? 11 : 6); k++) c.as('plastic').ball(s * 0.098, 1.7 - k * 0.022 * (c.hi ? 1 : 1.9), 0.06, 0.009, 0.009, 0.009, k % 3 ? '#fffdf4' : '#ffd43b', { seg: 7 });
  });
  return c.geometry();
}
/** The palkhi: a silver palanquin under a canopy, on the shoulders of four warkaris. */
export function palkhi(q = 1) {
  const c = new Clay(q), S = '#dde3e8', G = '#ffc83d', y = 1.44;
  for (const s of [-1, 1]) { c.as('old').tube([[s * 0.34, y + 0.02, -1.85, 0.034], [s * 0.34, y + 0.02, 1.85, 0.034]], '#7a4524', { seg: 14, sub: 1 }); for (const e of [-1, 1]) c.as('chrome').tube([[s * 0.34, y + 0.02, e * 1.72, 0.042], [s * 0.34, y + 0.02, e * 1.9, 0.046]], S, { seg: 16, sub: 1 }); }
  c.as('chrome').in(0, y + 0.03, 0, 0, () => {
    c.box(0, 0, 0, 0.96, 0.07, 1.4, S, { r: 0.03 }).box(0, 0.05, 0, 0.88, 0.2, 1.3, S, { r: 0.06 }).box(0, 0.25, 0, 0.96, 0.05, 1.4, S, { r: 0.024 });
    if (c.mid) { for (const s of [-1, 1]) { for (let k = 0; k < (c.hi ? 9 : 5); k++) { const z = -0.56 + (k / (c.hi ? 8 : 4)) * 1.12; c.ball(s * 0.445, 0.15, z, 0.02, 0.055, 0.045, '#eef2f5', { seg: 10 }); if (c.hi) c.ring(s * 0.445, 0.15, z, 0.062, 0.008, '#c4ccd3', { axis: 'x', seg: 18, tube: 5 }); } for (let k = 0; k < 5; k++) c.ball(-0.32 + k * 0.16, 0.15, s * 0.655, 0.045, 0.055, 0.02, '#eef2f5', { seg: 10 }); } }
    c.sheet(c.seg(10, 4), c.seg(24, 7), (u, v) => { const a = (v - 0.5) * 2.7, r = 0.42 + u * 0.03; return [Math.sin(a) * r, 0.28 + u * (0.4 + 0.12 * Math.cos(a * 2)), -0.22 - Math.cos(a) * 0.42 - u * 0.05]; }, S, { out: [0, 0, 1] });
    c.as('cloth').box(0, 0.28, 0.06, 0.74, 0.11, 0.86, '#a61e4d', { r: 0.05 }).box(0, 0.36, 0.02, 0.5, 0.07, 0.44, '#ff922b', { r: 0.03 });
    // The silver padukas, on a stand with flowers.
    c.as('chrome').box(0, 0.42, 0.04, 0.34, 0.03, 0.34, S, { r: 0.012 }); for (const s of [-1, 1]) c.tube([[s * 0.07, 0.47, -0.08, 0.034, 0.018], [s * 0.072, 0.47, 0.04, 0.03, 0.016], [s * 0.075, 0.47, 0.15, 0.04, 0.016]], '#f4f7f9', { seg: 14, sub: 4 }).as('gold').ball(s * 0.075, 0.505, 0.12, 0.013, 0.02, 0.013, G, { seg: 10 }).as('chrome');
    c.as('cloth'); for (let k = 0; k < (c.hi ? 40 : 14); k++) { const a = k * 2.4, r = 0.2 + 0.09 * Math.sin(k * 1.7); c.ball(Math.cos(a) * r, 0.435, 0.04 + Math.sin(a) * r, 0.026, 0.02, 0.026, ['#ff922b', '#ffd43b', '#c2255c', '#fffdf4'][k % 4], { seg: 7 }); }
    c.as('chrome'); for (const x of [-0.42, 0.42]) for (const z of [-0.6, 0.6]) { c.tube([[x, 0.26, z, 0.028], [x, 0.4, z, 0.017], [x, 0.7, z, 0.017], [x, 1.02, z, 0.026]], G, { seg: 12, sub: 3 }); if (c.hi) for (const h of [0.42, 0.68, 0.96]) c.ball(x, h, z, 0.03, 0.018, 0.03, G, { seg: 10 }); }
    // Canopy: a ribbed dome with a scalloped edge.
    c.as('cloth').sheet(c.seg(14, 4), c.seg(56, 12), (u, v) => { const a = v * 6.283, sq = (t) => Math.sign(t) * Math.abs(t) ** (0.45 + 0.55 * u), r = Math.cos(u * 1.52) ** 0.85 * (1 + 0.035 * Math.abs(Math.sin(a * 8)) * (1 - u)); return [sq(Math.sin(a)) * 0.56 * r, 1.02 + Math.sin(u * 1.52) * 0.44, sq(Math.cos(a)) * 0.76 * r]; }, (u, v) => (u < 0.08 ? G : Math.floor(v * 16) % 2 ? '#c2255c' : '#f2701d'), { loop: true });
    c.sheet(2, c.seg(64, 14), (u, v) => { const a = v * 6.283, sq = (t) => Math.sign(t) * Math.abs(t) ** 0.45; return [sq(Math.sin(a)) * 0.565, 1.04 - u * (0.09 + 0.05 * Math.abs(Math.sin(a * 12))), sq(Math.cos(a)) * 0.765]; }, (u) => (u > 0.7 ? G : '#a61e4d'), { loop: true });
    c.as('gold').turn(0, 0, [[0.07, 1.44], [0.1, 1.5], [0.05, 1.56], [0.07, 1.6], [0.02, 1.67], [0.002, 1.78]], G, { seg: 24 });
    c.as('cloth'); for (const z of [-0.7, 0.7]) for (let k = 0; k < 2; k++) flowers(c, Array.from({ length: 9 }, (_, i) => [-0.44 + k * 0.44 + (i / 8) * 0.44, 0.96 - Math.sin((i / 8) * Math.PI) * 0.15, z]), 16, 0.024, ['#ff922b', '#ffd43b', '#fffdf4']);
    for (const x of [-0.47, 0.47]) for (let k = 0; k < 2; k++) flowers(c, Array.from({ length: 9 }, (_, i) => [x, 0.96 - Math.sin((i / 8) * Math.PI) * 0.15, -0.6 + k * 0.6 + (i / 8) * 0.6]), 20, 0.024, ['#ff922b', '#ffd43b', '#fffdf4']);
  });
  [[-1, 1.42], [1, 1.42], [-1, -1.42], [1, -1.42]].forEach(([s, z], k) => c.in(s * 0.34 + s * 0.13, 0, z, 0, () => {
    const o = base(k, { skin: pick([SKIN[2], SKIN[0], SKIN[4], SKIN[1]], k), top: '#fbf8ef', sleeve: 1.1, tilak: 'v', tash: 1.5, hairC: k % 2 ? '#dcd8cf' : '#1a1412', face: k % 2 ? 'smile' : 'sing', shoe: 'bare', hat: topi, headY: 1.6 });
    dhoti(c, o); shirt(c, o, { hem: 0.72, folds: 0.03, collar: false }); head(c, o);
    // The pole rests on the inner shoulder, held with that hand.
    arm(c, -s, o, [[0.29, 1.21, 0.16], [0.15, 1.44, 0.24]], { amp: 0, grip: true }); arm(c, s, o, 'down');
  }));
  return c.geometry();
}
export { LOOKS, base, pheta, topi, cap, flowers, dhol, hand, foot };
export { cow, goat, dog } from './beasts.js';
export { cargoMesh } from './loads.js';
