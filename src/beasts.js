// Animals. All face +z and stand on y = 0. Their legs are marked as limbs, so they walk and run in the shader.
import { Clay } from './clay.js';
import { tone } from './body.js';
import { Sculpt } from './sculpt.js';

const flip = [[1, 1], [-1, 1], [1, -1], [-1, -1]]; // left or right, front or back
/** A leg from hip to hoof: rows of [y, forward, thickness]. */
function leg(c, s, f, x, z, rows, color, { hoof = '#3a3028', hoofR = 0, amp = 0.5, paw = false } = {}) {
  const top = rows[0][0], knee = rows[Math.floor(rows.length / 2)][0];
  c.swing(s * f * amp, top, f > 0 ? knee : 0, z, () => {
    c.as('skin').tube(rows.map(([y, d, r, side]) => [s * x * (y > top * 0.8 ? 0.86 : 1), y, z + d, side || r, r]), color, { seg: 14, sub: 4 });
    const [y, d, r] = rows[rows.length - 1], R = hoofR || r * 1.35;
    if (paw) c.ball(s * x, 0.022, z + d + R * 0.7, R, 0.024, R * 1.5, color, { seg: 10 }); else c.as('plastic').turn(s * x, z + d + R * 0.25, [[R * 1.08, 0], [R * 0.86, y * 0.92 + 0.012], [R * 0.4, y + 0.02]], hoof, { seg: 14 });
  });
}
const eye = (c, x, y, z, r, col = '#1a0f0a') => { for (const s of [-1, 1]) { c.as('dark').ball(s * x, y, z, r * 0.62, r, r * 1.15, col, { seg: 12 }); if (c.hi) c.as('lamp').ball(s * (x + r * 0.52), y + r * 0.35, z + r * 0.35, r * 0.2, r * 0.22, r * 0.22, '#ffffff', { seg: 6 }); } };
/** Ears: a pointed, cupped leaf. dir: where the tip goes. */
const ear = (c, s, p, dir, w, col, inner, back = 0.35) => c.as('skin').sheet(c.seg(9, 3), c.seg(10, 4), (u, v) => { const t = Math.sin(Math.min(1, u * 1.02 + 0.08) * Math.PI) ** 0.7 * w, a = v * 2 - 1; return [s * (p[0] + dir[0] * u + a * t * 0.25), p[1] + dir[1] * u + a * t * (Math.abs(dir[0]) > Math.abs(dir[1]) ? 1 : 0.15), p[2] + dir[2] * u + a * t * (Math.abs(dir[0]) > Math.abs(dir[1]) ? 0.1 : 0.9) - (1 - a * a) * w * back]; }, (u, v) => (v > 0.22 && v < 0.78 && u < 0.85 ? inner : col), { out: [0, 0.2, 1] });

