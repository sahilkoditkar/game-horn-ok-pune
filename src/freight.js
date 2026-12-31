// More loads for the truck, built like those in loads.js: floor of the bed at y = 0, facing backwards (-z).
import { tone } from './body.js';

const TAU = 6.28319, gold = '#ffc62e';
const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const straw = (c, n = 300) => { c.as('cloth').box(0, 0, 0, 1.76, 0.07, 3.4, '#d2b767', { r: 0.03 }); for (let i = 0; i < n; i++) { const a = i * 2.399, x = rnd(i) * 1.7 - 0.85, z = rnd(i, 1) * 3.36 - 1.68; c.tube([[x, 0.07 + (i % 5) * 0.006, z, 0.006], [x + Math.cos(a) * 0.12, 0.08 + (i % 6) * 0.012, z + Math.sin(a) * 0.12, 0.004]], i % 3 ? '#e8cf82' : '#c9a94f', { seg: 4, sub: 1 }); } };
const crate = (c, x, y, z, w, h, d, col = '#c79a62') => { c.as('old').box(x, y, z, w, 0.025, d, tone(col, 0.85), { r: 0.006 }); const n = Math.max(1, Math.round(h / 0.13)); for (let k = 0; k < n; k++) for (const s of [-1, 1]) c.box(x, y + 0.02 + k * (h / n), z + s * d / 2, w, (h / n) * 0.72, 0.022, k % 2 ? col : tone(col, 0.92), { r: 0.006 }).box(x + s * w / 2, y + 0.02 + k * (h / n), z, 0.022, (h / n) * 0.72, d, k % 2 ? tone(col, 0.95) : col, { r: 0.006 }); for (const a of [-1, 1]) for (const b of [-1, 1]) c.box(x + a * (w / 2 - 0.02), y, z + b * (d / 2 - 0.02), 0.04, h + 0.02, 0.04, tone(col, 0.8), { r: 0.006 }); };
/** A rope thrown over from side to side. */
const rope = (c, z, top, w = 0.88) => c.as('cloth').tube([[-w, 0.05, z, 0.013], [-w * 0.98, top * 0.7, z, 0.013], [-w * 0.6, top, z, 0.013], [0, top + 0.03, z, 0.013], [w * 0.6, top, z, 0.013], [w * 0.98, top * 0.7, z, 0.013], [w, 0.05, z, 0.013]], '#e6d3a3', { seg: 8, sub: 5 });

/** A hen, about 40 cm long, sitting on y = 0 and looking along +z. */
function hen(c, x, y, z, h, i) {
  const [C, T] = [['#f6efe2', '#ffffff'], ['#b5551f', '#3b2415'], ['#7c3a17', '#1d1a1c'], ['#e2b06a', '#8a4a1c']][i % 4], up = 0.02 + rnd(i, 4) * 0.05;
  c.in(x, y, z, h, () => {
    c.as('cloth').tube([[0, 0.15, -0.15, 0.035], [0, 0.13, -0.08, 0.085, 0.08], [0, 0.115, 0.02, 0.105, 0.1], [0, 0.14, 0.1, 0.08, 0.085], [0, 0.21 + up, 0.135, 0.047], [0, 0.27 + up, 0.145, 0.04], [0, 0.295 + up, 0.15, 0.03]], (u, v) => (Math.sin(u * 40) * Math.sin(v * 38) > 0.55 ? tone(C, 0.82) : C), { seg: 13, sub: 3 });
    for (const s of [-1, 1]) { c.tube([[s * 0.092, 0.15, 0.07, 0.02, 0.045], [s * 0.115, 0.125, -0.02, 0.018, 0.06], [s * 0.085, 0.12, -0.15, 0.008, 0.018]], (u) => (u > 0.6 ? T : tone(C, 0.92)), { seg: 8, sub: 2 }); c.as('dark').ball(s * 0.031, 0.285 + up, 0.165, 0.0065, 0.0075, 0.0075, '#120a06', { seg: 8 }).as('cloth'); }
    for (let k = -2; k <= 2; k++) c.tube([[k * 0.014, 0.16, -0.13, 0.016, 0.03], [k * 0.026, 0.25, -0.2, 0.013, 0.03], [k * 0.034, 0.28 - Math.abs(k) * 0.015, -0.25, 0.005]], k % 2 ? T : tone(T, 1.2), { seg: 6, sub: 2 });
    c.as('skin'); for (let k = 0; k < 4; k++) c.ball(0, 0.322 + up - Math.abs(k - 1.4) * 0.007, 0.172 - k * 0.017, 0.006, 0.017, 0.011, '#e0221f', { seg: 6 });
    c.ball(0, 0.253 + up, 0.182, 0.008, 0.018, 0.009, '#e0221f', { seg: 8 }).as('plastic').tube([[0, 0.281 + up, 0.175, 0.012], [0, 0.274 + up, 0.208, 0.002]], '#f0a020', { seg: 8, sub: 2 });
  });
}

