// What the truck carries. Everything is built round the middle of the load bed, floor at y = 0, and faces backwards, to the camera.
import * as THREE from 'three';
import { Clay, clayMat, folkMat } from './clay.js';
import { tone } from './body.js';
import { goat } from './beasts.js';
import { Cache } from './shapes.js';
import { FREIGHT, LOOSE, cream } from './freight.js';

const FLOWER = ['#ff922b', '#ffd43b', '#ff922b', '#fffdf4'];
const string = (c, f, n, r, cols = FLOWER) => { for (let i = 0; i < n; i++) c.ball(...f(i / (n - 1)), r, r, r, cols[i % cols.length], { seg: 8 }); };
/** A steel cooking pot with a rolled rim and riveted handles. */
function patila(c, x, z, r, h) {
  c.as('chrome').turn(x, z, [[r * 0.2, 0.004], [r * 0.84, 0.004], [r * 0.95, 0.05], [r, h * 0.35], [r * 0.985, h * 0.8], [r * 0.95, h * 0.9], [r * 0.955, h * 0.94], [r * 1.07, h * 0.985]], (u) => (u < 0.42 ? '#b9b4ae' : '#dfe5e9'), { seg: 60 });
  c.turn(x, z, [[r * 1.07, h * 0.985], [r * 1.075, h], [r * 0.99, h], [r * 0.93, h * 0.92], [r * 0.93, h * 0.3]], '#e8edf0', { seg: 60 });
  for (const s of [-1, 1]) { c.as('metal').tube([[x + s * r * 0.98, h * 0.72, z - 0.11, 0.016], [x + s * (r + 0.085), h * 0.76, z - 0.09, 0.016], [x + s * (r + 0.085), h * 0.76, z + 0.09, 0.016], [x + s * r * 0.98, h * 0.72, z + 0.11, 0.016]], '#aab2b8', { seg: 10, sub: 5 }); for (const e of [-1, 1]) c.ball(x + s * r * 0.995, h * 0.72, z + e * 0.11, 0.02, 0.028, 0.028, '#c2c9ce', { seg: 10 }); }
}
/** Seated Ganpati, facing +z. */
function ganpati(c) {
  const B = '#f4a27c', P = '#f7b896', gold = '#ffc62e', dh = '#ffd21f';
  c.as('paint').ball(0, 0.46, 0.02, 0.36, 0.37, 0.32, B, { seg: 34 }).ball(0, 0.76, -0.03, 0.31, 0.2, 0.22, B, { seg: 28 });
  for (const s of [-1, 1]) c.ball(s * 0.27, 0.8, -0.02, 0.12, 0.12, 0.12, B, { seg: 18 });
  if (c.hi) c.ball(0, 0.42, 0.338, 0.016, 0.022, 0.008, '#b8623f', { seg: 10 });
  // Silk dhoti: his right leg folded, the left one down.
  c.as('cloth').ball(0, 0.2, 0, 0.42, 0.16, 0.33, dh, { seg: 30 });
  c.tube([[-0.2, 0.2, 0.05, 0.15], [-0.52, 0.17, 0.17, 0.145], [-0.5, 0.13, 0.32, 0.1], [-0.18, 0.11, 0.41, 0.075]], (u) => (u > 0.84 ? '#c2255c' : dh), { seg: 24, sub: 7 });
  c.tube([[0.2, 0.2, 0.08, 0.15], [0.4, 0.23, 0.42, 0.14], [0.36, 0.08, 0.6, 0.105], [0.33, -0.12, 0.62, 0.085]], (u) => (u > 0.86 ? '#c2255c' : dh), { seg: 24, sub: 7 });
  c.cloth([[0.03, 0.26, 0.31], [0.05, 0.12, 0.4], [0.05, -0.06, 0.43], [0.05, -0.17, 0.42]], [[0.05, 0, 0], [0.08, 0, 0], [0.1, 0, 0], [0.11, 0, 0]], '#c2255c', { nu: 16, nv: 26, fold: 0.014, folds: 4, edge: gold });
  // Feet with anklets.
  c.as('paint').tube([[-0.18, 0.11, 0.42, 0.055, 0.045], [-0.06, 0.1, 0.45, 0.06, 0.038], [0.05, 0.1, 0.46, 0.045, 0.025]], P, { seg: 16, sub: 5 }).tube([[0.33, -0.16, 0.61, 0.052, 0.05], [0.33, -0.2, 0.72, 0.062, 0.04], [0.335, -0.215, 0.81, 0.05, 0.025]], P, { seg: 16, sub: 5 });
  c.as('gold').ring(0.33, -0.12, 0.62, 0.083, 0.016, gold, { seg: 26 }); if (c.hi) for (let k = 0; k < 5; k++) c.as('paint').ball(0.297 + k * 0.018, -0.222, 0.832 - Math.abs(k - 1) * 0.008, 0.011, 0.011, 0.016, P, { seg: 8 });
  // Four arms.
  const armlet = (p, q, r) => c.as('gold').tube([[...p, r], [...q, r]], gold, { seg: 22, sub: 1, cap: 0.25 });
  const limb = (pts) => c.as('paint').tube(pts, B, { seg: 20, sub: 6 });
  const palm = (x, y, z, h, pitch, red) => c.in(x, y, z, h, () => { c.as('paint').box(0, -0.055, 0, 0.105, 0.11, 0.045, P, { r: 0.021 }); for (let k = 0; k < 4; k++) c.tube([[-0.039 + k * 0.026, 0.045, 0, 0.0155], [-0.04 + k * 0.027, 0.115 + (k === 1 || k === 2 ? 0.015 : 0), 0.004, 0.012]], P, { seg: 10, sub: 2 }); c.tube([[0.045, -0.02, 0.005, 0.016], [0.08, 0.03, 0.012, 0.015], [0.085, 0.06, 0.012, 0.012]], P, { seg: 10, sub: 3 }); if (red) c.as('cloth').ball(0, 0.0, 0.022, 0.026, 0.026, 0.005, '#d6245f', { seg: 16 }); }, { pitch });
  // Blessing with the right hand, a modak in the left, above them the axe and the noose.
  limb([[-0.3, 0.8, 0, 0.1], [-0.5, 0.58, 0.13, 0.082], [-0.45, 0.72, 0.33, 0.05]]); palm(-0.445, 0.8, 0.355, 0, -0.1, true); armlet([-0.405, 0.695, 0.06], [-0.42, 0.675, 0.07], 0.1); armlet([-0.458, 0.69, 0.3], [-0.452, 0.715, 0.32], 0.06);
  limb([[0.3, 0.8, 0, 0.1], [0.5, 0.57, 0.12, 0.082], [0.36, 0.55, 0.36, 0.05]]); palm(0.31, 0.545, 0.42, 0.4, 1.35, false); armlet([0.405, 0.69, 0.055], [0.42, 0.67, 0.065], 0.1); armlet([0.39, 0.555, 0.31], [0.375, 0.553, 0.335], 0.061);
  const modak = (x, y, z, k = 1) => c.as('clay').in(x, y, z, 0, () => c.turn(0, 0, [[0.02, 0], [0.058, 0.015], [0.06, 0.04], [0.035, 0.075], [0.008, 0.105]], '#fff3d9', { seg: 30, wave: (a, h) => 1 + 0.07 * Math.sin(a * 11) * (h > 0.01) }), { s: k });
  modak(0.29, 0.57, 0.46);
  for (const s of [-1, 1]) { limb([[s * 0.27, 0.86, -0.09, 0.09], [s * 0.55, 0.88, -0.1, 0.07], [s * 0.62, 1.1, -0.02, 0.046]]); palm(s * 0.625, 1.15, -0.01, 0, 0, false); armlet([s * 0.44, 0.875, -0.1], [s * 0.465, 0.876, -0.1], 0.088); armlet([s * 0.608, 1.055, -0.036], [s * 0.614, 1.078, -0.028], 0.056); }
  c.as('gold').tube([[-0.63, 1.0, 0.03, 0.014], [-0.63, 1.42, 0.03, 0.014]], gold, { seg: 12, sub: 1 }).sheet(4, c.seg(12, 5), (u, v) => { const a = (v - 0.5) * 1.9; return [-0.632 - Math.cos(a) * 0.14 * u, 1.36 + Math.sin(a) * 0.105 * (0.4 + 0.6 * u), 0.03 + 0.012 * (1 - u)]; }, '#e9eef1', { out: [0, 0, 1] });
  c.ring(0.63, 1.31, 0.03, 0.075, 0.013, gold, { axis: 'z', seg: 28 }).tube([[0.63, 1.24, 0.03, 0.013], [0.64, 1.08, 0.05, 0.013], [0.66, 0.99, 0.03, 0.006]], gold, { seg: 10, sub: 4 });
  // The head of an elephant.
  const y = 1.12, skin = () => B;
  c.as('paint').sheet(c.seg(30, 8), c.seg(40, 10), (u, v) => {
    const a = u * Math.PI, b = v * 6.28319, X = Math.sin(a) * Math.sin(b), Y = Math.cos(a), Z = Math.sin(a) * Math.cos(b), up = Math.max(0, Y), dn = Math.max(0, -Y);
    return [X * 0.235 * (1 + 0.1 * up - 0.24 * dn), y + Y * 0.235 + 0.028 * up * Math.min(1, Math.abs(X) * 3.2), 0.05 + Z * (Z > 0 ? 0.215 - 0.03 * up : 0.19)];
  }, skin, { loop: true });
  for (const s of [-1, 1]) {
    c.ball(s * 0.085, y - 0.085, 0.175, 0.08, 0.085, 0.075, B, { seg: 18 }); // cheeks
    // Fan ears, pink inside.
    c.sheet(c.seg(14, 5), c.seg(26, 8), (u, v) => { const a = -1.95 + v * 3.75, r = u * (0.265 + 0.035 * Math.sin(a * 2.2 + 0.6) + 0.008 * Math.sin(a * 11)), k = Math.cos(a); return [s * (0.19 + Math.max(-0.05, k * r * 1.0)), y + 0.02 + Math.sin(a) * r * 1.06, 0.03 - 0.055 * u * u + 0.05 * Math.sin(u * 3.14) * k]; }, (u) => (u > 0.86 ? tone(B, 0.95) : u < 0.7 ? '#f98f8a' : P), { out: [0, 0, 1] });
    c.as('gold').ball(s * 0.33, y - 0.235, 0.0, 0.026, 0.026, 0.026, gold, { seg: 12 }).ball(s * 0.33, y - 0.285, 0.0, 0.034, 0.026, 0.034, gold, { seg: 14 }).ball(s * 0.33, y - 0.32, 0.0, 0.012, 0.016, 0.012, '#e03131', { seg: 10 }).as('paint');
    // Eyes: large, long and kind.
    const ex = s * 0.098, ey = y + 0.028, ez = 0.237;
    c.in(ex, ey, ez, s * 0.42, () => {
      c.as('plastic').ball(0, 0, 0, 0.044, 0.024, 0.014, '#fffdf8', { seg: 20 }).as('dark').ball(-s * 0.004, 0, 0.0085, 0.0175, 0.0195, 0.0085, '#3a1a0c', { seg: 16 }).ball(-s * 0.004, 0, 0.0145, 0.009, 0.0105, 0.004, '#070403', { seg: 12 }).as('lamp').ball(0.002, 0.008, 0.018, 0.0042, 0.0042, 0.002, '#ffffff', { seg: 8 });
      c.as('plastic').tube([[-s * 0.046, -0.004, 0.003, 0.0032], [-s * 0.018, 0.0225, 0.009, 0.0062], [s * 0.022, 0.0215, 0.008, 0.0062], [s * 0.056, -0.001, -0.004, 0.0028]], '#1a0d08', { seg: 8, sub: 5 }).tube([[-s * 0.044, -0.005, 0.003, 0.0025], [0, -0.0255, 0.007, 0.0035], [s * 0.05, -0.004, -0.002, 0.0025]], '#1a0d08', { seg: 7, sub: 5 });
      c.tube([[-s * 0.05, 0.05, 0.0, 0.004], [-s * 0.008, 0.07, 0.004, 0.0075], [s * 0.062, 0.048, -0.014, 0.003]], '#1a0d08', { seg: 8, sub: 5 });
    });
  }
  // The trunk curls to his left, towards the modak.
  const T = [[0, y - 0.03, 0.2, 0.098], [0, y - 0.13, 0.285, 0.088], [-0.012, y - 0.27, 0.355, 0.074], [0.0, y - 0.41, 0.385, 0.06], [0.06, y - 0.515, 0.4, 0.049], [0.145, y - 0.535, 0.415, 0.04], [0.2, y - 0.48, 0.42, 0.032], [0.19, y - 0.43, 0.42, 0.026]];
  c.as('paint').tube(T, (u) => (u > 0.3 && Math.sin(u * 105) > 0.8 ? tone(B, 0.86) : B), { seg: 26, sub: 9 });
  if (c.hi) c.ball(0.186, y - 0.412, 0.42, 0.014, 0.008, 0.014, '#a85645', { seg: 10 });
  // One long tusk, one broken.
  c.as('plastic').tube([[-0.075, y - 0.14, 0.24, 0.026], [-0.125, y - 0.185, 0.33, 0.023], [-0.14, y - 0.16, 0.415, 0.005]], '#fffaf0', { seg: 14, sub: 5 }).tube([[0.075, y - 0.14, 0.24, 0.026], [0.118, y - 0.175, 0.305, 0.024]], '#fffaf0', { seg: 14, sub: 3, cap: 0.15 }); c.as('gold').tube([[-0.113, y - 0.175, 0.307, 0.028], [-0.118, y - 0.18, 0.318, 0.028]], gold, { seg: 16, sub: 1, cap: 0.2 }).tube([[0.115, y - 0.172, 0.3, 0.028], [0.12, y - 0.177, 0.311, 0.028]], gold, { seg: 16, sub: 1, cap: 0.2 });
  if (c.mid) c.as('plastic').tube([[-0.07, y - 0.185, 0.235, 0.007], [-0.03, y - 0.222, 0.275, 0.009], [0.03, y - 0.222, 0.275, 0.009], [0.07, y - 0.185, 0.235, 0.007]], '#c2404a', { seg: 9, sub: 4 });
  // Gandha on the forehead.
  if (c.mid) { c.as('cloth'); for (const s of [-1, 1]) c.tube([[s * 0.03, y + 0.17, 0.205, 0.0075], [s * 0.026, y + 0.1, 0.245, 0.0075], [s * 0.004, y + 0.05, 0.268, 0.007]], '#fffdf4', { seg: 8, sub: 4 }); c.tube([[0, y + 0.165, 0.213, 0.0085], [0, y + 0.075, 0.264, 0.0085]], '#d6245f', { seg: 8, sub: 3 }); }
  // Crown: three tiers, jewels, and a sun behind it.
  c.as('gold').turn(0, 0.03, [[0.222, y + 0.15], [0.236, y + 0.165], [0.236, y + 0.205], [0.215, y + 0.215], [0.215, y + 0.215], [0.205, y + 0.29], [0.222, y + 0.305], [0.205, y + 0.325], [0.205, y + 0.325], [0.165, y + 0.4], [0.178, y + 0.415], [0.155, y + 0.435], [0.155, y + 0.435], [0.1, y + 0.52], [0.045, y + 0.56], [0.062, y + 0.59], [0.03, y + 0.62], [0.002, y + 0.7]], gold, { seg: 56 });
  if (c.mid) for (const [n, r, h, k] of [[c.hi ? 22 : 12, 0.236, 0.185, 0.017], [c.hi ? 16 : 8, 0.212, 0.255, 0.021], [c.hi ? 12 : 6, 0.186, 0.365, 0.019]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; c.as('dark').ball(Math.sin(a) * r, y + h, 0.03 + Math.cos(a) * r, k, k * 1.15, k, ['#d6245f', '#0b7a53', '#1d57c9', '#d6245f'][i % 4], { seg: 10 }); }
  c.as('gold').sheet(c.seg(9, 3), c.seg(96, 20), (u, v) => { const a = v * 6.283, r = 0.16 + u * (0.27 + 0.045 * Math.abs(Math.sin(a * 12))); return [Math.sin(a) * r, y + 0.13 + Math.cos(a) * r, -0.115 - 0.02 * Math.sin(u * 3.1)]; }, (u, v) => (u > 0.86 ? gold : Math.floor(v * 24) % 2 ? '#e0651c' : '#ffb21f'), { loop: true, out: [0, 0, 1] }).ring(0, y + 0.13, -0.1, 0.375, 0.014, gold, { axis: 'z', seg: 60 });
  if (c.hi) for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; c.as('dark').ball(Math.sin(a) * 0.375, y + 0.13 + Math.cos(a) * 0.375, -0.083, 0.014, 0.014, 0.008, k % 2 ? '#d6245f' : '#0b7a53', { seg: 8 }); }
  // Necklaces, sacred thread, belt, and a thick garland.
  const chain = (r, dip, z, k, col) => c.as('gold').tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [Math.cos(a) * r, 0.88 - Math.sin(a) * dip, 0.08 + Math.sin(a) ** 0.7 * z, k]; }), col, { seg: 9, sub: 4 });
  chain(0.17, 0.12, 0.17, 0.014, gold); chain(0.21, 0.2, 0.21, 0.011, gold); c.as('dark').ball(0, 0.675, 0.305, 0.03, 0.036, 0.016, '#d6245f', { seg: 16 }).as('gold').ring(0, 0.675, 0.303, 0.036, 0.008, gold, { axis: 'z', seg: 22 });
  c.as('cloth').tube([[0.2, 0.87, 0.1, 0.007], [0.1, 0.68, 0.27, 0.007], [-0.08, 0.45, 0.345, 0.007], [-0.26, 0.28, 0.24, 0.007]], '#fffdf4', { seg: 7, sub: 6 }).as('gold').ring(0, 0.27, 0.02, 0.345, 0.02, gold, { seg: 50 });
  c.as('cloth'); string(c, (t) => { const a = t * Math.PI, d = Math.sin(a); return [Math.cos(a) * 0.29, 0.86 - d * 0.42, 0.06 + d ** 0.6 * 0.3]; }, c.hi ? 34 : 15, c.hi ? 0.031 : 0.045, ['#c2255c', '#fffdf4', '#ff922b', '#ffd43b']);
  return modak;
}