/** Ox-like build, for the cow and the bullocks. */
export function ox(c, { hide = '#f1e8d8', patch = null, horn = 0.3, tips = ['#e8590c', '#1971c2'], hump = 0.15, udder = false, garland = true, bell = true, jhool = null, amp = 0.35 } = {}) {
  const shade = tone(hide, 0.86), P = (u, v) => (patch && Math.sin(u * 9.2 + 1.1) * Math.cos(v * 6.283 * 1.5 + u * 5) > 0.42 ? patch : v > 0.62 && v < 0.88 ? shade : hide);
  c.as('skin').tube([[0, 1.13, -0.8, 0.17, 0.19], [0, 1.12, -0.62, 0.27, 0.28], [0, 1.05, -0.3, 0.33, 0.35], [0, 1.02, 0.05, 0.35, 0.37], [0, 1.06, 0.36, 0.3, 0.35], [0, 1.12, 0.58, 0.22, 0.29], [0, 1.2, 0.76, 0.145, 0.22], [0, 1.31, 0.93, 0.115, 0.165]], P, { seg: 64, sub: 11 });
  // Hip bones, hump, and the loose skin under the neck.
  for (const s of [-1, 1]) c.ball(s * 0.13, 1.29, -0.6, 0.1, 0.075, 0.15, hide, { seg: 14 }).ball(s * 0.165, 1.0, 0.44, 0.105, 0.29, 0.2, hide, { seg: 24 }).ball(s * 0.16, 0.99, -0.6, 0.135, 0.32, 0.23, hide, { seg: 24 });
  c.tube([[0, 1.3, 0.02, 0.07, 0.03], [0, 1.36, 0.2, 0.1, hump * 0.6], [0, 1.4, 0.36, 0.1, hump * 0.8], [0, 1.38, 0.52, 0.09, hump * 0.62], [0, 1.36, 0.7, 0.07, 0.04]], hide, { seg: 26, sub: 6 });
  c.sheet(c.seg(16, 5), c.seg(6, 2), (u, v) => { const z = 0.42 + u * 0.55, y = 0.98 + u * 0.24, l = Math.sin(Math.min(1, u * 0.9 + 0.12) * Math.PI) * 0.24; return [Math.sin(u * 21) * 0.012 * v, y - v * l, z]; }, shade, { out: [1, 0, 0] });
  // Head: broad brow, long face, wide wet nose.
  c.tube([[0, 1.45, 0.95, 0.1, 0.105], [0, 1.44, 1.03, 0.125, 0.13], [0, 1.37, 1.14, 0.105, 0.115], [0, 1.27, 1.27, 0.078, 0.086], [0, 1.2, 1.36, 0.083, 0.076]], (u) => (u > 0.86 ? '#6d5147' : hide), { seg: 26, sub: 6 });
  c.ball(0, 1.2, 1.415, 0.07, 0.056, 0.035, '#5a4038', { seg: 16 });
  if (c.mid) for (const s of [-1, 1]) c.as('dark').ball(s * 0.036, 1.215, 1.444, 0.014, 0.017, 0.008, '#1d120e', { seg: 8 });
  if (c.hi) c.tube([[-0.05, 1.163, 1.4, 0.004], [0, 1.152, 1.43, 0.004], [0.05, 1.163, 1.4, 0.004]], '#3a2620', { seg: 5, sub: 3 });
  eye(c, 0.105, 1.42, 1.09, 0.024);
  if (c.hi) for (const s of [-1, 1]) c.as('skin').tube([[s * 0.108, 1.44, 1.06, 0.006], [s * 0.122, 1.45, 1.09, 0.007], [s * 0.112, 1.435, 1.125, 0.005]], '#3a2620', { seg: 6, sub: 3 });
  for (const s of [-1, 1]) {
    ear(c, s, [0.1, 1.46, 0.98], [0.23, -0.07, -0.05], 0.062, hide, '#e3b5a0');
    const H = horn, t = tips[s > 0 ? 0 : 1];
    c.as('plastic').tube([[s * 0.065, 1.53, 0.98, 0.031], [s * (0.13 + H * 0.12), 1.55 + H * 0.35, 0.97, 0.026], [s * (0.15 + H * 0.22), 1.55 + H * 0.8, 1.0, 0.018], [s * (0.12 + H * 0.1), 1.55 + H * 1.15, 1.04, 0.006]], (u) => (u > 0.4 ? t : '#d9c9a8'), { seg: 14, sub: 5 });
    c.as('gold').ball(s * (0.12 + H * 0.1), 1.55 + H * 1.17, 1.042, 0.013, 0.02, 0.013, '#ffd43b', { seg: 8 });
  }
  c.as('cloth').ball(0, 1.53, 1.045, 0.03, 0.018, 0.02, '#c92a2a', { seg: 8 }); // kumkum
  flip.forEach(([s, f]) => leg(c, s, f, f > 0 ? 0.17 : 0.18, f > 0 ? 0.44 : -0.62, f > 0 ? [[0.95, 0, 0.13], [0.72, 0.0, 0.085], [0.5, 0.01, 0.06], [0.42, 0.012, 0.055], [0.2, 0, 0.042], [0.09, 0.015, 0.05]] : [[0.98, 0.03, 0.17], [0.74, 0.02, 0.115], [0.55, -0.05, 0.062], [0.47, -0.065, 0.055], [0.22, -0.02, 0.042], [0.09, 0.0, 0.05]], hide, { amp }));
  if (udder) { c.as('skin').ball(0, 0.72, -0.42, 0.13, 0.1, 0.15, '#eab8a6', { seg: 18 }); for (const [x, z] of [[-0.05, -0.47], [0.05, -0.47], [-0.05, -0.36], [0.05, -0.36]]) c.tube([[x, 0.65, z, 0.016], [x, 0.59, z, 0.011]], '#d99a88', { seg: 8, sub: 1 }); }
  c.as('skin').tube([[0, 1.28, -0.84, 0.032], [0.02, 1.2, -0.95, 0.025], [0.05, 0.85, -0.97, 0.018], [0.06, 0.62, -0.95, 0.016]], hide, { seg: 10, sub: 4 }).tube([[0.06, 0.64, -0.95, 0.02], [0.062, 0.54, -0.95, 0.045], [0.06, 0.38, -0.95, 0.006]], '#3a2a20', { seg: 12, sub: 4 });
  const neck = (a, r, drop) => [Math.cos(a) * r * 0.9, 1.2 + Math.sin(a) * r * 1.35 - drop, 0.8 - Math.sin(a) * 0.1];
  if (garland) { c.as('cloth'); const n = c.hi ? 34 : c.mid ? 18 : 8, k = c.hi ? 1 : c.mid ? 1.5 : 2.4; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; c.ball(...neck(a, 0.215, 0.03), 0.034 * k, 0.034 * k, 0.034 * k, ['#ff922b', '#ffd43b', '#ff922b', '#fffdf4'][i % 4], { seg: 8 }); } }
  if (bell) c.as('cloth').ring(0, 1.2, 0.83, 0.17, 0.014, '#1d57c9', { axis: 'z', seg: 26, tube: 6 }).as('gold').turn(0, 0.92, [[0.05, 0.9], [0.044, 0.93], [0.03, 0.975], [0.008, 0.99]], '#e0a030', { seg: 18 }).ball(0, 0.9, 0.92, 0.014, 0.014, 0.014, '#8a5a1f', { seg: 8 });
  if (jhool) { const at = (u, v) => { const a = (v - 0.5) * 3.3, z = -0.62 + u * 0.92, r = 0.35 + 0.03 * Math.sin(u * 3.14); return [Math.sin(a) * r * 1.04, 1.045 + Math.cos(a) * (0.375 + 0.02 * Math.sin(u * 3)), z]; }; c.as('cloth').sheet(c.seg(18, 5), c.seg(30, 8), at, (u, v) => (u < 0.08 || u > 0.92 || v < 0.06 || v > 0.94 ? '#ffd43b' : Math.sin(u * 22) * Math.sin(v * 34) > 0.6 ? '#ffd43b' : jhool), { out: [0, 1, 0] }); }
}
export function cow(q = 1) { const c = new Clay(q); ox(c, { hide: '#f0e6d6', patch: '#b07a4d', udder: true, hump: 0.12, horn: 0.2 }); return c.geometry(); }