export const FREIGHT = {
  cake(c) {
    const cream = '#fff6ec', pink = '#f7a8c0', deep = '#d6336c';
    c.as('old').box(0, 0, 0, 1.6, 0.1, 1.6, '#b98553', { r: 0.02 }); c.as('chrome').turn(0, 0, [[0.78, 0.1], [0.78, 0.13], [0.76, 0.14], [0.001, 0.14]], '#e9d9b0', { seg: 70 });
    let y = 0.14;
    [0.66, 0.53, 0.41, 0.3, 0.2].forEach((r, t) => {
      const h = 0.29 - t * 0.012, col = t % 2 ? pink : cream, other = t % 2 ? cream : pink;
      c.as('clay').turn(0, 0, [[r, y], [r, y + h - 0.03], [r - 0.008, y + h - 0.01], [r - 0.03, y + h], [0.001, y + h]], col, { seg: 72 });
      // Piped beads, swags and roses.
      const n = Math.round(r * 62); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.ball(Math.sin(a) * (r + 0.006), y + 0.018, Math.cos(a) * (r + 0.006), 0.026, 0.024, 0.026, other, { seg: 9 }).ball(Math.sin(a) * (r - 0.018), y + h, Math.cos(a) * (r - 0.018), 0.022, 0.02, 0.022, other, { seg: 9 }); }
      const m = Math.max(5, Math.round(r * 16)); for (let i = 0; i < m; i++) {
        const a0 = (i / m) * TAU, da = TAU / m;
        c.tube(Array.from({ length: 7 }, (_, k) => { const u = k / 6, a = a0 + da * u; return [Math.sin(a) * (r + 0.008), y + h * 0.82 - Math.sin(u * Math.PI) * h * 0.3, Math.cos(a) * (r + 0.008), 0.011]; }), other, { seg: 8, sub: 3 });
        const X = Math.sin(a0) * (r + 0.012), Z = Math.cos(a0) * (r + 0.012), Y = y + h * 0.83;
        for (let k = 0; k < 6; k++) { const b = k * 1.047; c.in(X, Y, Z, a0, () => c.ball(Math.cos(b) * 0.018, Math.sin(b) * 0.018, 0.006, 0.016, 0.016, 0.012, i % 2 ? deep : '#ff8fab', { seg: 8 })); } c.in(X, Y, Z, a0, () => c.ball(0, 0, 0.016, 0.013, 0.013, 0.01, '#ffe066', { seg: 8 }));
      }
      y += h;
    });
    // The happy couple.
    const doll = (x, body, robe) => { c.as('plastic').turn(x, 0, robe ? [[0.055, y], [0.05, y + 0.03], [0.026, y + 0.1], [0.032, y + 0.14], [0.015, y + 0.165]] : [[0.026, y], [0.026, y + 0.09], [0.034, y + 0.14], [0.015, y + 0.165]], body, { seg: 20 }).ball(x, y + 0.19, 0, 0.024, 0.028, 0.024, '#a8693f', { seg: 14 }); };
    doll(-0.045, '#c2255c', true); doll(0.045, '#fdf3dc', false); c.ball(-0.045, y + 0.203, 0.008, 0.026, 0.022, 0.026, '#1a1412', { seg: 12 }).ball(0.045, y + 0.215, 0, 0.032, 0.018, 0.032, '#e8590c', { seg: 14 });
    c.as('gold').ring(0, y + 0.14, 0.02, 0.15, 0.007, gold, { axis: 'z', seg: 40, a0: -0.4, a1: 3.55 });
    // Boxes of petits fours, for those who cannot wait.
    for (let i = 0; i < 6; i++) { const x = -0.6 + (i % 3) * 0.6, z = i > 2 ? 1.28 : -1.28; c.as('plastic').box(x, 0, z, 0.52, 0.2, 0.46, i % 2 ? '#ffd6e5' : '#fff0f6', { r: 0.015 }); c.as('cloth').box(x, 0.0, z, 0.53, 0.207, 0.05, deep, { r: 0.004 }).box(x, 0, z, 0.05, 0.207, 0.47, deep, { r: 0.004 }); for (const s of [-1, 1]) c.tube([[x, 0.21, z, 0.012], [x + s * 0.07, 0.265, z + 0.02, 0.014, 0.024], [x + s * 0.09, 0.225, z + 0.03, 0.012], [x, 0.21, z, 0.01]], deep, { seg: 8, sub: 4 }); }
  },
  bangles(c) {
    const G = ['#2f9e44', '#e03131', '#f2a900', '#c2255c', '#1c7ed6', '#7048e8', '#0ca678', '#e8590c'];
    // Four stepped stands of rods, every rod full.
    for (let st = 0; st < 4; st++) {
      const z = -1.32 + st * 0.88; c.as('old').box(0, 0, z, 1.66, 0.06, 0.66, '#7a4a26', { r: 0.012 }); for (const s of [-1, 1]) c.box(s * 0.81, 0.04, z, 0.045, 1.02, 0.5, '#8c5730', { r: 0.012 });
      for (let k = 0; k < 6; k++) {
        const y = 0.17 + (k >> 1) * 0.31, zz = z + (k % 2 ? 0.15 : -0.15); c.as('old').tube([[-0.8, y, zz, 0.028], [0.8, y, zz, 0.028]], '#5a3519', { seg: 10, sub: 1 });
        for (let i = 0; i < 44; i++) { const col = G[(Math.floor(i / 5.6) + k * 3 + st) % 8]; c.as(i % 6 === 5 ? 'gold' : 'dark').ring(-0.755 + i * 0.0351, y - 0.052, zz, 0.088, 0.0125, i % 6 === 5 ? gold : col, { axis: 'x', seg: 18, tube: 4 }); }
      }
    }
  },
  speakers(c) {
    const box = (x, y, z, w, h, d, cones) => {
      c.as('rubber').box(x, y, z, w, h, d, '#23252b', { r: 0.02 }); c.as('metal'); for (const a of [-1, 1]) for (const b of [0, 1]) for (const e of [-1, 1]) c.box(x + a * (w / 2 - 0.025), y + b * (h - 0.05), z + e * (d / 2 - 0.02), 0.06, 0.05, 0.05, '#b9c0c6', { r: 0.01 });
      for (const [cx, cy, r] of cones) {
        const X = x + cx, Y = y + cy, Z = z - d / 2;
        c.as('chrome').ring(X, Y, Z - 0.004, r, 0.013, '#c9d0d6', { axis: 'z', seg: 50, tube: 8 });
        c.as('rubber').sheet(12, 48, (u, v) => { const a = v * TAU, q = r * (1 - u * 0.985); return [X + Math.cos(a) * q, Y + Math.sin(a) * q, Z - 0.006 + Math.sin(Math.min(1, u * 5) * Math.PI) * -0.016 + (u > 0.2 ? Math.min(0.09, (u - 0.2) * 0.14) : 0)]; }, (u) => (u < 0.2 ? '#111216' : tone('#3f434c', 1 + 0.4 * Math.sin(u * 60))), { loop: true, out: [0, 0, -1] });
        c.as('plastic').ball(X, Y, Z + 0.045, r * 0.32, r * 0.32, 0.05, r > 0.2 ? '#ffd43b' : '#e9ecef', { seg: 24 });
        if (r > 0.12) for (let k = 0; k < 8; k++) { const a = k * 0.7854; c.as('metal').ball(X + Math.cos(a) * r * 1.0, Y + Math.sin(a) * r * 1.0, Z - 0.017, 0.012, 0.012, 0.006, '#8d959c', { seg: 8 }); }
      }
    };
    for (const s of [-1, 1]) { box(s * 0.43, 0, -1.2, 0.84, 0.72, 0.7, [[0, 0.36, 0.29]]); box(s * 0.43, 0.73, -1.18, 0.84, 0.62, 0.62, [[-0.19, 0.3, 0.17], [0.19, 0.3, 0.17]]); box(s * 0.43, 0, -0.36, 0.84, 0.72, 0.7, []); box(s * 0.43, 0, 0.5, 0.84, 0.95, 0.7, []); }
    // Horns, an amplifier rack, lamps in all colours and a mirror ball.
    c.as('plastic'); for (const x of [-0.56, 0, 0.56]) c.in(x, 1.36, -1.2, 0, () => { c.box(0, 0, 0, 0.46, 0.22, 0.4, '#1b1d22', { r: 0.02 }); c.sheet(6, 24, (u, v) => { const a = v * TAU, k = 1 - u * 0.75; return [Math.cos(a) * 0.19 * k, 0.11 + Math.sin(a) * 0.085 * k, -0.204 + u * 0.12]; }, (u) => tone('#ff6b35', 1 - u * 0.6), { loop: true, out: [0, 0, -1] }); });
    const L = ['#ff3b30', '#ffd43b', '#40c057', '#339af0', '#f06595']; for (let i = 0; i < 11; i++) c.as('lamp').ball(-0.78 + i * 0.156, 0.735, -1.545, 0.026, 0.026, 0.026, L[i % 5], { seg: 12 });
    for (let k = 0; k < 4; k++) { c.as('metal').box(0, 0.98 + k * 0.12, 0.45, 0.72, 0.105, 0.5, '#30343b', { r: 0.008 }); for (let i = 0; i < 7; i++) c.as(i > 4 ? 'lamp' : 'plastic').ball(-0.28 + i * 0.09, 1.033 + k * 0.12, 0.198, 0.02, 0.02, 0.012, i > 4 ? L[(k + i) % 5] : '#d5dbe0', { seg: 10 }); }
    for (let i = 0; i < 5; i++) { const a = i * 1.1; c.as('rubber').ring(-0.4 + i * 0.2, 0.03, 1.25 + Math.sin(a) * 0.1, 0.15, 0.018, ['#17191f', '#c92a2a'][i % 2], { seg: 36, tube: 7 }); }
    c.as('chrome').ball(0, 0.3, 1.3, 0.25, 0.25, 0.25, (X, Y, Z) => tone('#dfe5ea', 0.7 + 0.5 * rnd(Math.round(Math.atan2(X, Z) * 6), Math.round(Y * 9))), { seg: 40 }); rope(c, -0.35, 0.76); rope(c, 0.95, 0.5);
  },
  milk(c) {
    const steel = '#dfe5e9';
    // A great open pan in the middle: its milk is drawn apart, so that it can swing.
    c.as('chrome').turn(0, 0.35, [[0.12, 0.004], [0.52, 0.004], [0.59, 0.05], [0.62, 0.28], [0.611, 0.64], [0.59, 0.72], [0.592, 0.752], [0.663, 0.788]], steel, { seg: 60 }).turn(0, 0.35, [[0.663, 0.788], [0.667, 0.8], [0.614, 0.8], [0.577, 0.736], [0.577, 0.24]], '#eef2f4', { seg: 60 });
    const can = (x, z, r, h, k, lid) => {
      c.as('chrome').turn(x, z, [[r * 0.9, 0], [r, 0.02], [r, h * 0.62], [r * 0.97, h * 0.68], [r * 0.6, h * 0.82], [r * 0.56, h * 0.86], [r * 0.56, h * 0.93], [r * 0.7, h * 0.97]], (u, a) => (Math.sin(a * 3 + k) > 0.96 ? '#b5bdc3' : steel), { seg: 44 });
      for (const q of [0.16, 0.6]) c.ring(x, h * q, z, r * 1.005, 0.011, '#c4ccd2', { seg: 40, tube: 6 });
      for (const s of [-1, 1]) c.as('metal').tube([[x + s * r * 0.8, h * 0.74, z, 0.014], [x + s * r * 1.12, h * 0.78, z, 0.014], [x + s * r * 1.1, h * 0.92, z, 0.014], [x + s * r * 0.58, h * 0.9, z, 0.014]], '#aab2b8', { seg: 9, sub: 4 });
      if (lid) c.as('chrome').turn(x, z, [[r * 0.74, h * 0.97], [r * 0.74, h * 1.0], [r * 0.3, h * 1.04], [r * 0.12, h * 1.04], [r * 0.14, h * 1.1], [0.001, h * 1.11]], '#e9edf0', { seg: 34 }); else { c.turn(x, z, [[r * 0.7, h * 0.97], [r * 0.54, h * 0.94], [r * 0.5, h * 0.88]], steel, { seg: 34 }); c.as('plastic').turn(x, z, [[r * 0.52, h * 0.9], [0.001, h * 0.905]], '#fffdf6', { seg: 30 }); }
    };
    let k = 0; for (const x of [-0.58, 0, 0.58]) for (const z of [-1.42, -0.82, 1.38]) can(x, z, 0.235, 0.78, k++, k % 3 !== 0);
    for (const s of [-1, 1]) can(s * 0.76, 0.9, 0.11, 0.42, k++, true); c.art('dairy', 0, 0.46, -0.29, 0.62, 0.2, Math.PI);
  },
  flowers(c) {
    const B = '#b98a4e'; for (let i = 0; i < 6; i++) { // baskets round the edge
      const x = i % 2 ? 0.5 : -0.5, z = -1.36 + (i >> 1) * 1.36; if (i === 2 || i === 3) continue;
      c.as('cloth').turn(x, z, [[0.24, 0], [0.32, 0.06], [0.36, 0.26], [0.385, 0.32], [0.36, 0.34], [0.3, 0.2]], (u, a) => (Math.sin(a * 34) * Math.sin(u * 48) > 0 ? B : tone(B, 0.72)), { seg: 60 });
      for (let k = 0; k < 40; k++) { const a = k * 2.4, r = 0.33 * Math.sqrt(k / 40); c.ball(x + Math.cos(a) * r, 0.33 + (1 - k / 40) * 0.13, z + Math.sin(a) * r, 0.062, 0.05, 0.062, ['#e8590c', '#ffc21a', '#c2255c', '#fffdf4'][i >> 1 ? (i % 2) + 2 : i % 2], { seg: 9 }); }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 34; k++) c.ball(s * 0.87, 0.52 - Math.abs(Math.sin(k * 0.37)) * 0.2, -1.66 + k * 0.1, 0.045, 0.045, 0.045, k % 3 ? '#ff922b' : '#ffd43b', { seg: 8 });
  },
  house(c) {
    // Steel cupboard with a mirror, a fridge, and everything else a family owns.
    c.as('paint').box(-0.42, 0, 1.2, 0.84, 1.5, 0.5, '#5c7f6b', { r: 0.02 }).box(-0.62, 0.06, 0.945, 0.38, 1.38, 0.02, '#6b9079', { r: 0.008 }).box(-0.22, 0.06, 0.945, 0.38, 1.38, 0.02, '#6b9079', { r: 0.008 }); c.as('chrome').box(-0.22, 0.42, 0.93, 0.27, 0.86, 0.012, '#cfe3ec', { r: 0.004 }).tube([[-0.45, 0.72, 0.92, 0.012], [-0.45, 0.88, 0.92, 0.012]], '#d5dbe0', { seg: 10, sub: 1 });
    c.as('paint').box(0.48, 0, 1.22, 0.62, 1.3, 0.56, '#c92a2a', { r: 0.05 }).box(0.48, 0.86, 0.93, 0.6, 0.42, 0.03, '#d63a3a', { r: 0.02 }).box(0.48, 0.05, 0.93, 0.6, 0.78, 0.03, '#d63a3a', { r: 0.02 }); c.as('chrome').tube([[0.24, 0.92, 0.89, 0.013], [0.24, 1.14, 0.89, 0.013]], '#e9edf0', { seg: 10, sub: 1 }).tube([[0.24, 0.5, 0.89, 0.013], [0.24, 0.76, 0.89, 0.013]], '#e9edf0', { seg: 10, sub: 1 });
    // Two mattresses, rolled and flat.
    for (let k = 0; k < 2; k++) c.as('cloth').box(-0.05, 0.4 + k * 0.17, 0.2, 1.5, 0.16, 1.1, (k ? '#e8d5c4' : '#74a0c9'), { r: 0.07 }); for (let i = 0; i < 9; i++) c.box(-0.7 + i * 0.163, 0.395, 0.2, 0.035, 0.172, 1.11, '#f1e9dc', { r: 0.07 });
    c.as('old').box(-0.05, 0, 0.2, 1.4, 0.38, 1.0, '#8a5a34', { r: 0.02 }); for (let i = 0; i < 3; i++) { c.box(-0.52 + i * 0.47, 0.05, -0.31, 0.43, 0.28, 0.02, '#a06b3f', { r: 0.008 }); c.as('gold').ball(-0.52 + i * 0.47, 0.19, -0.33, 0.02, 0.02, 0.02, gold, { seg: 10 }).as('old'); }
    c.as('cloth').tube([[-0.72, 0.89, 0.42, 0.13], [0.6, 0.89, 0.42, 0.13]], (u, v) => (Math.floor(u * 14) % 2 ? '#c2255c' : '#ffd8a8'), { seg: 26, sub: 14, cap: 0.3 });
    // An old television, watching the road.
    c.as('old').box(-0.34, 0, -1.15, 0.74, 0.58, 0.5, '#6b4226', { r: 0.04 }); c.as('dark').sheet(10, 16, (u, v) => { const x = (v - 0.5) * 2, y = (u - 0.5) * 2; return [-0.42 + x * 0.23, 0.3 + y * 0.19, -1.415 - 0.03 * (1 - x * x) * (1 - y * y)]; }, '#2b3a3a', { out: [0, 0, -1] }); for (const y of [0.42, 0.32]) c.as('chrome').ball(-0.07, y, -1.41, 0.032, 0.032, 0.02, '#d5dbe0', { seg: 14 }); for (const s of [-1, 1]) c.as('metal').tube([[-0.34, 0.58, -1.15, 0.007], [-0.34 + s * 0.26, 0.98, -1.12, 0.005]], '#d5dbe0', { seg: 6, sub: 1 });
    // Gas cylinder, bucket and mug, a tulsi, a chair upside down, and the fan.
    c.as('paint').turn(0.32, -1.28, [[0.13, 0], [0.13, 0.03], [0.16, 0.05], [0.17, 0.12], [0.17, 0.4], [0.14, 0.5], [0.06, 0.55], [0.05, 0.6]], '#d9362b', { seg: 40 }).as('metal').ring(0.32, 0.6, -1.28, 0.1, 0.012, '#a82a20', { seg: 28 });
    c.as('plastic').turn(0.68, -1.3, [[0.1, 0], [0.13, 0.02], [0.165, 0.3], [0.175, 0.31], [0.16, 0.315], [0.12, 0.05]], '#1c7ed6', { seg: 36 }).tube([[0.52, 0.3, -1.3, 0.007], [0.56, 0.44, -1.36, 0.007], [0.68, 0.48, -1.4, 0.007], [0.8, 0.44, -1.36, 0.007], [0.84, 0.3, -1.3, 0.007]], '#e9ecef', { seg: 7, sub: 4 });
    c.as('clay').turn(0.66, -0.78, [[0.1, 0], [0.15, 0.24], [0.17, 0.25], [0.17, 0.29], [0.14, 0.29], [0.13, 0.24], [0.001, 0.24]], '#b85c31', { seg: 32 }); for (let i = 0; i < 60; i++) { const a = i * 2.4, q = 0.05 + 0.14 * rnd(i), y = 0.36 + rnd(i, 2) * 0.32; c.as('cloth').ball(0.66 + Math.cos(a) * q, y, -0.78 + Math.sin(a) * q, 0.035, 0.012, 0.026, i % 3 ? '#4c9a3a' : '#74b84f', { seg: 7 }); }
    c.as('old').box(0.1, 0.74, -0.18, 0.44, 0.05, 0.44, '#c98a4b', { r: 0.015 }); for (const a of [-1, 1]) for (const b of [-1, 1]) c.tube([[0.1 + a * 0.18, 0.78, -0.18 + b * 0.18, 0.02], [0.1 + a * 0.2, 1.16, -0.18 + b * 0.2, 0.015]], '#a86c34', { seg: 10, sub: 1 });
    c.as('metal').ball(-0.4, 1.12, 0.35, 0.09, 0.05, 0.09, '#e9ecef', { seg: 20 }); for (let k = 0; k < 3; k++) c.in(-0.4, 1.12, 0.35, k * 2.094 + 0.4, () => c.box(0, -0.01, 0.3, 0.13, 0.014, 0.42, '#f1f3f5', { r: 0.006 })); rope(c, 0.05, 0.95); rope(c, -1.15, 0.64);
  },
  hens(c) {
    straw(c, 120); let n = 0;
    for (let lv = 0; lv < 2; lv++) for (let r = 0; r < 4; r++) for (const s of [-1, 1]) {
      if (lv && r > 2) continue; const x = s * 0.43, y = 0.07 + lv * 0.5, z = -1.3 + r * 0.84 + (lv ? 0.2 : 0), w = 0.8, h = 0.44, d = 0.74;
      c.as('old').box(x, y, z, w, 0.03, d, '#b98553', { r: 0.008 }); c.as('metal');
      for (const yy of [0.04, h]) { for (const e of [-1, 1]) c.tube([[x - w / 2, y + yy, z + e * d / 2, 0.011], [x + w / 2, y + yy, z + e * d / 2, 0.011]], '#c23b2e', { seg: 7, sub: 1 }).tube([[x + e * w / 2, y + yy, z - d / 2, 0.011], [x + e * w / 2, y + yy, z + d / 2, 0.011]], '#c23b2e', { seg: 7, sub: 1 }); }
      for (let i = 0; i <= 9; i++) for (const e of [-1, 1]) { const X = x - w / 2 + (i / 9) * w; c.tube([[X, y, z + e * d / 2, 0.0055], [X, y + h, z + e * d / 2, 0.0055]], '#aab2b8', { seg: 5, sub: 1 }); } for (let i = 1; i < 9; i++) { const Z = z - d / 2 + (i / 9) * d; c.tube([[x + s * w / 2, y, Z, 0.0055], [x + s * w / 2, y + h, Z, 0.0055]], '#aab2b8', { seg: 5, sub: 1 }).tube([[x - w / 2, y + h, Z, 0.0045], [x + w / 2, y + h, Z, 0.0045]], '#aab2b8', { seg: 5, sub: 1 }); }
      for (let i = 0; i < 4; i++) hen(c, x + (i % 2 ? 0.19 : -0.19), y + 0.03, z + (i > 1 ? 0.19 : -0.14), i < 2 ? Math.PI + (rnd(n, 1) - 0.5) * 1.6 : rnd(n) * TAU, n++);
    }
    hen(c, 0.1, 0.07, 1.6, 2.6, 1); hen(c, 0.25, 1.01, -0.6, Math.PI + 0.3, 0); // Two who got out.
    rope(c, -0.7, 1.05); rope(c, 0.6, 1.05);
  },
  books(c) {
    const C = ['#c92a2a', '#1864ab', '#2b8a3e', '#e67700', '#862e9c', '#0b7285', '#f1e9dc', '#495057'];
    for (let a = 0; a < 5; a++) for (let b = 0; b < 8; b++) {
      const x = -0.68 + a * 0.34, z = -1.5 + b * 0.42, n = Math.round(10 + rnd(a * 8 + b, 3) * 9 + (b > 3 ? 4 : 0)); let y = 0;
      for (let k = 0; k < n; k++) {
        const i = a * 97 + b * 31 + k, h = 0.03 + rnd(i) * 0.032, w = 0.25 + rnd(i, 1) * 0.05, d = 0.34 + rnd(i, 2) * 0.05, col = C[Math.floor(rnd(i, 5) * 8)];
        c.in(x + (rnd(i, 6) - 0.5) * 0.03, y, z, (rnd(i, 7) - 0.5) * 0.22, () => { c.as('cloth').box(0, 0.004, 0, w - 0.012, h - 0.008, d - 0.014, '#f3ead2', { r: 0 }).as('plastic').box(0, 0, 0, w, 0.005, d, col, { r: 0 }).box(0, h - 0.005, 0, w, 0.005, d, col, { r: 0 }).box(0, 0, -d / 2, w, h, 0.006, col, { r: 0 }); if (k % 3 === 0) c.box(0, h * 0.35, -d / 2 - 0.0035, w * 0.6, h * 0.3, 0.002, gold, { r: 0 }); });
        y += h;
      }
      if ((a + b) % 3 === 0) c.as('cloth').box(x, 0, z, 0.012, y + 0.006, 0.4, '#e6d3a3', { r: 0 }).box(x, 0, z, 0.31, y + 0.006, 0.012, '#e6d3a3', { r: 0 });
    }
    rope(c, -0.86, 0.95); rope(c, 0.8, 1.1);
  },
  cycles(c) {
    const P = ['#1b1d22', '#c92a2a', '#1971c2', '#2f9e44', '#1b1d22'];
    for (let i = 0; i < 9; i++) c.in(-0.72 + i * 0.18, 0.02, i % 2 ? 0.1 : -0.08, i % 2 ? Math.PI : 0, () => {
      const col = P[i % 5], R = 0.33, bar = (a, b, r = 0.015, k = col) => c.as('paint').tube([[...a, r], [...b, r]], k, { seg: 8, sub: 1 });
      for (const z of [0.54, -0.54]) { c.as('rubber').ring(0, R, z, R - 0.015, 0.017, '#1d1e20', { axis: 'x', seg: 38, tube: 6 }).as('chrome').ring(0, R, z, R - 0.042, 0.009, '#d8dee2', { axis: 'x', seg: 34, tube: 4 }).ball(0, R, z, 0.03, 0.025, 0.025, '#d8dee2', { seg: 10 }); for (let k = 0; k < 12; k++) { const a = k * 0.5236; c.tube([[0, R, z, 0.0025], [0, R + Math.sin(a) * (R - 0.04), z + Math.cos(a) * (R - 0.04), 0.0025]], '#d8dee2', { seg: 4, sub: 1 }); } c.as('paint').sheet(12, 2, (u, v) => { const a = 0.35 + u * 2.4; return [(v - 0.5) * 0.05, R + Math.sin(a) * (R + 0.025), z + Math.cos(a) * (R + 0.025)]; }, col, { out: [0, 1, 0] }); }
      const crank = [0, 0.29, -0.06], seat = [0, 0.78, -0.2], headT = [0, 0.86, 0.36], headB = [0, 0.7, 0.41];
      bar(crank, seat); bar(seat, headT); bar(crank, headB); bar(headT, headB, 0.02); bar(headB, [0, R, 0.54]); for (const s of [-1, 1]) { bar([s * 0.02, 0.29, -0.06], [s * 0.025, R, -0.54], 0.009); bar([s * 0.02, 0.76, -0.2], [s * 0.025, R, -0.54], 0.008); }
      c.as('rubber').ball(0, 0.87, -0.22, 0.075, 0.04, 0.125, '#6b3a1e', { seg: 16 }); bar([0, 0.78, -0.2], [0, 0.86, -0.21], 0.012, '#d8dee2');
      c.as('chrome').tube([[-0.07, 0.96, 0.18, 0.011], [-0.075, 1.0, 0.32, 0.011], [0, 0.97, 0.36, 0.011], [0.075, 1.0, 0.32, 0.011], [0.07, 0.96, 0.18, 0.011]], '#d8dee2', { seg: 8, sub: 4 }).ball(0.045, 1.03, 0.33, 0.03, 0.024, 0.03, '#eef2f5', { seg: 14 }).ring(0.03, 0.29, -0.06, 0.09, 0.008, '#c4ccd2', { axis: 'x', seg: 26, tube: 5 });
      for (const s of [-1, 1]) c.as('metal').tube([[0.03 * s, 0.29, -0.06, 0.01], [0.05 * s, 0.29 - s * 0.14, -0.06 + s * 0.08, 0.01]], '#b9c0c6', { seg: 6, sub: 1 }).as('rubber').box(0.075 * s, 0.28 - s * 0.14, -0.06 + s * 0.08, 0.07, 0.02, 0.05, '#1d1e20', { r: 0.004 });
      c.as('metal').box(0, 0.7, -0.6, 0.11, 0.012, 0.3, '#30343b', { r: 0.004 }); c.as('lamp').ball(0, 0.62, -0.88, 0.02, 0.025, 0.012, '#ff3b30', { seg: 9 });
    });
    // The rest came without their wheels on.
    c.as('rubber'); for (let i = 0; i < 9; i++) c.ring(-0.5 + (i % 3) * 0.5, 0.03 + Math.floor(i / 3) * 0.055, 1.33, 0.3, 0.019, '#1d1e20', { seg: 36, tube: 6 }); for (let i = 0; i < 4; i++) c.as('old').box(-0.6 + i * 0.4, 0, -1.4, 0.36, 0.3 + (i % 2) * 0.12, 0.4, '#c79a62', { r: 0.01 });
    rope(c, 0.0, 0.98);
  },
  ice(c) {
    c.as('cloth').box(0, 0, 0, 1.78, 0.05, 3.42, '#8a6b45', { r: 0.02 });
    // Clear blocks, white in the heart, on wet sacks and sawdust.
    let n = 0; for (let lv = 0; lv < 2; lv++) for (let b = 0; b < (lv ? 3 : 4); b++) for (const s of [-1, 0, 1]) {
      const i = n++, x = s * 0.56 + (rnd(i) - 0.5) * 0.03, z = -1.24 + b * 0.82 + lv * 0.4, y = 0.05 + lv * 0.42;
      c.in(x, y, z, (rnd(i, 1) - 0.5) * 0.1, () => { c.as('chrome').box(0, 0, 0, 0.5, 0.4, 0.74, tone('#8fd3ee', 0.9 + 0.16 * rnd(i, 3)), { r: 0.045, top: '#c4ebf8' }); for (let k = 0; k < 7; k++) { const a = rnd(i, k) * 0.36 - 0.18, h = 0.07 + rnd(i, k + 20) * 0.24; c.as('plastic').tube([[a, h, -0.369, 0.004], [a + (rnd(i, k + 30) - 0.5) * 0.16, h + 0.07, -0.369, 0.0015]], '#eefaff', { seg: 5, sub: 1 }); } for (let k = 0; k < 5; k++) c.as('dark').ball((rnd(i, k) - 0.5) * 0.46, 0.405, (rnd(i, k + 9) - 0.5) * 0.7, 0.022, 0.006, 0.022, '#d2effa', { seg: 8 }); });
    }
    for (let i = 0; i < 240; i++) { const a = rnd(i) * 1.7 - 0.85, z = rnd(i, 1) * 3.3 - 1.65; c.as('cloth').ball(a, 0.055, z, 0.022, 0.008, 0.014, i % 2 ? '#e0b77a' : '#c99b5c', { seg: 5 }); }
    for (const x of [-0.45, 0.45]) c.as('cloth').box(x, 0.86, 0.6, 0.62, 0.03, 0.9, '#a98353', { r: 0.012 });
    c.as('metal').tube([[0.1, 0.9, -0.5, 0.012], [0.12, 0.92, -0.2, 0.012], [0.2, 0.95, -0.05, 0.012], [0.26, 0.9, -0.1, 0.006]], '#8d959c', { seg: 8, sub: 4 }); // the hook
  },
  sugarcane(c) {
    const G = ['#9bbf3b', '#7fa52e', '#b5a642', '#8a6f8f', '#a3c24a'];
    for (let i = 0; i < 190; i++) {
      const u = rnd(i), v = rnd(i, 1), x = (u - 0.5) * 1.6, lay = Math.floor(i / 24) * 0.085, z1 = -2.0 - v * 0.75, z0 = 1.62 - rnd(i, 2) * 0.35, y0 = 0.06 + lay + rnd(i, 3) * 0.03, y1 = y0 + 0.16, dx = (rnd(i, 4) - 0.5) * 0.16, col = G[i % 5], r = 0.021 + rnd(i, 5) * 0.008, P = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12; P.push([x + dx * t, y0 + (y1 - y0) * t * t, z0 + (z1 - z0) * t, r * (k % 2 ? 1 : 1.16)]); }
      c.as('plastic').tube(P, (q) => (Math.abs(((q * 12) % 2) - 1) > 0.86 ? '#e9e2b0' : col), { seg: 7, sub: 1 });
      if (i % 3 === 0) for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.5 + rnd(i, k) * 0.3; c.as('cloth').sheet(5, 2, (p, w) => [x + dx + Math.sin(a) * p * 0.5 + (w - 0.5) * 0.045 * (1 - p), y1 + Math.sin(p * 2.6) * 0.16, z1 - Math.cos(a) * p * 0.6], i % 2 ? '#7fb04a' : '#c3c65a', { out: [0, 1, 0] }); }
    }
    for (const z of [-0.9, 0.2, 1.1]) { c.as('cloth').tube([[-0.84, 0.05, z, 0.016], [-0.8, 0.66, z, 0.016], [0, 0.84, z, 0.016], [0.8, 0.66, z, 0.016], [0.84, 0.05, z, 0.016]], '#d9b071', { seg: 8, sub: 5 }); }
    c.as('cloth').box(0.2, 0.0, -2.72, 0.001, 0.001, 0.001, '#e03131', { r: 0 }).sheet(4, 4, (u, v) => [0.1 + u * 0.3, 0.72 - v * 0.26, -2.62 + 0.03 * Math.sin(u * 6)], '#e03131', { out: [0, 0, -1] }); // a red rag, as the law says
  },
  dahi(c) {
    // Racks of little clay cups, each with a white top.
    const cl = ['#c8693a', '#b85c31', '#d57a48'];
    for (let lv = 0; lv < 3; lv++) {
      const y = 0.02 + lv * 0.4, d = 3.3 - lv * 0.35, rows = Math.round(d / 0.27); c.as('old').box(0, y, 0, 1.7, 0.035, d, '#b98553', { r: 0.01 }); for (const a of [-1, 1]) for (const z of [-d / 2 + 0.05, 0, d / 2 - 0.05]) c.box(a * 0.82, y, z, 0.05, lv < 2 ? 0.42 : 0.2, 0.05, '#8a5a34', { r: 0.008 }); for (const a of [-1, 1]) c.box(a * 0.84, y + 0.12, 0, 0.02, 0.05, d, '#a06b3f', { r: 0.006 });
      for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) { if (lv < 2 && i > 0 && i < 5 && r > 1 && r < rows - 2) continue; const x = -0.66 + i * 0.264, z = -d / 2 + 0.16 + r * 0.268, k = i + r * 7 + lv; c.as('clay').turn(x, z, [[0.055, y + 0.035], [0.1, y + 0.08], [0.112, y + 0.14], [0.09, y + 0.2], [0.098, y + 0.225], [0.088, y + 0.225]], cl[k % 3], { seg: 24 }); c.as('plastic').turn(x, z, [[0.09, y + 0.21], [0.05, y + 0.218], [0.001, y + 0.216]], '#fff9ea', { seg: 20 }); if (k % 4 === 0) c.as('clay').ball(x, y + 0.219, z, 0.016, 0.006, 0.016, '#e8a33d', { seg: 7 }); }
    }
    c.as('cloth').box(0.55, 0.86, 1.05, 0.5, 0.1, 0.5, '#fff4e0', { r: 0.04 });
  },
  chikki(c) {
    const jar = (x, y, z, k) => {
      const col = ['#c9822b', '#e9d2a0', '#8a4a1c'][k % 3];
      // Slabs stacked inside, and a glass wall that is only its shine.
      c.as('clay'); for (let i = 0; i < 6; i++) c.in(x, y + 0.03 + i * 0.042, z, k + i * 0.35, () => c.box(0, 0, 0, 0.165, 0.03, 0.165, tone(col, 0.85 + 0.25 * rnd(i, k)), { r: 0 })); for (let i = 0; i < 8; i++) c.ball(x + (rnd(i, k) - 0.5) * 0.17, y + 0.05 + rnd(i, k + 3) * 0.23, z + (rnd(i, k + 6) > 0.5 ? 1 : -1) * 0.084, 0.013, 0.01, 0.01, '#f3d9a8', { seg: 7 });
      c.as('dark').ring(x, y + 0.012, z, 0.13, 0.011, '#cfe6ea', { seg: 20, tube: 4 }).ring(x, y + 0.29, z, 0.122, 0.009, '#dff0f3', { seg: 20, tube: 4 }); for (const a of [0.5, 2.6, 3.9, 5.6]) c.tube([[x + Math.sin(a) * 0.133, y + 0.02, z + Math.cos(a) * 0.133, 0.006, 0.003], [x + Math.sin(a) * 0.133, y + 0.27, z + Math.cos(a) * 0.133, 0.006, 0.003]], '#eaf7f9', { seg: 6, sub: 1 });
      c.as('plastic').turn(x, z, [[0.135, y + 0.285], [0.14, y + 0.3], [0.14, y + 0.345], [0.125, y + 0.355], [0.001, y + 0.357]], ['#c92a2a', '#2f9e44', '#f2a900'][k % 3], { seg: 24 });
    };
    let k = 0; for (let lv = 0; lv < 2; lv++) { const n = lv ? 7 : 9; for (let r = 0; r < 3 + (lv ? 0 : 1); r++) { const z = -1.26 + r * 0.84 + lv * 0.06; crate(c, 0, lv * 0.45, z, 1.7, 0.2, 0.68); for (let i = 0; i < 10; i++) jar(-0.66 + (i % 5) * 0.33, lv * 0.45 + 0.03, z + (i > 4 ? 0.16 : -0.16), k++); } if (n < 0) break; }
    for (let i = 0; i < 5; i++) { c.as('plastic').box(-0.62 + i * 0.31, 0.88, -0.36, 0.28, 0.09, 0.4, ['#f2a900', '#c92a2a'][i % 2], { r: 0.01 }); c.as('cloth').box(-0.62 + i * 0.31, 0.88, -0.36, 0.285, 0.094, 0.06, '#fff4e0', { r: 0.004 }); }
  },
  balloons(c) {
    c.as('old').box(0, 0, 0, 0.7, 0.06, 0.7, '#8a5a34', { r: 0.02 }); c.as('metal').turn(0, 0, [[0.2, 0.06], [0.22, 0.1], [0.22, 0.34], [0.2, 0.36], [0.001, 0.36]], '#e03131', { seg: 30 });
    c.as('plastic'); for (let i = 0; i < 8; i++) { const a = i * 0.785; c.tube([[Math.cos(a) * 0.45, 0.02, 1.2 + Math.sin(a) * 0.3, 0.05], [Math.cos(a) * 0.5, 0.34, 1.2 + Math.sin(a) * 0.35, 0.05]], ['#ffd43b', '#4dabf7', '#69db7c', '#ff8787'][i % 4], { seg: 14, sub: 2 }); }
    crate(c, 0, 0, -1.2, 1.4, 0.36, 0.7); for (let i = 0; i < 16; i++) { const x = -0.52 + (i % 8) * 0.149, z = -1.35 + (i >> 3) * 0.28; c.as('old').tube([[x, 0.05, z, 0.008], [x, 0.55, z, 0.008]], '#d9b071', { seg: 6, sub: 1 }); for (let k = 0; k < 4; k++) c.in(x, 0.57, z - 0.012, 0, () => { const a = k * 1.571; c.as('plastic').ball(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, 0.042, 0.042, 0.012, ['#e03131', '#ffd43b', '#1c7ed6', '#2f9e44'][(i + k) % 4], { seg: 9 }); }); }
  },
  onions(c) {
    for (let i = 0; i < 4; i++) { const x = i % 2 ? 0.46 : -0.46, z = i > 1 ? 1.35 : -1.38, col = '#c0392b'; c.as('cloth').in(x, 0, z, i, () => { c.turn(0, 0, [[0.22, 0], [0.35, 0.05], [0.38, 0.22], [0.34, 0.42], [0.16, 0.54], [0.07, 0.57], [0.12, 0.64]], (u, a) => (Math.sin(a * 30) * Math.sin(u * 60) > 0.2 ? tone(col, 0.7) : col), { seg: 60, wave: (a, h) => 1 + 0.05 * Math.sin(a * 7 + h * 9) }); c.ring(0, 0.57, 0, 0.075, 0.014, '#f1e9dc', { seg: 22, tube: 6 }); }); }
  },
};