const DRAW = {
  misal(c) {
    patila(c, 0, 0.35, 0.62, 0.8); patila(c, -0.48, -0.62, 0.36, 0.5); patila(c, 0.5, -0.62, 0.36, 0.5);
    c.as('plastic').turn(-0.48, -0.62, [[0.334, 0.43], [0.001, 0.432]], '#f2b04a', { seg: 34 }).turn(0.5, -0.62, [[0.334, 0.43], [0.001, 0.432]], '#8a1c0c', { seg: 34 });
    // Farsan and onions in the small pots, lemons between them.
    for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 0.31 * Math.sqrt(i / 70); c.as('clay').tube([[-0.48 + Math.cos(a) * r, 0.445 + (i % 4) * 0.012, -0.62 + Math.sin(a) * r, 0.008], [-0.48 + Math.cos(a) * r + Math.sin(i) * 0.05, 0.452 + (i % 4) * 0.012, -0.62 + Math.sin(a) * r + Math.cos(i) * 0.05, 0.008]], i % 5 ? '#ffbe3d' : '#e8891c', { seg: 5, sub: 1 }); }
    c.as('plastic'); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.24 * Math.sqrt(i / 14); c.ball(0.5 + Math.cos(a) * r, 0.44, -0.62 + Math.sin(a) * r, 0.045, 0.016, 0.03, i % 3 ? '#e8590c' : '#ffd43b', { seg: 8 }); }
    // Trays of pav.
    c.as('old').box(0, 0, -1.4, 1.62, 0.1, 0.72, '#a9764a', { r: 0.02 }); for (const s of [-1, 1]) c.box(s * 0.8, 0.02, -1.4, 0.04, 0.22, 0.74, '#8a5a34', { r: 0.012 }).box(0, 0.02, -1.4 + s * 0.36, 1.62, 0.22, 0.04, '#8a5a34', { r: 0.012 });
    c.as('clay'); for (let i = 0; i < 24; i++) { const x = -0.65 + (i % 8) * 0.186, z = -1.6 + (i >> 3) * 0.2; c.ball(x, 0.2, z, 0.1, 0.095, 0.108, (X, Y) => (Y > 0.15 ? '#c9782f' : Y > -0.2 ? '#e3a35a' : '#f3d9a8'), { seg: 16 }); }
    for (let i = 0; i < 14; i++) { const x = -0.55 + (i % 7) * 0.186, z = -1.5 + Math.floor(i / 7) * 0.2; c.ball(x, 0.355, z, 0.1, 0.09, 0.106, (X, Y) => (Y > 0.15 ? '#b96a26' : '#e3a35a'), { seg: 16 }); }
    c.art('misal', 0, 0.43, -0.29, 0.52, 0.23, Math.PI);
    for (const s of [-1, 1]) c.as('metal').tube([[s * 0.72, 0.02, 1.2, 0.05], [s * 0.72, 0.42, 1.2, 0.05]], '#c9d0d6', { seg: 16, sub: 1 }); // glasses of taak
    c.as('old').box(0, 0, 1.38, 1.2, 0.34, 0.4, '#1d57c9', { r: 0.03 }); for (let i = 0; i < 9; i++) c.as('plastic').turn(-0.45 + i * 0.112, 1.38, [[0.075, 0.345], [0.085, 0.36], [0.1, 0.42], [0.098, 0.425], [0.08, 0.37]], '#f1f3f5', { seg: 22 });
  },
  idol(c) {
    const red = '#a61e4d', gold = '#ffc62e';
    c.as('paint').box(0, 0, 0.05, 1.72, 0.14, 1.72, red, { r: 0.04, top: '#c2255c' }).box(0, 0.13, 0.08, 1.5, 0.13, 1.46, '#ffb21f', { r: 0.04 }).box(0, 0.25, 0.12, 1.3, 0.27, 1.12, red, { r: 0.07 });
    c.as('gold').box(0, 0.3, 0.12, 1.33, 0.03, 1.15, gold, { r: 0.012 }).box(0, 0.46, 0.12, 1.33, 0.03, 1.15, gold, { r: 0.012 });
    for (let i = 0; i < 9; i++) for (const s of [1]) c.as('gold').ball(-0.56 + i * 0.14, 0.395, 0.12 - s * 0.57, 0.045, 0.05, 0.02, i % 2 ? '#0b7a53' : gold, { seg: 14 });
    c.in(0, 0.52, 0.12, Math.PI, () => {
      c.as('cloth').box(0, 0, -0.02, 1.16, 0.13, 0.9, '#d6245f', { r: 0.06 });
      const modak = ganpati(c);
      // The back of the throne.
      c.as('paint').sheet(c.seg(14, 4), c.seg(40, 10), (u, v) => { const a = (v - 0.5) * 3.4, r = 0.62 * u; return [Math.sin(a) * r * 1.06, 0.5 + Math.cos(a) * r * 1.15 - (1 - Math.cos(a)) * 0.0, -0.3 - 0.05 * u]; }, (u, v) => (u > 0.9 ? gold : Math.sin(v * 60) * Math.sin(u * 24) > 0.6 ? '#d63a6a' : red), { out: [0, 0, 1] });
      // A plate of modaks and the mouse who wants them.
      c.as('chrome').turn(0.6, 0.78, [[0.02, -0.255], [0.15, -0.25], [0.17, -0.23], [0.165, -0.228], [0.13, -0.24], [0.001, -0.242]], '#e8edf0', { seg: 34 });
      for (let i = 0; i < 7; i++) modak(0.6 + (i ? Math.cos(i * 1.047) * 0.085 : 0), i ? -0.238 : -0.19, 0.78 + (i ? Math.sin(i * 1.047) * 0.085 : 0), 0.78);
      c.in(-0.3, -0.255, 0.7, 0.7, () => { const m = '#8b8178'; c.as('cloth').ball(0, 0.075, 0, 0.07, 0.075, 0.11, m, { seg: 18 }).ball(0, 0.12, 0.11, 0.048, 0.048, 0.062, m, { seg: 16 }); for (const s of [-1, 1]) { c.as('skin').ball(s * 0.042, 0.17, 0.09, 0.032, 0.034, 0.008, '#e3a79a', { seg: 14 }).as('dark').ball(s * 0.026, 0.135, 0.16, 0.0085, 0.0085, 0.0085, '#0d0807', { seg: 8 }).as('cloth').tube([[s * 0.035, 0.09, 0.1, 0.013], [s * 0.02, 0.085, 0.165, 0.01]], m, { seg: 8, sub: 2 }); } c.as('skin').ball(0, 0.118, 0.175, 0.009, 0.008, 0.008, '#d6737a', { seg: 8 }).tube([[0, 0.04, -0.1, 0.012], [0.05, 0.02, -0.2, 0.008], [0.14, 0.02, -0.22, 0.004]], '#c79a8f', { seg: 8, sub: 4 }); });
    });
    c.as('cloth'); for (let k = 0; k < 4; k++) string(c, (t) => [-0.76 + k * 0.38 + t * 0.38, 0.25 - Math.sin(t * Math.PI) * 0.1, -0.68], 11, 0.03);
    for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.72]) { // four plantain-leaf corners with lamps
      c.as('gold').turn(x, z, [[0.075, 0.14], [0.03, 0.17], [0.022, 0.3], [0.05, 0.33], [0.075, 0.36], [0.07, 0.365], [0.001, 0.345]], gold, { seg: 24 }).as('lamp').ball(x, 0.4, z, 0.014, 0.036, 0.014, '#ffe066', { seg: 10 });
    }
  },
  crackers(c) {
    const box = (x, y, z, w, h, d, art, col) => { c.as('plastic').box(x, y, z, w, h, d, col, { r: 0.014, top: tone(col, 1.12) }); c.art(art, x, y + h / 2, z - d / 2 - 0.004, w * 0.95, h * 0.92, Math.PI).art(art, x - w / 2 - 0.004, y + h / 2, z, d * 0.95, h * 0.92, -Math.PI / 2).art(art, x + w / 2 + 0.004, y + h / 2, z, d * 0.95, h * 0.92, Math.PI / 2).art(art, x, y + h + 0.004, z, w * 0.95, d * 0.92, Math.PI, { pitch: -Math.PI / 2 }); };
    const A = [['fataka1', '#c92a2a'], ['fataka2', '#5f3dc4'], ['fataka3', '#087f5b']];
    for (let i = 0; i < 8; i++) box((i % 2 ? 0.45 : -0.45), 0, -1.32 + (i >> 1) * 0.82, 0.84, 0.46, 0.72, ...A[(i + (i >> 1)) % 3]);
    for (let i = 0; i < 3; i++) box(-0.52, 0.46, -0.45 + i * 0.75, 0.62, 0.36, 0.6, ...A[(i + 1) % 3]);
    c.art('danger', 0, 0.23, -1.69, 0.5, 0.14, Math.PI);
    // Rockets standing in a crate.
    c.as('old'); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) c.box(0.42, 0.52 + k * 0.17, -0.9 + s * 0.3 - 0.1, 0.8, 0.11, 0.025, '#c79a62', { r: 0.008 }).box(0.42 + s * 0.4, 0.52 + k * 0.17, -1.0, 0.025, 0.11, 0.62, '#c79a62', { r: 0.008 });
    const cols = ['#e03131', '#1971c2', '#f08c00', '#2f9e44', '#9c36b5', '#d6336c'];
    for (let i = 0; i < 16; i++) { const x = 0.14 + (i % 4) * 0.185, z = -1.2 + (i >> 2) * 0.14, h = 0.95 + (i % 3) * 0.1, col = cols[i % 6]; c.in(x, 0.46, z, i, () => { c.as('old').tube([[0.05, 0, 0, 0.008], [0.05, h, 0, 0.008]], '#d9b071', { seg: 6, sub: 1 }).as('plastic').tube([[0, h * 0.62, 0, 0.044], [0, h + 0.12, 0, 0.044]], (u) => (u > 0.4 && u < 0.6 ? '#ffd43b' : col), { seg: 18, sub: 5, cap: 0.08 }).turn(0, 0, [[0.062, h + 0.12], [0.03, h + 0.21], [0.002, h + 0.31]], '#ffd43b', { seg: 18 }).as('old').tube([[0, h * 0.62, 0, 0.005], [-0.02, h * 0.5, 0.02, 0.004]], '#2a2320', { seg: 5, sub: 2 }); }, { pitch: Math.sin(i * 3) * 0.06, roll: Math.cos(i * 2) * 0.06 }); }
    // Fountains, ground wheels, and strings of red crackers.
    for (let i = 0; i < 9; i++) { const x = 0.2 + (i % 3) * 0.23, z = 0.0 + Math.floor(i / 3) * 0.26; c.as('plastic').turn(x, z, [[0.09, 0.47], [0.085, 0.5], [0.018, 0.76], [0.014, 0.78]], (u) => (Math.sin(u * 26) > 0.1 ? cols[(i + 2) % 6] : '#ffe066'), { seg: 24 }); }
    for (let i = 0; i < 4; i++) { const x = 0.24 + (i % 2) * 0.36, z = 0.95 + (i >> 1) * 0.36; c.as('plastic').tube(Array.from({ length: 40 }, (_, k) => { const a = k * 0.5, r = 0.02 + k * 0.0037; return [x + Math.cos(a) * r, 0.475, z + Math.sin(a) * r, 0.011]; }), cols[i], { seg: 7, sub: 2 }).ball(x, 0.48, z, 0.02, 0.016, 0.02, '#ffd43b', { seg: 10 }); }
    for (let k = 0; k < 46; k++) { const t = k / 45, x = -0.86 + t * 1.72, y = 0.54 - Math.sin(t * Math.PI * 2) ** 2 * 0.16; for (const s of [-1, 1]) c.as('plastic').tube([[x, y, -1.72, 0.012], [x + s * 0.012, y - 0.075, -1.725 - 0.012 * (1 + s), 0.012]], k % 6 ? '#e03131' : '#ffd43b', { seg: 7, sub: 1, cap: 0.2 }); }
  },
  pots(c) {
    const cl = ['#c8693a', '#b85c31', '#d57a48', '#a54e2a'];
    c.as('cloth').box(0, 0, 0, 1.72, 0.1, 3.36, '#d2b767', { r: 0.03 });
    for (let i = 0; i < 420; i++) { const a = i * 2.399, x = ((i * 0.618) % 1) * 1.72 - 0.86, z = ((i * 0.381966 + (i % 7) * 0.13) % 1) * 3.4 - 1.7, l = 0.1; c.tube([[x, 0.09 + (i % 5) * 0.012, z, 0.006], [x + Math.cos(a) * l, 0.11 + (i % 6) * 0.02, z + Math.sin(a) * l, 0.004]], i % 3 ? '#e8cf82' : '#c9a94f', { seg: 4, sub: 1 }); }
    const pot = (x, y, z, r, k) => c.as('clay').in(x, y, z, k, () => {
      const deco = k % 3;
      c.turn(0, 0, [[r * 0.35, 0], [r * 0.72, r * 0.16], [r * 0.97, r * 0.56], [r, r * 0.85], [r * 0.93, r * 1.15], [r * 0.7, r * 1.42], [r * 0.47, r * 1.52], [r * 0.45, r * 1.6], [r * 0.6, r * 1.72], [r * 0.6, r * 1.76]], (u, a, p) => { const h = p[1] / r; if (deco === 0) return h > 1.1 && h < 1.2 ? '#fff1d6' : cl[k % 4]; if (deco === 1) return h > 0.8 && h < 0.9 && Math.sin(a * 12) > 0 ? '#fff1d6' : cl[k % 4]; return cl[k % 4]; }, { seg: 34 });
      c.turn(0, 0, [[r * 0.6, r * 1.76], [r * 0.5, r * 1.74], [r * 0.36, r * 1.56], [r * 0.001, r * 1.4]], '#43281a', { seg: 26 });
      if (deco < 2) for (const h of deco ? [1.0, 0.72] : [1.0, 1.28]) { const R = Math.abs(h - 1.28) < 0.01 ? r * 0.835 : h === 1 ? r * 0.98 : r * 0.995; c.ring(0, r * h, 0, R, 0.008, '#fff1d6', { seg: 32, tube: 6 }); }
      if (deco === 0) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; c.ball(Math.sin(a) * r * 0.925, r * 1.14, Math.cos(a) * r * 0.925, 0.012, 0.012, 0.012, i % 2 ? '#c2255c' : '#fff1d6', { seg: 7 }); }
    });
    for (let i = 0; i < 24; i++) pot(-0.62 + (i % 4) * 0.413, 0.09, -1.4 + (i >> 2) * 0.55, 0.205, i);
    for (let i = 0; i < 15; i++) pot(-0.41 + (i % 3) * 0.413, 0.435, -1.12 + Math.floor(i / 3) * 0.55, 0.19, i + 1);
    for (let i = 0; i < 4; i++) pot(0, 0.75, -0.84 + i * 0.55, 0.18, i + 2);
  },
  goats(c) {
    c.as('cloth').box(0, 0, 0, 1.78, 0.07, 3.4, '#d2b767', { r: 0.03 });
    for (let i = 0; i < 420; i++) { const a = i * 2.399, x = ((i * 0.618) % 1) * 1.7 - 0.85, z = ((i * 0.381966 + (i % 7) * 0.13) % 1) * 3.4 - 1.7; c.tube([[x, 0.065 + (i % 5) * 0.008, z, 0.006], [x + Math.cos(a) * 0.12, 0.08 + (i % 6) * 0.012, z + Math.sin(a) * 0.12, 0.004]], i % 3 ? '#e8cf82' : '#c9a94f', { seg: 4, sub: 1 }); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4; c.tube([[0.02 + Math.cos(a) * 0.05, 0.08, 1.45 + Math.sin(a) * 0.05, 0.007], [Math.cos(a) * 0.2, 0.2 + (i % 4) * 0.03, 1.45 + Math.sin(a) * 0.18, 0.004]], i % 2 ? '#74b816' : '#5c940d', { seg: 4, sub: 2 }).ball(Math.cos(a) * 0.2, 0.21 + (i % 4) * 0.03, 1.45 + Math.sin(a) * 0.18, 0.04, 0.012, 0.03, '#66a80f', { seg: 7 }); }
  },
  haldi(c) {
    for (let i = 0; i < 11; i++) {
      const top = i > 7, x = top ? 0 : i % 2 ? 0.45 : -0.45, z = top ? -0.82 + (i - 8) * 0.86 : -1.26 + (i >> 1) * 0.83, y = top ? 0.6 : 0, sack = ['#d6bd8a', '#c8ac76', '#dcc698'][i % 3];
      c.in(x, y, z, i * 0.7, () => {
        // Burlap: slumped at the bottom, creased, with a rolled mouth.
        c.as('cloth').turn(0, 0, [[0.25, 0], [0.37, 0.02], [0.425, 0.1], [0.415, 0.25], [0.375, 0.42], [0.33, 0.54], [0.315, 0.58]], (u, a) => (Math.sin(a * 46) * Math.sin(u * 70) > 0.55 ? tone(sack, 0.82) : sack), { seg: 64, wave: (a, h) => 1 + 0.035 * Math.sin(a * 5 + i) * (1 - h) + 0.018 * Math.sin(a * 13 + i * 2) + 0.05 * Math.max(0, Math.cos(a * 2)) * (0.6 - h) });
        c.ring(0, 0.6, 0, 0.32, 0.036, tone(sack, 1.12), { seg: 40, tube: 10 });
        // A neat, fine heap.
        c.as('clay').turn(0, 0, [[0.31, 0.6], [0.24, 0.655], [0.13, 0.735], [0.05, 0.785], [0.001, 0.795]], (u, a) => (Math.sin(a * 9 + u * 14) > 0.7 ? '#ffd11f' : '#f8b800'), { seg: 48, wave: (a, h) => 1 + 0.02 * Math.sin(a * 7 + h * 30) });
      });
      c.art('sack', x, y + 0.31, z - 0.447, 0.29, 0.23, Math.PI, { pitch: -0.12 });
    }
    c.as('metal').in(0.05, 1.3, -0.82, 0.5, () => c.sheet(5, 14, (u, v) => { const a = (v - 0.5) * 2.6; return [Math.sin(a) * 0.09, 0.05 - Math.cos(a) * 0.06, u * 0.2]; }, '#c9d0d6', { out: [0, 1, 0] }).as('old').tube([[0, 0.02, 0, 0.018], [0, 0.07, -0.15, 0.018]], '#8a5a34', { seg: 10, sub: 1 }), { pitch: 0.5 });
  },
  fruit(c) {
    const W = ['#cda570', '#bf945c', '#d8b47f'];
    for (let i = 0; i < 12; i++) {
      const top = i > 7, x = top ? 0 : i % 2 ? 0.46 : -0.46, z = top ? -1.08 + (i - 8) * 0.74 : -1.28 + (i >> 1) * 0.84, y = top ? 0.47 : 0;
      c.in(x, y, z, 0, () => {
        // Slatted crate, with gaps, and leaves packed inside.
        c.as('old').box(0, 0, 0, 0.84, 0.025, 0.68, W[0], { r: 0.006 });
        for (let k = 0; k < 3; k++) for (const s of [-1, 1]) c.box(0, 0.035 + k * 0.125, s * 0.34, 0.86, 0.09, 0.02, W[(k + i) % 3], { r: 0.006 }).box(s * 0.42, 0.035 + k * 0.125, 0, 0.02, 0.09, 0.68, W[(k + i + 1) % 3], { r: 0.006 });
        for (const a of [-1, 1]) for (const b of [-1, 1]) c.box(a * 0.4, 0, b * 0.32, 0.04, 0.4, 0.04, W[1], { r: 0.008 });
        c.as('cloth'); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.24 + (k % 3) * 0.05; c.in(Math.cos(a) * r * 1.2, 0.31 + (k % 2) * 0.02, Math.sin(a) * r, a, () => c.ball(0, 0, 0, 0.045, 0.006, 0.11, k % 2 ? '#3f7d2c' : '#54963a', { seg: 9 }), { pitch: 0.5 }); }
        for (let k = 0; k < 6; k++) {
          const fx = -0.26 + (k % 3) * 0.26, fz = k > 2 ? 0.16 : -0.15, R = 0.118, col = k % 2 ? '#93bd62' : '#a9cc78';
          // Knobbly skin: rows of soft bumps.
          c.as('clay').in(fx, 0.38, fz, k + i, () => { c.sheet(18, 26, (u, v) => { const a = u * Math.PI, b = v * 6.28319, row = u * 7.5, bump = Math.abs(Math.sin(row * Math.PI)) * Math.abs(Math.sin(b * 5.5 + (Math.floor(row) % 2) * 1.57)), r = R * (0.93 + 0.17 * Math.sqrt(bump) * Math.sin(a)), s = Math.sin(a); return [Math.sin(b) * s * r, Math.cos(a) * r * 0.94 - 0.015 * Math.exp(-((u / 0.09) ** 2)), Math.cos(b) * s * r]; }, (u, v) => { const row = u * 7.5, bump = Math.abs(Math.sin(row * Math.PI)) * Math.abs(Math.sin(v * 34.5 + (Math.floor(row) % 2) * 1.57)); return tone(col, bump < 0.25 ? 0.62 : 0.85 + 0.25 * bump); }, { loop: true }).as('old').tube([[0, R * 0.85, 0, 0.011], [0.01, R * 1.18, 0.008, 0.009]], '#5b4a2a', { seg: 7, sub: 2 }); });
        }
      });
      if (!(i % 2) || top) c.art('crate', x, y + 0.2, z - 0.356, 0.62, 0.16, Math.PI);
    }
  },
};
/** Red rassa with farsan and coriander on it. The game tilts this one. */
function rassa(c) {
  c.as('dark').sheet(10, 54, (u, v) => { const a = v * 6.28319, r = u * 0.578; return [Math.sin(a) * r, 0.008 + 0.006 * Math.sin(a * 5 + u * 9), Math.cos(a) * r]; }, (u, v) => (Math.sin(v * 31 + u * 13) * Math.sin(u * 21) > 0.4 ? '#ff7a1a' : '#c9300c'), { loop: true, out: [0, 1, 0] });
  for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 0.5 * Math.sqrt(i / 90), x = Math.cos(a) * r, z = Math.sin(a) * r, k = i % 6; if (k === 0) c.as('cloth').ball(x, 0.02, z, 0.026, 0.004, 0.018, '#37b24d', { seg: 7 }); else if (k === 1) c.as('plastic').ring(x, 0.02, z, 0.032, 0.006, '#f3c4d6', { seg: 14, tube: 5 }); else c.as('clay').tube([[x, 0.018, z, 0.009], [x + Math.cos(i) * 0.06, 0.024, z + Math.sin(i) * 0.06, 0.009]], k % 2 ? '#ffc53d' : '#e8941c', { seg: 5, sub: 1 }); }
}
const made = new Cache(), get = (key, draw) => made.get(key, () => { const c = new Clay(1); draw(c); return c.geometry(); }), herd = (i) => made.get('goat' + i, () => goat(i));
/** Is it at hand, or would it still have to be made? That takes long enough to feel. */
export const atHand = (kind) => made.held.has(kind);
export function cargoMesh(kind) {
  const g = new THREE.Group(), add = (geo, mat = clayMat()) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const draw = DRAW[kind] || FREIGHT[kind] || DRAW.crackers;
  add(get(kind, draw));
  if (kind === 'milk') { g.surface = add(get('cream', cream)); g.surface.castShadow = false; g.surface.position.set(0, 0.72, 0.35); }
  if (LOOSE[kind]) { g.pile = add(get(kind + '-pile', LOOSE[kind])); g.pile.geometry.setDrawRange(0, Infinity); g.balloons = kind === 'balloons'; }
  if (kind === 'misal') { g.surface = add(get('rassa', rassa)); g.surface.castShadow = false; g.surface.position.set(0, 0.72, 0.35); }
  if (kind === 'goats') g.goats = [[-0.42, 0.9, 0.2], [0.44, 0.35, 2.9], [-0.4, -0.55, -0.3], [0.42, -1.1, 0.5]].map(([x, z, h], i) => { const m = add(herd(i), folkMat()); m.position.set(x, 0.08, z); m.rotation.y = h; return m; });
  return g;
}