export function goat(i = 0, q = 1) {
  const c = new Clay(q), j = i % 4, C = ['#6f4a2f', '#f3ece0', '#2c2724', '#b98d60'][j], D = ['#f3ece0', '#8a5a34', '#f3ece0', '#5f3f28'][j], horn = [0.2, 0.13, 0.24, 0.16][j];
  const P = (u, v) => (Math.sin(u * 7 + j * 2) * Math.cos(v * 9 + j) > 0.35 ? D : C);
  c.as('cloth').tube([[0, 0.66, -0.4, 0.09, 0.1], [0, 0.62, -0.28, 0.145, 0.155], [0, 0.57, -0.05, 0.18, 0.195], [0, 0.59, 0.18, 0.155, 0.185], [0, 0.66, 0.33, 0.105, 0.14], [0, 0.79, 0.42, 0.075, 0.098], [0, 0.91, 0.48, 0.062, 0.078]], P, { seg: 52, sub: 11 });
  // Head with a Roman nose.
  c.as('skin').tube([[0, 0.98, 0.44, 0.052, 0.058], [0, 0.995, 0.5, 0.068, 0.072], [0, 0.965, 0.58, 0.056, 0.062], [0, 0.905, 0.67, 0.04, 0.045], [0, 0.875, 0.71, 0.037, 0.034]], (u, v) => (j === 0 && v > 0.15 && v < 0.35 ? D : u > 0.9 ? tone(D, 0.75) : C), { seg: 20, sub: 6 });
  if (c.mid) { for (const s of [-1, 1]) c.as('dark').ball(s * 0.016, 0.885, 0.739, 0.006, 0.008, 0.005, '#2b1a14', { seg: 6 }); for (const s of [-1, 1]) { c.as('lamp').ball(s * 0.056, 1.005, 0.545, 0.012, 0.0165, 0.018, '#e0a83a', { seg: 12 }); c.as('dark').ball(s * 0.0655, 1.005, 0.546, 0.005, 0.0055, 0.012, '#140c08', { seg: 8 }); } }
  if (c.hi) c.tube([[-0.026, 0.858, 0.715, 0.003], [0, 0.852, 0.736, 0.003], [0.026, 0.858, 0.715, 0.003]], '#3a241c', { seg: 5, sub: 3 });
  c.as('cloth').tube([[0, 0.86, 0.68, 0.022], [0, 0.79, 0.675, 0.016], [0, 0.72, 0.66, 0.003]], D, { seg: 10, sub: 3 });
  for (const s of [-1, 1]) {
    ear(c, s, [0.055, 1.02, 0.46], [0.09, -0.17, 0.02], 0.045, D, '#d9a593', 0.2);
    const p = []; for (let k = 0; k <= 5; k++) { const t = k / 5; p.push([s * (0.032 + t * 0.05), 1.05 + Math.sin(t * 1.9) * horn, 0.47 - (1 - Math.cos(t * 1.9)) * horn * 0.8, 0.02 * (1 - t * 0.82)]); }
    c.as('plastic').tube(p, (u) => (Math.sin(u * 60) > 0.5 ? '#54483a' : '#7a6a54'), { seg: 10, sub: 5 });
  }
  flip.forEach(([s, f]) => leg(c, s, f, 0.095, f > 0 ? 0.24 : -0.27, f > 0 ? [[0.53, 0, 0.075], [0.38, 0, 0.046], [0.27, 0.004, 0.031], [0.13, 0, 0.022], [0.045, 0.005, 0.026]] : [[0.56, 0.02, 0.092], [0.4, 0.015, 0.058], [0.28, -0.035, 0.031], [0.13, -0.012, 0.022], [0.045, 0, 0.026]], j === 1 ? D : C));
  c.as('cloth').tube([[0, 0.72, -0.43, 0.03], [0, 0.79, -0.48, 0.036], [0, 0.85, -0.47, 0.006]], D, { seg: 10, sub: 3 });
  if (i % 2 === 0) c.as('cloth').ring(0, 0.83, 0.44, 0.088, 0.009, '#c92a2a', { axis: 'z', seg: 20, tube: 6 }).as('gold').ball(0, 0.735, 0.5, 0.02, 0.022, 0.02, '#e0a030', { seg: 10 });
  return c.geometry();
}