/** The part of a load that shrinks as it is lost: a heap, or balloons that go one by one. */
export const LOOSE = {
  flowers(c) {
    const C = ['#ff7a0c', '#ff922b', '#ffc21a', '#f76707', '#ffd43b'];
    for (let i = 0; i < 620; i++) { const u = i / 620, a = i * 2.39996, r = Math.sqrt(u), x = Math.cos(a) * r * 0.82, z = Math.sin(a) * r * 1.6, y = 0.06 + 1.0 * (1 - r ** 2.2) + rnd(i) * 0.05, R = 0.062 + rnd(i, 2) * 0.02, col = C[(i * 7) % 5]; c.as('cloth').in(x, y, z, a, () => { for (const [k, h] of [[1, 0], [0.66, 0.35]]) c.turn(0, 0, [[R * 0.3 * k, R * (h - 0.5)], [R * k, R * (h + 0.05)], [R * 0.75 * k, R * (h + 0.42)], [0.001, R * (h + 0.4)]], (q, b) => tone(col, 0.78 + 0.34 * Math.abs(Math.sin(b * 7 + h * 5))), { seg: 21, wave: (b, y) => 1 + 0.16 * Math.abs(Math.sin(b * 3.5 + h * 4)) }); }, { pitch: 0.4 }); }
  },
  onions(c) {
    for (let i = 0; i < 520; i++) { const u = i / 520, a = i * 2.39996, r = Math.sqrt(u), x = Math.cos(a) * r * 0.8, z = Math.sin(a) * r * 1.0, y = 0.07 + 0.92 * (1 - r ** 2) + rnd(i) * 0.05, R = 0.066 + rnd(i, 2) * 0.018, col = ['#a61e4d', '#8f2a56', '#c2456f', '#7b2145'][i % 4]; c.as('plastic').in(x, y, z, a, () => { c.turn(0, 0, [[0.004, -R * 0.95], [R * 0.6, -R * 0.75], [R, -R * 0.05], [R * 0.72, R * 0.62], [R * 0.2, R * 1.05], [R * 0.09, R * 1.5], [0.001, R * 1.55]], (q, b) => (q > 0.8 ? '#c9a46a' : Math.sin(b * 9) > 0.75 ? tone(col, 1.35) : col), { seg: 16 }); }, { pitch: (rnd(i, 5) - 0.5) * 2.6, roll: (rnd(i, 6) - 0.5) * 2.6 }); }
  },
  balloons(c) {
    const C = ['#e03131', '#1c7ed6', '#ffd43b', '#2f9e44', '#f06595', '#ff922b', '#7048e8', '#22b8cf'];
    // The top ones last in the list go first.
    const P = Array.from({ length: 74 }, (_, i) => { const t = (i + 0.5) / 74, y = 1 - t * 1.75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; return [Math.cos(a) * r * 0.78, 1.12 + y * 0.52, Math.sin(a) * r * 1.2]; }).sort((a, b) => a[1] - b[1]);
    P.forEach(([x, y, z], i) => { const R = 0.165, col = C[(i * 5) % 8]; c.as('dark').tube([[x, y - R * 1.28, z, 0.02], [x, y - R * 1.17, z, 0.012], [x, y - R * 0.95, z, 0.06]], col, { seg: 12, sub: 2, cap: 0.3, ref: [0, 0, 1] }).ball(x, y, z, R, R * 1.17, R, col, { seg: 26 }); c.as('cloth').tube([[x, y - R * 1.25, z, 0.0035], [x * 0.5, 0.62 + (y - 0.62) * 0.3, z * 0.5, 0.0035], [x * 0.12, 0.34, z * 0.1, 0.0035]], '#fff4e0', { seg: 4, sub: 3 }); });
  },
};
/** Milk in the pan. */
export function cream(c) {
  c.as('plastic').sheet(10, 54, (u, v) => { const a = v * TAU, r = u * 0.574; return [Math.sin(a) * r, 0.008 + 0.005 * Math.sin(a * 4 + u * 9), Math.cos(a) * r]; }, (u, v) => (u > 0.93 || Math.sin(v * 25 + u * 17) * Math.sin(u * 30) > 0.72 ? '#fff3cf' : '#fffdf6'), { loop: true, out: [0, 1, 0] });
}