/** A street dog: deep chest, sharp ears, tail curled over the back. One of them has an ear that will not stand up. */
const DOG = new Sculpt([
  { k: 0.05, wide: 0.8, pts: [[0, 0.505, -0.29, 0.07], [0, 0.515, -0.17, 0.078], [0, 0.487, -0.02, 0.106], [0, 0.462, 0.11, 0.126], [0, 0.49, 0.2, 0.1]] },
  { k: 0.07, wide: 0.86, pts: [[0, 0.52, 0.16, 0.092], [0, 0.61, 0.25, 0.074], [0, 0.69, 0.315, 0.064]] },
  { k: 0.035, pts: [[0, 0.728, 0.345, 0.07], [0, 0.73, 0.385, 0.062]] },
  { k: 0.03, pts: [[0.03, 0.7, 0.36, 0.042], [0.026, 0.694, 0.4, 0.034]] },
  { k: 0.034, wide: 0.92, pts: [[0, 0.706, 0.42, 0.041], [0, 0.699, 0.475, 0.035], [0, 0.696, 0.528, 0.0305]] },
  { k: 0.016, wide: 1.15, pts: [[0, 0.672, 0.39, 0.03], [0, 0.644, 0.45, 0.018], [0, 0.63, 0.5, 0.0145]] },
  { k: 0.045, limb: [0.8, 0.48, 0.14, 0.13], pts: [[0.055, 0.5, 0.15, 0.068], [0.075, 0.41, 0.13, 0.05], [0.082, 0.335, 0.105, 0.036], [0.078, 0.22, 0.118, 0.025], [0.076, 0.135, 0.122, 0.0235], [0.076, 0.07, 0.13, 0.0205], [0.076, 0.03, 0.15, 0.026], [0.076, 0.026, 0.17, 0.022]] },
  { k: 0.045, limb: [-0.8, 0.48, 0, -0.24], pts: [[0.05, 0.5, -0.25, 0.08], [0.074, 0.42, -0.225, 0.068], [0.084, 0.335, -0.195, 0.045], [0.08, 0.255, -0.262, 0.029], [0.077, 0.19, -0.32, 0.0245], [0.076, 0.1, -0.312, 0.0205], [0.076, 0.048, -0.303, 0.021], [0.076, 0.03, -0.285, 0.026], [0.076, 0.026, -0.264, 0.022]] },
  { k: 0.03, limb: [(x, y) => Math.max(0, y - 0.55) * 0.4, -2], pts: [[0, 0.535, -0.335, 0.03], [0, 0.6, -0.41, 0.033], [0, 0.69, -0.44, 0.037], [0, 0.765, -0.395, 0.036], [0, 0.775, -0.32, 0.027], [0, 0.735, -0.28, 0.01]] },
]);
/** Soft blotches, the same every time. */
const blot = (x, y, z) => Math.sin(x * 23 + z * 11 + 1.3) * Math.sin(y * 19 - z * 7) + 0.5 * Math.sin(z * 31 + y * 13 + x * 17);
const DOGS = [
  { coat: '#b9793a', pale: '#f3e8d2', dark: '#8a5226', eye: '#8a4f1c' },
  { coat: '#2e2622', pale: '#bd7f42', dark: '#1d1816', eye: '#9a5a1e' },
  { coat: '#efe6d6', pale: '#fbf7ee', dark: '#a3622c', eye: '#7a4416' },
];
function dogCoat(i) {
  const D = DOGS[i], C = [tone(D.coat, 1), tone(D.pale, 1), tone(D.dark, 1)], mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  return (p, n) => {
    const [x, y, z] = p, w = blot(x, y, z) * 0.014, ax = Math.abs(x), head = z > 0.3 && y > 0.6, tail = z < -0.22 && y > (z < -0.35 ? 0.54 : 0.6);
    let c = C[0];
    if (i === 2) { // White, with brown patches: over one eye, on the back, at the root of the tail.
      const spot = (X, Y, Z, r) => step(r + 0.012, r - 0.012, Math.hypot(x - X, (y - Y) * 0.9, z - Z) + w * 1.6);
      c = mix(c, C[2], Math.max(spot(0.06, 0.75, 0.37, 0.07), spot(-0.07, 0.8, 0.31, 0.045), spot(0.06, 0.57, -0.04, 0.12), spot(-0.09, 0.52, -0.24, 0.1), tail ? step(0.71, 0.68, y + w) : 0));
    } else {
      // Darker along the back, pale underneath, on the throat, the socks and the tip of the tail.
      c = mix(c, C[2], step(0.52, 0.6, y + w) * step(0.1, 0.8, n[1]) * (head ? 0.4 : 0.85));
      const chest = z > 0.05 && y < 0.7 ? step(-0.1, 0.45, n[2] - (head ? n[1] : 0)) * step(0.075, 0.04, ax + w) : 0, belly = step(-0.35, -0.75, n[1]) * (y > 0.33 ? 1 : 0), sock = step(i ? 0.24 : 0.12, i ? 0.17 : 0.08, y + w);
      c = mix(c, C[1], Math.max(chest, belly, sock, tail && y > 0.7 ? step(-0.36, -0.32, z + w * 0.5) : 0));
    }
    if (head) {
      const side = step(0.415, 0.445, z + w - (y - 0.7) * 0.5);
      if (i === 0) c = mix(c, C[1], Math.max(side * step(0.735, 0.715, y), step(-0.2, -0.6, n[1])));
      if (i === 1) c = mix(c, C[1], Math.max(side * step(0.012, 0.022, ax), step(0.7, 0.68, y), step(0.014, 0.009, Math.hypot(ax - 0.03, y - 0.775, z - 0.405)))); // Two tan spots for eyebrows.
    }
    return c.map((v) => Math.min(1, v * (1 + 2.6 * w)));
  };
}
export function dog(i = 0, q = 1) {
  i %= 3; const c = new Clay(q), D = DOGS[i], paint = dogCoat(i), col = i === 2 ? D.coat : D.dark; c.as('cloth');
  if (!c.mid) DOG.rough(c, paint); else DOG.into(c, c.hi ? 0.012 : 0.021, paint);
  // Ears: thick at the root, cupped towards the front.
  for (const s of [-1, 1]) {
    const flop = i === 1 && s < 0, tint = i === 2 && s > 0 ? D.dark : col, R = flop ? [[0.043, 0.765, 0.342, 0.036, 0.016], [0.056, 0.81, 0.34, 0.034, 0.012], [0.068, 0.84, 0.352, 0.028, 0.009], [0.077, 0.835, 0.382, 0.02, 0.007], [0.08, 0.812, 0.4, 0.006, 0.004]] : [[0.043, 0.765, 0.342, 0.037, 0.017], [0.053, 0.81, 0.34, 0.035, 0.012], [0.063, 0.85, 0.341, 0.024, 0.008], [0.071, 0.887, 0.346, 0.005, 0.004]];
    c.as('cloth').tube(R.map(([x, y, z, a, b]) => [s * x, y, z, a, b]), tint, { seg: 16, sub: 6, ref: [0, 0, -1] });
    if (c.mid && !flop) c.as('skin').tube(R.map(([x, y, z, a, b], k) => [s * (x + 0.001), y + (k ? -0.006 : 0.012), z + b * 0.55, a * 0.66, b * 0.62]), '#c08474', { seg: 12, sub: 5, ref: [0, 0, -1] });
  }
  // Nose, eyes with dark rims, tongue out.
  c.as('dark').ball(0, 0.712, 0.556, 0.0185, 0.0145, 0.014, '#17110f', { seg: 16 });
  if (!c.mid) return c.geometry();
  if (c.hi) for (const s of [-1, 1]) c.ball(s * 0.0085, 0.71, 0.568, 0.0045, 0.0035, 0.003, '#000000', { seg: 8 });
  const e = DOG.on([0.04, 0.742, 0.435]), [ex, ey, ez] = e.p, n = e.n;
  for (const s of [-1, 1]) {
    c.as('dark').ball(s * (ex - n[0] * 0.006), ey - n[1] * 0.006, ez - n[2] * 0.006, 0.0155, 0.0132, 0.0155, '#130d0b', { seg: 16 });
    c.ball(s * (ex - n[0] * 0.0018), ey - n[1] * 0.0018, ez - n[2] * 0.0018, 0.0122, 0.011, 0.0122, (X, Y, Z) => tone(X * s * n[0] + Y * n[1] + Z * n[2] > 0.83 ? '#0a0605' : D.eye, 1), { seg: 22 });
    if (c.hi) c.as('lamp').ball(s * (ex + n[0] * 0.006), ey + 0.0045, ez + n[2] * 0.0075, 0.0022, 0.0022, 0.0022, '#ffffff', { seg: 6 });
  }
  c.as('skin').tube([[0, 0.668, 0.43, 0.018, 0.008], [0, 0.655, 0.47, 0.016, 0.005], [0.002, 0.648, 0.51, 0.0165, 0.0045], [0.006, 0.622, 0.535, 0.017, 0.004], [0.008, 0.592, 0.538, 0.013, 0.0035]], '#e2707f', { seg: 12, sub: 5 });
  // Dark lips, from the nose back to the corner of the mouth.
  for (const s of [-1, 1]) c.as('skin').tube([0.545, 0.52, 0.49, 0.46, 0.43, 0.408].map((z, k) => [...DOG.on([s * (0.024 + k * 0.004), [0.68, 0.674, 0.673, 0.676, 0.684, 0.693][k], z]).p, k === 5 ? 0.001 : 0.0034]), '#241a17', { seg: 7, sub: 3 });
  if (c.hi) {
    for (const s of [-1, 1]) c.as('plastic').tube([[s * 0.017, 0.672, 0.528, 0.0038], [s * 0.017, 0.655, 0.53, 0.0008]], '#fffdf4', { seg: 7, sub: 2 });
    // Four toes and claws on every paw.
    for (const [s, f] of flip) { const [amp, piv, knee, pz] = DOG.parts[f > 0 ? 6 : 7].limb, z = f > 0 ? 0.178 : -0.256; c.swing(s * amp, piv, knee, pz, () => { for (let k = 0; k < 4; k++) { const o = (k - 1.5) * 0.0125, x = s * 0.076 + o, Z = z - Math.abs(k - 1.5) * 0.006; c.as('cloth').ball(x, 0.017, Z, 0.0078, 0.0145, 0.018, (X, Y, Q) => paint([x, 0.02, Z], [X, Math.max(0, Y), Q]), { seg: 10 }); c.as('plastic').tube([[x, 0.014, Z + 0.014, 0.0032], [x, 0.007, Z + 0.026, 0.0012]], '#2a211d', { seg: 6, sub: 2 }); } }); }
  }
  if (i === 1) { c.as('cloth').tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * 6.28319, p = DOG.on([Math.sin(a) * 0.12, 0.625 + Math.cos(a) * 0.075, 0.262 - Math.cos(a) * 0.075]).p; return [...p, 0.006, 0.01]; }), '#d6331f', { seg: 8, sub: 4, cap: false }); }
  return c.geometry();
}

/** The wedding horse, dressed; its saddle is at y = 1.62. */
export function horse(c) {
  const C = '#f6f3ec', S = '#ddd6c9', M = '#d5ccba', red = '#c2255c', gold = '#ffc83d';
  c.as('skin').tube([[0, 1.3, -0.82, 0.15, 0.17], [0, 1.32, -0.68, 0.265, 0.27], [0, 1.27, -0.4, 0.29, 0.3], [0, 1.22, -0.05, 0.295, 0.31], [0, 1.25, 0.3, 0.27, 0.32], [0, 1.32, 0.56, 0.215, 0.3], [0, 1.47, 0.74, 0.15, 0.245], [0, 1.7, 0.88, 0.112, 0.19], [0, 1.93, 0.98, 0.092, 0.142], [0, 2.07, 1.05, 0.08, 0.105]], (u, v) => (v > 0.62 && v < 0.88 && u < 0.6 ? S : C), { seg: 36, sub: 6 });
  for (const s of [-1, 1]) c.ball(s * 0.19, 1.22, -0.62, 0.14, 0.27, 0.22, C, { seg: 18 }).ball(s * 0.19, 1.2, 0.46, 0.12, 0.25, 0.17, C, { seg: 18 });
  c.ball(0, 1.22, 0.7, 0.17, 0.17, 0.12, C, { seg: 18 });
  // The head: deep cheeks, long straight nose, soft muzzle.
  c.tube([[0, 2.13, 1.0, 0.07, 0.075], [0, 2.12, 1.1, 0.092, 0.118], [0, 2.045, 1.21, 0.084, 0.115], [0, 1.93, 1.34, 0.058, 0.076], [0, 1.83, 1.45, 0.052, 0.062], [0, 1.785, 1.495, 0.053, 0.054]], (u) => (u > 0.83 ? '#c9b3a8' : C), { seg: 26, sub: 7 });
  for (const s of [-1, 1]) { c.ball(s * 0.055, 2.03, 1.13, 0.042, 0.09, 0.085, C, { seg: 14 }); if (c.mid) c.as('dark').ball(s * 0.036, 1.82, 1.518, 0.012, 0.018, 0.012, '#5a3d38', { seg: 8 }).as('skin'); ear(c, s, [0.05, 2.19, 1.03], [0.03, 0.16, 0.025], 0.042, C, '#dcb0a6', 0.4); }
  eye(c, 0.082, 2.105, 1.2, 0.023);
  if (c.hi) c.as('skin').tube([[-0.04, 1.762, 1.5, 0.004], [0, 1.752, 1.525, 0.004], [0.04, 1.762, 1.5, 0.004]], '#7a5a52', { seg: 5, sub: 3 });
  // Mane, forelock and tail in locks.
  c.as('cloth');
  const n = c.hi ? 17 : c.mid ? 9 : 4;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), z = 0.62 + t * 0.4, y = 1.66 + t * 0.5, w = c.hi ? 0.03 : c.mid ? 0.05 : 0.09; c.tube([[0.0, y, z - 0.02, w * 0.7, w], [0.085, y - 0.03, z - 0.03, w * 0.6, w * 1.1], [0.125 + 0.012 * Math.sin(i * 2), y - 0.17, z + 0.01, w * 0.4, w], [0.13, y - 0.29 - 0.03 * Math.sin(i * 3), z + 0.02, 0.004, 0.006]], i % 2 ? M : tone(M, 0.93), { seg: 9, sub: 4 }); }
  c.tube([[0, 2.2, 1.06, 0.035], [0.012, 2.17, 1.17, 0.03], [0.005, 2.08, 1.245, 0.006]], M, { seg: 10, sub: 4 });
  for (let i = 0; i < (c.mid ? 7 : 2); i++) { const a = (i - 3) * 0.02; c.tube([[a * 0.4, 1.42, -0.84, 0.03], [a, 1.36, -0.98, 0.045], [a * 1.6, 1.0, -1.05, 0.05], [a * 1.7, 0.6, -1.0 - (i % 2) * 0.03, 0.035], [a, 0.42 + (i % 3) * 0.05, -0.97, 0.005]], i % 2 ? M : tone(M, 0.92), { seg: 9, sub: 4 }); }
  flip.forEach(([s, f]) => leg(c, s, f, 0.165, f > 0 ? 0.5 : -0.64, f > 0 ? [[1.12, 0, 0.13], [0.88, 0, 0.09], [0.66, 0.008, 0.057], [0.57, 0.012, 0.06], [0.36, 0, 0.038], [0.17, 0.0, 0.044], [0.09, 0.035, 0.044]] : [[1.16, 0.03, 0.18], [0.92, 0.03, 0.12], [0.68, -0.06, 0.063], [0.58, -0.075, 0.06], [0.36, -0.035, 0.04], [0.17, -0.02, 0.046], [0.09, 0.015, 0.044]], C, { hoof: '#4a4038', hoofR: 0.066, amp: 0.4 }));
  c.as('cloth'); flip.forEach(([s, f]) => c.swing(s * f * 0.4, f > 0 ? 1.12 : 1.16, f > 0 ? 0.57 : 0, f > 0 ? 0.5 : -0.64, () => { const z = f > 0 ? 0.5 : -0.665; c.ring(s * 0.165, 0.24, z, 0.05, 0.02, red, { seg: 18, tube: 7 }); if (c.hi) for (let k = 0; k < 8; k++) { const a = k * 0.785; c.as('gold').ball(s * 0.165 + Math.cos(a) * 0.066, 0.215, z + Math.sin(a) * 0.066, 0.014, 0.014, 0.014, gold, { seg: 6 }); } c.as('cloth'); }));
  // Bridle, plume, breast collar and the big gold-edged cloth.
  const strap = (p, r = 0.012) => c.as('cloth').tube(p.map((v) => [...v, r, r * 0.6]), red, { seg: 8, sub: 4 });
  if (c.mid) { strap([[-0.075, 1.99, 1.32], [0, 2.045, 1.36], [0.075, 1.99, 1.32], [0.06, 1.88, 1.25], [0, 1.85, 1.22], [-0.06, 1.88, 1.25], [-0.075, 1.99, 1.32]]); for (const s of [-1, 1]) { strap([[s * 0.075, 1.99, 1.32], [s * 0.098, 2.06, 1.17], [s * 0.075, 2.2, 1.0]]); c.as('gold').ball(s * 0.082, 1.98, 1.315, 0.02, 0.02, 0.02, gold, { seg: 10 }); strap([[s * 0.08, 1.9, 1.3], [s * 0.18, 1.75, 0.75], [s * 0.12, 1.79, 0.22]], 0.01); } c.as('gold').ball(0, 2.16, 1.21, 0.03, 0.04, 0.016, gold, { seg: 14 }); }
  c.as('cloth').tube([[0, 2.2, 1.09, 0.02], [0, 2.36, 1.12, 0.042], [0, 2.5, 1.08, 0.045], [0, 2.6, 1.0, 0.008]], (u) => (u > 0.55 ? gold : red), { seg: 14, sub: 5 });
  const N = c.hi ? 30 : c.mid ? 16 : 7; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283, k = c.hi ? 1 : c.mid ? 1.5 : 2.6; c.ball(Math.cos(a) * 0.23, 1.46 + Math.sin(a) * 0.3, 0.7 - Math.sin(a) * 0.16, 0.034 * k, 0.034 * k, 0.034 * k, ['#ff922b', gold, '#ff922b', '#fffdf4'][i % 4], { seg: 8 }); }
  c.as('cloth').sheet(c.seg(24, 6), c.seg(44, 10), (u, v) => { const a = (v - 0.5) * 4.1, z = -0.66 + u * 0.98, k = Math.max(0, Math.abs(a) - 1.45), r = 0.345 + k * 0.03 + Math.sin(u * 30) * 0.007 * k; return [Math.sin(Math.max(-1.57, Math.min(1.57, a))) * r, 1.24 + (Math.abs(a) < 1.57 ? Math.cos(a) * 0.35 : -(Math.abs(a) - 1.57) * 0.62), z]; }, (u, v) => { const e = Math.min(u, 1 - u) * 0.98, f = Math.min(v, 1 - v) * 2; return e < 0.06 || f < 0.07 ? gold : e < 0.09 || f < 0.1 ? '#7a1238' : Math.sin(u * 27) * Math.sin(v * 44) > 0.72 ? gold : red; }, { out: [0, 1, 0] });
  if (c.hi) for (const s of [-1, 1]) for (let i = 0; i < 20; i++) c.as('gold').tube([[s * 0.355, 0.955, -0.65 + i * 0.05, 0.007], [s * 0.36, 0.885, -0.65 + i * 0.05, 0.011], [s * 0.36, 0.87, -0.65 + i * 0.05, 0.003]], gold, { seg: 6, sub: 1 });
  c.as('cloth').ball(0, 1.58, -0.08, 0.24, 0.085, 0.32, '#7a1238', { seg: 22 }).tube([[-0.16, 1.62, 0.2, 0.03], [0, 1.72, 0.25, 0.035], [0.16, 1.62, 0.2, 0.03]], gold, { seg: 10, sub: 4 }).tube([[-0.19, 1.62, -0.36, 0.03], [0, 1.74, -0.42, 0.04], [0.19, 1.62, -0.36, 0.03]], gold, { seg: 10, sub: 4 });
  if (c.mid) for (const s of [-1, 1]) c.as('chrome').ring(s * 0.37, 1.02, 0.02, 0.06, 0.009, '#d5dbe0', { axis: 'x', seg: 18, tube: 6 });
}
