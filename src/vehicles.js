// The hire fleet and everyday Pune traffic. All face +z, with their wheels on y = 0; +x is their left, the side people get in.
import * as THREE from 'three';
import { Clay } from './clay.js';
import { SKIN, tone, head, arm, holding, legs, shirt, hips } from './body.js';
import { topi, cap, flowers } from './figures.js';
import { ox } from './beasts.js';
import { canvasTex } from './textures.js';
import { CAR } from './data.js';
import { lerp } from './util.js';

const FONT = '"Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", "FreeSans", "Arial Narrow", Arial, sans-serif';

/** A lotus, the commonest flower on Indian trucks. */
function lotus(g, x, y, r, a = '#ff5f8f', b = '#ffd0dc') {
  g.save(); g.translate(x, y);
  for (const [n, len, col] of [[7, 1, a], [5, 0.72, b], [3, 0.45, '#fff4e0']]) for (let i = 0; i < n; i++) {
    g.save(); g.rotate(((i - (n - 1) / 2) / n) * 2.7);
    g.fillStyle = col; g.strokeStyle = '#7d1138'; g.lineWidth = r * 0.05;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.34, -r * len * 0.6, 0, -r * len); g.quadraticCurveTo(-r * 0.34, -r * len * 0.6, 0, 0); g.fill(); g.stroke();
    g.restore();
  }
  g.fillStyle = '#2f9a55'; g.beginPath(); g.ellipse(0, r * 0.08, r * 0.8, r * 0.14, 0, 0, 7); g.fill();
  g.restore();
}
function frame(g, w, h) {
  g.fillStyle = '#ffc83d'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0e8f6e'; g.fillRect(7, 7, w - 14, h - 14);
  for (let i = 0; i < w; i += 22) for (const y of [15, h - 15]) { g.fillStyle = (i / 22) % 2 ? '#ff4b2b' : '#fff4e0'; g.beginPath(); g.moveTo(i, y - 7); g.lineTo(i + 11, y + 7); g.lineTo(i + 22, y - 7); g.fill(); }
}
const tailArt = () => canvasTex('truck-tail', 1024, 340, (g, w, h) => {
  frame(g, w, h);
  g.fillStyle = '#d8261c'; g.fillRect(30, 34, w - 60, h - 68);
  lotus(g, 118, 208, 82); lotus(g, w - 118, 208, 82);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `italic 900 112px "Arial Narrow", Arial, ${FONT}`;
  const put = (t, y, col, s) => { g.font = `italic 900 ${s}px "Arial Narrow", Arial, sans-serif`; g.lineWidth = 16; g.strokeStyle = '#17191f'; g.strokeText(t, w / 2, y, 600); g.fillStyle = col; g.fillText(t, w / 2, y, 600); };
  put('HORN OK', 112, '#ffc83d', 116); put('PUNE', 224, '#fff4e0', 122);
});
const sideArt = () => canvasTex('truck-side', 1024, 170, (g, w, h) => {
  frame(g, w, h);
  const cols = ['#1d57c9', '#d8261c', '#1d57c9', '#d8261c', '#1d57c9'];
  for (let i = 0; i < 5; i++) {
    const x = 34 + i * 193;
    g.fillStyle = cols[i]; g.fillRect(x, 28, 183, h - 56);
    if (i % 2) lotus(g, x + 91, 118, 62);
    else for (let k = 0; k < 8; k++) { g.save(); g.translate(x + 91, h / 2); g.rotate((k / 8) * 6.2832); g.fillStyle = k % 2 ? '#ffc83d' : '#fff4e0'; g.beginPath(); g.ellipse(0, -26, 9, 24, 0, 0, 7); g.fill(); g.restore(); }
  }
});
const crownArt = () => canvasTex('truck-crown', 512, 96, (g, w, h) => {
  g.fillStyle = '#1d57c9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffc83d'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#ffc83d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 56px ${FONT}`; g.fillText('॥ शुभ प्रवास ॥', w / 2, h / 2 + 4, w - 50);
});
const bumperArt = () => canvasTex('truck-bumper', 512, 64, (g, w, h) => {
  for (let i = -2; i < 20; i++) { g.fillStyle = i % 2 ? '#17191f' : '#ffc83d'; g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 32, h); g.lineTo(i * 32 + 58, 0); g.lineTo(i * 32 + 26, 0); g.fill(); }
  g.fillStyle = '#17191f'; g.fillRect(130, 0, 252, h); g.fillStyle = '#ffc83d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 46px ${FONT}`; g.fillText('सावकाश', w / 2, h / 2 + 5);
});
const panel = (w, h, x, y, z, ry, tex) => {
  const m = new THREE.MeshStandardMaterial({ map: tex(), roughness: 0.55, metalness: 0.05, emissive: '#ffffff', emissiveMap: tex(), emissiveIntensity: 0.1 });
  return { geo: new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), mat: m };
};

// --- people on seats -----------------------------------------------------------------------------------------------------
const RED = '#c3190f', LAMP = '#fffbe8', AMBER = '#ff9a1f', GOLD = '#ffc83d', DARK = '#17191f';
const PLAIN = { skin: SKIN[0], top: '#a98a5a', legs: '#6b5a3a', sleeve: 0.75, headY: 1.61, shoe: '#2a2320' };

/**
 * Someone sitting with their hips at x, y, z. reach: where the hands are, from the hips: [side, up, forward].
 * o as for body.js, plus wear: shirt | kurta | sari; legs only when they can be seen.
 */
export function sit(c, x, y, z, o, { reach = null, L = null, R = null, turn = 0, knees = true, lean = 0, hold = null, arms = true } = {}) {
  o = { ...PLAIN, ...o };
  c.in(x, y - 0.87, z, turn, () => {
    if (knees) legs(c, o, { amp: 0, L: L || [[0.09, 0.87, 0], [0.12, 0.88, 0.42], [0.12, 0.46, 0.44]], R: R || [[-0.09, 0.87, 0], [-0.12, 0.88, 0.42], [-0.12, 0.46, 0.44]] });
    c.in(0, 0.87, 0, 0, () => c.in(0, -0.87, 0, 0, () => {
      if (o.wear === 'sari') { c.as('cloth').ball(0, 0.9, 0.08, 0.2, 0.13, 0.24, o.main); shirt(c, o, { hem: 0.94, collar: false, buttons: false }); c.cloth([[-0.14, 0.95, 0.12], [0, 1.2, 0.15], [0.11, 1.42, 0.03], [0.12, 1.2, -0.13], [0.12, 0.9, -0.14]], [[0.05, 0.08, 0], [0.09, 0.07, 0], [0.06, 0, 0], [0.08, 0, 0], [0.09, 0, 0]], o.main, { nu: 24, nv: 10, fold: 0.006, edge: o.edge || GOLD }); } else shirt(c, o, { hem: 0.88 });
      head(c, o);
      if (hold) { if (arms) grips(c, x, y, z, o, hold, lean); return; }
      const [l, r] = reach ? (Array.isArray(reach[0]) ? reach : [reach, reach]) : [[0.12, 0.08, 0.3], [0.12, 0.08, 0.3]];
      for (const [s, W] of [[1, l], [-1, r]]) arm(c, s, o, [[Math.max(0.24, W[0] * 0.5 + 0.16), 0.87 + W[1] * 0.45 + 0.13, W[2] * 0.45], [W[0], 0.87 + W[1], W[2]]], { amp: 0, grip: !!reach });
    }), { pitch: lean });
  });
}
const PEOPLE = [
  { skin: SKIN[1], top: '#3a56c5', hair: 'short', tash: 1 }, { skin: SKIN[3], fem: true, wear: 'sari', main: '#c2255c', top: '#1b7f5f', hair: 'bun', shoulder: 0.152, sleeve: 0.62, bindi: RED }, { skin: SKIN[2], top: '#f4efe2', hat: topi, tash: 1.6, hairC: '#d9d5cc', sleeve: 1.2 },
  { skin: SKIN[0], fem: true, top: '#e64980', hair: 'open', shoulder: 0.15 }, { skin: SKIN[4], top: '#eef1f4', hair: 'bald', glasses: '#17191f', belly: 0.05 }, { skin: SKIN[5], fem: true, wear: 'sari', main: '#e8590c', top: '#8a1550', hair: 'braid', shoulder: 0.152, sleeve: 0.62, bindi: RED }, { skin: SKIN[1], top: '#20a37c', kid: true, hair: 'short', face: 'grin' }, { skin: SKIN[2], top: '#ffd35c', hair: 'short', beard: true },
];
/** Rows of seats, some of them taken. */
function cabinFull(c, zs, xs, y, seat, every = 2) {
  if (!c.mid) return;
  let k = 0;
  for (const z of zs) for (const x of xs) {
    c.as('cloth').box(x, y, z, 0.44, 0.1, 0.42, seat, { r: 0.04 }).box(x, y + 0.06, z - 0.21, 0.44, 0.55, 0.09, seat, { r: 0.045 });
    if ((k++ * 7) % 5 < every) c.plainer(0.5, () => sit(c, x, y + 0.14, z, PEOPLE[(k * 3) % 8], { knees: false }));
  }
}
/** Both arms of somebody sitting at x, y, z, holding on to things: [left, right], each [point, the way the bar runs, where the palm faces]. */
function grips(c, x, y, z, o, hold, lean = 0, elbow = undefined) {
  const C = Math.cos(lean), S = Math.sin(lean), turn = (v) => [v[0], v[1] * C + v[2] * S, v[2] * C - v[1] * S], at = (p) => { const v = turn([p[0] - x, p[1] - y, p[2] - z]); return [v[0], v[1] + 0.87, v[2]]; };
  [1, -1].forEach((s, i) => { const [p, t, palm] = hold[i]; arm(c, s, { ...PLAIN, ...o }, holding(s, o, at(p), turn(t), turn(palm), elbow), { amp: 0, grip: true }); });
}
/** A handlebar's two ends, for hold: from a to b on the left, and the same on the right. */
const bar = (a, b) => [1, -1].map((s) => [[s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [s * (b[0] - a[0]), b[1] - a[1], b[2] - a[2]], [0, -1, 0.3]]);

/** A steering wheel round the origin, facing the driver, on a column of length `col`. */
function steering(c, r, col = 0.3) {
  const K = '#1d1f22';
  c.as('plastic').ring(0, 0, 0, r, 0.013, K, { axis: 'z', seg: 30, tube: 8 }).ball(0, 0, 0.005, r * 0.3, r * 0.26, 0.025, K, { seg: 14 });
  for (const a of [-1.57, 0.12, 3.02]) c.tube([[0, 0, 0.006, 0.012], [Math.cos(a) * r, Math.sin(a) * r, 0, 0.011]], K, { seg: 6, sub: 1 });
  if (col) c.tube([[0, 0, 0.01, 0.026], [0, 0, col, 0.032]], '#26292d', { seg: 10, sub: 1 });
}
/** The poses made for the arms of whoever drives the player's vehicle, from all the way left to all the way right. */
export const TURNS = [-1, -0.5, 0, 0.5, 1];
/**
 * Somebody at the wheel. o: who; seat: [x, y, z]; w: the middle of the wheel { at, r, pitch, col, up }: pitch 0 stands
 * upright and 1.57 lies flat, its top always away from the driver; up: how high on the rim the hands are;
 * lock: how far it turns.
 * If c has a list `loose`, the wheel and the arms go in there on their own, so that they can move.
 */
function atWheel(c, o, seat, w, { s = 1, elbow, ...more } = {}) {
  const [x, y, z] = seat, { at, r, pitch, col, up = 0.7, lock = 0.9 } = w, C = Math.cos(pitch), S = Math.sin(pitch);
  // In the driver's own measure, who may be a little smaller than life.
  const hold = (turn) => [up, 3.14159 - up].map((a) => {
    const p = Math.cos(a + turn), q = Math.sin(a + turn);
    return [[(at[0] + p * r - x) / s, (at[1] + q * r * C) / s, (at[2] + q * r * S - z) / s], [-q, p * C, p * S], [-p, -q * C - 0.8 * S, 0.8 * C - q * S]];
  });
  const mine = (k, fn) => k.in(x, 0, z, 0, fn, { s }), arms = (k, turn) => mine(k, () => k.in(0, y - 0.87, 0, 0, () => grips(k, 0, y, 0, o, hold(turn), 0, elbow)));
  mine(c, () => sit(c, 0, y, 0, o, { ...more, hold: [], arms: false }));
  if (c.loose) {
    const made = (fn) => { const k = new Clay(c.q); fn(k); return k.geometry(); };
    c.loose.push({ at, pitch, lock, wheel: made((k) => steering(k, r, col)), arms: TURNS.map((t) => made((k) => arms(k, t * lock))) });
  } else { c.in(...at, 0, () => steering(c, r, col), { pitch }); arms(c, 0); }
}
/** Lemon and green chillies on a thread, against the evil eye. */
function charm(c, x, y, z) {
  if (!c.mid) return;
  c.as('cloth').tube([[x, y + 0.3, z, 0.005], [x, y - 0.26, z, 0.005]], DARK, { seg: 5, sub: 1 }).as('plastic').ball(x, y - 0.3, z, 0.055, 0.065, 0.055, '#f2d21f', { seg: 14 });
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; c.tube([[x - s * 0.07, y - 0.19 + i * 0.07, z + 0.012, 0.012], [x, y - 0.205 + i * 0.07, z + 0.02, 0.017], [x + s * 0.09, y - 0.235 + i * 0.07, z + 0.005, 0.003]], i === 4 ? '#7a1f1a' : '#2f9a35', { seg: 9, sub: 4 }); }
}
const wiper = (c, x, y, z, w, tilt) => c.as('plastic').tube([[x, y, z, 0.009], [x + w * 0.6, y + 0.2, z - tilt * 0.2 + 0.01, 0.007]], DARK, { seg: 6, sub: 1 }).tube([[x + w * 0.25, y + 0.03, z + 0.008, 0.008], [x + w, y + 0.34, z - tilt * 0.34 + 0.008, 0.008]], DARK, { seg: 6, sub: 1 });
export const lamp = (c, x, y, z, r, dir = 1, col = LAMP, bezel = '#dfe4e7') => { c.as('chrome').tube([[x, y, z - dir * 0.06, r * 1.08], [x, y, z + dir * 0.012, r * 1.16]], bezel, { seg: 22, sub: 1, cap: 0.08 }).as('lamp').ball(x, y, z + dir * 0.012, r * 0.94, r * 0.94, r * 0.34, col, { seg: 18 }); };
/** Shiny ear-shaped mirrors on arms. */
const mirror = (c, s, x, y, z, w = 0.15, h = 0.26, out = 0.22) => { c.as('metal').tube([[s * x, y - h * 0.5, z - 0.05, 0.011], [s * (x + out), y - h * 0.55, z + 0.04, 0.011], [s * (x + out), y, z + 0.04, 0.011]], '#2a2d31', { seg: 7, sub: 4 }).as('plastic').box(s * (x + out), y - h / 2, z + 0.03, w, h, 0.06, DARK, { r: 0.028 }).as('chrome').box(s * (x + out), y - h * 0.42, z - 0.002, w * 0.84, h * 0.84, 0.01, '#b9cbd6', { r: 0.004 }); };
/** Black tassels that keep bad luck off the mirrors. */
const tassel = (c, x, y, z, l = 0.34) => { if (c.mid) for (let i = 0; i < 5; i++) c.as('cloth').tube([[x + (i - 2) * 0.006, y, z, 0.012], [x + (i - 2) * 0.022, y - l * 0.6, z - 0.01, 0.016], [x + (i - 2) * 0.028, y - l, z - 0.02, 0.004]], i === 2 ? RED : DARK, { seg: 7, sub: 3 }); };
/** Sugarcane, laid along z from z0 to z1. */
function cane(c, w, h, y, z0, z1) {
  const nx = Math.round(w / (c.hi ? 0.075 : c.mid ? 0.13 : 0.3)), ny = Math.max(1, Math.round(h / (c.hi ? 0.085 : c.mid ? 0.15 : 0.35))), cols = ['#8d7a3a', '#7f9a46', '#a08a45', '#6f8c3c', '#8a5a4a'];
  c.as('cloth').box(0, y, (z0 + z1) / 2, w * 0.92, h * 0.9, (z1 - z0) * 0.94, '#5f6b30', { r: 0.08 });
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (j < ny - 1 && i && i < nx - 1 && !c.hi) continue;
    const e = i * 13 + j * 7, x = -w / 2 + ((i + 0.5 + (j % 2) * 0.3) / nx) * w, Y = y + ((j + 0.5) / ny) * h + Math.sin(e) * 0.012, r = (w / nx) * 0.47, side = j === ny - 1 || !i || i === nx - 1, dz = Math.sin(e * 2.3) * 0.14, col = cols[e % 5];
    if (side) c.tube([[x, Y, z0 + dz, r], [x + Math.sin(e) * 0.03, Y + 0.015, (z0 + z1) / 2, r], [x + Math.cos(e) * 0.03, Y, z1 + dz, r]], (u) => (Math.sin(u * 95) > 0.93 ? '#d8cf9a' : col), { seg: 8, sub: c.hi ? 14 : 2, cap: 0.05 });
    else { c.tube([[x, Y, z0 + dz, r], [x, Y, z0 + 0.35, r]], col, { seg: 8, sub: 1, cap: 0.05 }); }
    if (c.mid) c.as('clay').tube([[x, Y, z0 + dz - 0.002, r * 0.86], [x, Y, z0 + dz - 0.004, r * 0.86]], '#efe6b8', { seg: 8, sub: 1, cap: 0.05 }).as('cloth');
  }
  if (c.mid) for (let k = 0; k < (c.hi ? 46 : 16); k++) { const x = (((k * 0.618) % 1) - 0.5) * w, Y = y + ((k * 0.38) % 1) * h * 1.1, l = 0.5 + (k % 4) * 0.12; c.cloth([[x, Y, z1], [x + Math.sin(k) * 0.12, Y + 0.12, z1 + l * 0.5], [x + Math.sin(k) * 0.26, Y - 0.12 - (k % 3) * 0.1, z1 + l]], [[0.014, 0, 0], [0.02, 0.004, 0], [0.002, 0, 0]], k % 3 ? '#7fa04a' : '#a5b35c', { nu: 8, nv: 2, out: [0, 1, 0] }); }
  for (const z of [z0 + 0.6, (z0 + z1) / 2, z1 - 0.6]) c.as('cloth').tube([[-w / 2 - 0.02, y, z, 0.014], [-w / 2 - 0.015, y + h, z, 0.014], [0, y + h + 0.045, z, 0.014], [w / 2 + 0.015, y + h, z, 0.014], [w / 2 + 0.02, y, z, 0.014]], '#caa866', { seg: 7, sub: 6 });
}

// --- the player's own ----------------------------------------------------------------------------------------------------
/** The driver for each hire, waving nothing but the wheel. */
const TAXI_MAN = { skin: SKIN[0], top: '#b08d57', sleeve: 0.8, tash: 1.8, hair: 'short', hat: cap('#8a6d3f'), face: 'smile' };
/**
 * Seats, dashboard and people inside an ordinary car, standing on its deck. S is the shape from carmodel.js.
 * belt(z) is the height of the deck.
 */
export function cabin(c, car, S, belt, who = 'plain') {
  const L = car.len, W = (car.wid / 2) * S.cab[5], z0 = S.cab[1] * L, z1 = S.cab[3] * L, seat = who === 'taxi' ? '#7d2620' : '#3d4248', y = belt(0.1) + 0.012, D = z1 - 0.12;
  c.as('plastic').sheet(8, 8, (u, v) => { const z = z0 - 0.2 + u * (D - z0 + 0.1), x = (v - 0.5) * 2 * W * 0.93; return [x, belt(z) + 0.012, z]; }, '#1b1d20', { out: [0, 1, 0] });
  c.tube([-0.93, -0.6, 0, 0.6, 0.93].map((u) => [u * W, y + 0.0, D - 0.12 - 0.17 * u * u, 0.12, 0.055]), '#23262a', { seg: 20, sub: 4, pow: 3, cap: 0.3 });
  if (!c.mid) return;
  const low = who.low || 0, rz = z0 + 0.12, Y = y - low;
  // The wheel and the hands on it stay behind the windscreen, however flat that is, and the seat goes with them.
  const wy = y + 0.085 - low * 0.55, r = low > 0.1 ? 0.15 : 0.165, zr = S.cab[2] * L, h = (wy + r + 0.12 - y) / (S.cab[4] - y), glass = lerp(z1, zr, h < 0.58 ? (h / 0.58) * 0.5 : 0.5 + ((h - 0.58) / 0.42) * 0.5);
  const Z = Math.min(D - 0.38, glass - 0.1, z0 + (z1 - z0) * 0.44 + 0.43), fz = Z - 0.43;
  c.as('cloth'); for (const s of [-1, 1]) c.box(s * W * 0.46, Y - 0.1, fz - 0.19, 0.44, 0.38, 0.1, seat, { r: 0.05 }).box(s * W * 0.46, Y + 0.26, fz - 0.2, 0.2, 0.14, 0.08, seat, { r: 0.04 }); c.box(0, Y - 0.1, rz - 0.12, W * 1.6, 0.36, 0.12, seat, { r: 0.05 });
  if (who === 'taxi') { c.as('cloth'); for (const s of [-1, 1]) c.box(s * W * 0.46, y + 0.12, fz - 0.185, 0.45, 0.16, 0.112, '#f1efe8', { r: 0.05 }); }
  const X = -W * 0.46, hip = y - 0.36 - low; // India: the wheel is on the right
  c.as('plastic').box(X, y - 0.06, (D - 0.1 + Z + 0.1) / 2, 0.36, 0.12, D - 0.2 - Z, '#23262a', { r: 0.04 }); // clocks
  atWheel(c, who === 'taxi' ? TAXI_MAN : { skin: SKIN[3], top: '#5a7fc0', hair: 'short', ...who }, [X, hip, fz - 0.03], { at: [X, wy, Z], r, pitch: 0.42, col: 0.2, up: 0.8, lock: 0.6 }, { s: 0.93, elbow: [0.9, -0.3, 0, 0.27], knees: false });
  if (who === 'taxi') {
    // Gods on the dashboard, a garland, the meter.
    c.as('gold').ball(0, y + 0.09, D - 0.12, 0.035, 0.045, 0.03, GOLD, { seg: 12 }).ball(0, y + 0.15, D - 0.12, 0.024, 0.026, 0.024, GOLD, { seg: 10 }).as('cloth'); flowers(c, Array.from({ length: 9 }, (_, i) => [-0.12 + i * 0.03, y + 0.08 - Math.sin((i / 8) * 3.14) * 0.03, D - 0.07]), 12, 0.013, ['#ff922b', '#ffd43b']);
    c.as('plastic').box(0.25, y + 0.045, D - 0.17, 0.17, 0.11, 0.08, DARK, { r: 0.015 }); c.art('meter', 0.25, y + 0.1, D - 0.213, 0.14, 0.085, Math.PI);
  }
}
/** Extra pieces for the cab: yellow number plates, radium strips, a lamp on the roof and what hangs about it. side(y, z) is half the width there, end(x, y, dir) where nose and tail are. */
export function dressTaxi(c, car, side, end) {
  const top = 1.5, RED = '#e0161f', YELLOW = '#ffd21f';
  c.as('plastic').box(0, top + 0.005, 0.02, 0.44, 0.03, 0.15, DARK, { r: 0.012 }).as('lamp').box(0, top + 0.03, 0.02, 0.4, 0.13, 0.12, '#fff3c9', { r: 0.04 });
  c.art('taxi', 0, top + 0.095, 0.083, 0.34, 0.1, 0).art('taxi', 0, top + 0.095, -0.043, 0.34, 0.1, Math.PI);
  // Radium: red and yellow reflecting tape along the doors, over the boot lid and under the grille.
  const tape = (n, P, w) => { for (let i = 0; i < n; i++) { const q = [P(i / n, 0), P((i + 1) / n, 0), P((i + 1) / n, w), P(i / n, w)]; c.plate(...q, i % 2 ? YELLOW : RED); } };
  c.as('paint');
  const n = c.mid ? 16 : 8;
  for (const s of [-1, 1]) tape(n, (u, h) => { const z = s < 0 ? -0.8 + u * 1.66 : 0.86 - u * 1.66, y = 0.53 + h; return [s * (side(y, z) + 0.008), y, z]; }, 0.09);
  tape(c.mid ? 8 : 4, (u, h) => { const x = 0.58 - u * 1.16, y = 0.395 + h; return [x, y, end(x, y, -1) - 0.01]; }, 0.05);
  for (const s of [-1, 1]) c.art('taxiside', s * (side(0.7, 0.42) + 0.012), 0.69, 0.42, 0.42, 0.084, s * 1.5708);
  c.art('mh12', 0, 0.42, end(0, 0.42, 1) + 0.024, 0.46, 0.112, 0).art('mh12', 0, 0.63, end(0, 0.63, -1) - 0.022, 0.46, 0.112, Math.PI);
  charm(c, 0.36, 0.3, end(0.36, 0.3, 1) + 0.03);
}

/** The truck's bed, for whatever it carries: height, middle, length and width. */
export const BED = { y: 1.02, z: -1.02, len: 3.7, wid: 1.92 };

/** A medium truck with a painted open body: bigger than a tempo, smaller than a lorry. body: the paint the player chooses; c: everything else. */
export function buildTruck(car, q = 1, all = null, tint = '#ffffff') {
  const L = car.len, W = car.wid / 2, r = car.wheel, wz = [car.wb / 2 + 0.25, -car.wb / 2 + 0.25], F = L / 2, B = -L / 2, back = 1.02;
  const body = all || new Clay(q), c = all || new Clay(q), lights = all || new Clay(q), tails = all || new Clay(q);
  if (!all) c.loose = []; // the player's own: the steering wheel moves
  const top = 2.3, belt = 1.46;
  body.as('paint').coach({ w: W * 2 - 0.06, front: F - 0.02, back, r: 0.2, rb: 0.07, trim: c, crown: 0.06, paint: () => tint,
    rows: [[0.6, 0.03], [0.68, 0], [1.3, 0], [belt, 0.012, 0.03], [1.9, 0.05, 0.13], [top - 0.1, 0.075, 0.2], [top - 0.03, 0.1, 0.24], [top, 0.17, 0.32]],
    arches: [[wz[0], r * 1.16, r + 0.02]],
    holes: [{ on: 'f', a: -W + 0.24, b: W - 0.24, y0: belt + 0.07, y1: 2.06 }, ...['l', 'r'].map((on) => ({ on, a: F - 0.42, b: back + 0.5, y0: belt + 0.05, y1: 2.04, open: true })), ...['l', 'r'].map((on) => ({ on, a: back + 0.4, b: back + 0.14, y0: belt + 0.05, y1: 2.04 })), { on: 'b', a: 0.55, b: -0.55, y0: 1.62, y1: 1.98 }] });
  // Inside: bench, dashboard with gods and flowers, the driver with his elbow out.
  const X = -0.46;
  c.as('plastic').box(0, 0.7, 1.95, W * 1.8, 0.08, 1.7, '#2a2d31', { r: 0.02 }).box(0, 1.2, F - 0.42, W * 1.78, 0.3, 0.36, '#4a2f22', { r: 0.07 }).as('cloth').box(0, 0.98, 1.42, W * 1.7, 0.18, 0.52, '#a61e1e', { r: 0.07 }).box(0, 1.12, 1.17, W * 1.7, 0.62, 0.14, '#a61e1e', { r: 0.06 });
  c.as('cloth').sheet(3, 12, (u, v) => [(v - 0.5) * W * 1.7, top - 0.16 - u * 0.1 - 0.03 * Math.abs(Math.sin(v * 25)) * u, F - 0.42 + u * 0.02], (u) => (u > 0.6 ? GOLD : '#c2255c'), { out: [0, 0, 1] });
  atWheel(c, { skin: SKIN[2], top: '#e9e2cf', sleeve: 0.8, tash: 2, hair: 'short', belly: 0.05, legs: '#3f6b8a', shoe: 'chappal', hat: (h) => { h.as('cloth').ring(0, 0.06, -0.01, 0.103, 0.02, '#c92a2a', { seg: 26, sx: 0.88 }).ball(0, 0.075, -0.012, 0.092, 0.05, 0.108, '#c92a2a', { seg: 18 }); } }, [X, 1.2, 1.5], { at: [X, 1.52, 2.0], r: 0.24, pitch: 0.85, col: 0.62 }, { knees: c.hi });
  if (c.mid) { c.as('gold').ball(0.05, 1.56, F - 0.4, 0.05, 0.06, 0.04, GOLD).ball(0.05, 1.64, F - 0.4, 0.032, 0.035, 0.032, GOLD); c.as('cloth'); flowers(c, Array.from({ length: 13 }, (_, i) => [-0.6 + i * 0.1, 2.02 - Math.sin(((i % 6) / 6) * 3.14) * 0.09, F - 0.3]), 22, 0.026, ['#ff922b', '#ffd43b', '#fffdf4']); }
  // Face: grille, lamps, bumper, painted eyebrow over the screen.
  c.as('plastic').box(0, 0.82, F - 0.05, W * 1.24, 0.44, 0.06, DARK, { r: 0.03 }); c.as('chrome'); for (let i = 0; i < 5; i++) c.box(0, 0.87 + i * 0.08, F - 0.012, W * 1.18, 0.028, 0.03, '#e4e9ec', { r: 0.012 }); c.box(0, 0.8, F - 0.02, W * 1.26, 0.03, 0.05, '#e4e9ec', { r: 0.012 }).box(0, 1.25, F - 0.02, W * 1.26, 0.03, 0.05, '#e4e9ec', { r: 0.012 });
  c.as('gold').ball(0, 1.06, F + 0.012, 0.085, 0.085, 0.022, GOLD, { seg: 24 });
  for (const s of [-1, 1]) {
    c.as('chrome').tube([[s * (W - 0.24), 0.96, F - 0.08, 0.125], [s * (W - 0.24), 0.96, F + 0.02, 0.135]], '#dfe4e7', { seg: 28, sub: 1, cap: 0.06 }); lights.ball(s * (W - 0.24), 0.96, F + 0.018, 0.108, 0.108, 0.036, '#ffffff', { seg: 24 });
    c.as('lamp').ball(s * (W - 0.2), 1.2, F - 0.02, 0.055, 0.035, 0.03, AMBER, { seg: 14 });
    // Stripes and flowers on the doors.
    c.as('paint'); for (const [y, h, col] of [[1.34, 0.045, GOLD], [1.27, 0.03, '#0e8f6e'], [0.74, 0.05, GOLD]]) c.box(s * (W - 0.027), y, (F + back) / 2 - 0.02 - (y < 1 ? 0.0 : 0), 0.014, h, y < 1 ? 0.001 : F - back - 0.36, col, { r: 0.005 });
    c.art('folk1', s * (W - 0.024), 1.04, back + 0.36, 0.42, 0.34, s * 1.5708);
    c.as('chrome').box(s * (W - 0.016), 1.4, back + 0.2, 0.02, 0.03, 0.15, '#e4e9ec', { r: 0.008 });
    if (c.mid) c.as('plastic').tube([[s * (W - 0.03), 0.72, back + 0.66, 0.004], [s * (W - 0.028), belt, back + 0.62, 0.004]], DARK, { seg: 4, sub: 1 }).tube([[s * (W - 0.03), 0.72, back + 0.08, 0.004], [s * (W - 0.028), belt, back + 0.08, 0.004]], DARK, { seg: 4, sub: 1 });
    mirror(c, s, W - 0.05, 1.86, F - 0.34, 0.16, 0.34, 0.2); tassel(c, s * (W + 0.15), 1.68, F - 0.3);
    c.as('plastic').box(s * (W - 0.12), 0.42, back + 0.3, 0.22, 0.05, 0.4, '#5b6167', { r: 0.015 });
    // Mudguards, flaps with a message, reflectors.
    c.as('plastic').sheet(c.seg(16, 6), 2, (u, v) => { const a = u * 2.7 + 0.22; return [s * (W - 0.02 - v * 0.34), r + Math.sin(a) * r * 1.2, wz[1] + Math.cos(a) * r * 1.2]; }, DARK, { out: [0, 1, 0] }).box(s * (W - 0.18), 0.13, wz[1] - r - 0.16, 0.34, 0.46, 0.02, '#101113', { r: 0.008 });
    c.art('nazar', s * (W - 0.18), 0.42, wz[1] - r - 0.174, 0.32, 0.07, Math.PI);
    tails.box(s * (W - 0.18), 0.6, B - 0.035, 0.22, 0.13, 0.05, all ? RED : '#ffffff', { r: 0.02 }); c.as('lamp').box(s * (W - 0.4), 0.6, B - 0.035, 0.14, 0.13, 0.05, AMBER, { r: 0.02 });
  }
  c.as('chrome').tube([[-W + 0.03, 0.56, F - 0.1, 0.07, 0.1], [-W + 0.2, 0.56, F + 0.05, 0.05, 0.11], [W - 0.2, 0.56, F + 0.05, 0.05, 0.11], [W - 0.03, 0.56, F - 0.1, 0.07, 0.1]], '#dfe4e7', { seg: 16, sub: 6 });
  c.art('mh12c', 0, 0.56, F + 0.108, 0.5, 0.12, 0); wiper(c, -0.55, belt + 0.06, F - 0.04, 0.36, 0.28); wiper(c, 0.1, belt + 0.06, F - 0.04, 0.36, 0.28);
  // The crown: a carved board on the roof with bulbs, kalash and flags.
  c.as('paint').box(0, top - 0.06, back + 0.52, W * 1.86, 0.48, 0.82, '#1d57c9', { r: 0.05, top: GOLD }).box(0, top + 0.4, back + 0.52, W * 1.94, 0.05, 0.9, GOLD, { r: 0.02 }).box(0, top - 0.07, back + 0.52, W * 1.94, 0.05, 0.9, GOLD, { r: 0.02 });
  for (let i = 0; i < 11; i++) c.as('lamp').ball(-W * 0.9 + (i / 10) * W * 1.8, top + 0.48, back + 0.92, 0.04, 0.045, 0.04, [RED, GOLD, '#2f9e44', '#4dabf7'][i % 4], { seg: 12 });
  c.as('gold').turn(0, back + 0.52, [[0.09, top + 0.44], [0.13, top + 0.51], [0.06, top + 0.6], [0.09, top + 0.64], [0.02, top + 0.74], [0.002, top + 0.82]], GOLD, { seg: 24 });
  for (const s of [-1, 1]) c.as('old').tube([[s * W * 0.84, top + 0.42, back + 0.2, 0.012], [s * W * 0.84, top + 0.94, back + 0.2, 0.01]], '#8a5a34', { seg: 7, sub: 1 }).as('cloth').sheet(6, 3, (u, v) => [s * W * 0.84, top + 0.92 - v * 0.24 * (1 - u) - u * 0.12, back + 0.2 - u * 0.4], '#f76707', { out: [1, 0, 0] });
  // Frame, tank, spare wheel, exhaust.
  c.as('metal'); for (const s of [-1, 1]) c.box(s * 0.36, 0.55, -0.4, 0.1, 0.2, L - 1.3, '#2a2d31', { r: 0.02 }); for (const z of [-2.6, -1.6, -0.5, 0.5]) c.box(0, 0.56, z, 0.7, 0.14, 0.1, '#2a2d31', { r: 0.02 });
  c.tube([[W - 0.22, 0.6, 0.62, 0.2], [W - 0.22, 0.6, -0.1, 0.2]], '#aab2b8', { seg: 26, sub: 1, cap: 0.25 }); if (c.mid) for (const z of [0.45, 0.05]) c.tube([[W - 0.22, 0.6, z, 0.206], [W - 0.22, 0.6, z - 0.05, 0.206]], '#5b6167', { seg: 26, sub: 1, cap: 0.02 });
  c.as('old').box(-W + 0.24, 0.42, 0.25, 0.36, 0.36, 0.7, '#0e8f6e', { r: 0.03 }).as('gold').box(-W + 0.055, 0.6, 0.25, 0.012, 0.06, 0.08, GOLD, { r: 0.004 });
  c.as('rubber').tube([[-W * 0.4, 0.42, B + 0.9, 0.05], [-W * 0.4, 0.42, B + 0.1, 0.05]], '#5c5550', { seg: 12, sub: 1 });
  for (const z of wz) c.as('metal').tube([[-W + 0.2, r, z, 0.05], [0, r, z, 0.05], [0.0, r, z, 0.05], [W - 0.2, r, z, 0.05]], '#33373b', { seg: 10, sub: 1 }).ball(0, r, z, 0.15, 0.14, 0.17, '#33373b', { seg: 16 });
  // The load bed: planks, painted walls, posts, chains and studs.
  const z0 = B + 0.02, z1 = back - 0.1, mid = (z0 + z1) / 2, len = z1 - z0, wall = 0.62;
  c.as('old').box(0, 0.8, mid, W * 2 - 0.02, 0.14, len, '#7a4a2a', { r: 0.02 }); for (let i = 0; i < 9; i++) c.box(-W + 0.13 + i * ((W * 2 - 0.26) / 8), 0.93, mid, (W * 2 - 0.26) / 8 - 0.012, 0.09, len - 0.06, i % 2 ? '#a9764a' : '#b98553', { r: 0.008 });
  for (const s of [-1, 1]) {
    c.as('paint').box(s * (W - 0.03), 1.0, mid, 0.06, wall, len, '#c9391f', { r: 0.012 }).box(s * (W - 0.03), 1.0 + wall, mid, 0.09, 0.05, len + 0.02, GOLD, { r: 0.018 }).box(s * (W - 0.02), 0.95, mid, 0.09, 0.06, len + 0.02, GOLD, { r: 0.018 });
    for (let i = 0; i <= 4; i++) { const z = z0 + 0.05 + (i / 4) * (len - 0.1), h = i % 4 ? wall + 0.12 : wall + 0.24; c.box(s * (W - 0.02), 0.86, z, 0.1, h, 0.08, i % 2 ? '#0e8f6e' : GOLD, { r: 0.02 }); if (!(i % 4)) c.as('gold').ball(s * (W - 0.02), 0.86 + h + 0.05, z, 0.05, 0.06, 0.05, GOLD, { seg: 14 }).as('paint'); }
    if (c.hi) for (let i = 0; i < 24; i++) c.as('chrome').ball(s * (W + 0.018), 0.98, z0 + 0.1 + (i / 23) * (len - 0.2), 0.008, 0.013, 0.013, '#eef2f5', { seg: 7 });
    if (c.hi) for (let i = 0; i < 15; i++) c.as('metal').ring(s * (W - 0.18), 1.72 - i * 0.038, B - 0.012, 0.02, 0.006, '#9aa2a8', { axis: i % 2 ? 'x' : 'z', seg: 10, tube: 5 });
  }
  c.as('paint').box(0, 1.0, z0 + 0.03, W * 2 - 0.04, wall, 0.06, '#c9391f', { r: 0.012 }).box(0, 1.0 + wall, z0 + 0.03, W * 2, 0.05, 0.09, GOLD, { r: 0.018 }).box(0, 1.0, z1 - 0.03, W * 2 - 0.02, 1.02, 0.06, '#0e8f6e', { r: 0.02 }).box(0, 2.0, z1 - 0.03, W * 2 + 0.02, 0.06, 0.1, GOLD, { r: 0.02 });
  c.art('peacock', 0, 1.8, z1 - 0.066, 0.76, 0.36, Math.PI).art('folk2', -0.68, 1.8, z1 - 0.066, 0.42, 0.34, Math.PI).art('folk3', 0.68, 1.8, z1 - 0.066, 0.42, 0.34, Math.PI);
  c.as('metal').box(0, 0.4, B - 0.02, W * 1.9, 0.17, 0.1, DARK, { r: 0.03 }); c.art('mh12c', 0, 0.68, B - 0.05, 0.46, 0.112, Math.PI);
  charm(c, 0, 0.34, F + 0.14); charm(c, W - 0.32, 0.72, B - 0.06);
  if (all) {
    // In traffic: one piece, wheels and all, with simpler painting.
    for (const s of [-1, 1]) { wz.forEach((z, i) => c.tyre(s * (W - 0.03 - (i ? 0.15 : 0.13)), r, z, r, i ? 0.3 : 0.26, { rim: '#f2c230', side: s })); ['folk1', 'lotusrow', 'folk2'].forEach((a, i) => c.art(a, s * (W + 0.004), 1.31, z0 + len * (0.2 + i * 0.3), 0.8, 0.4, (s * Math.PI) / 2)); }
    c.art('horn', 0, 1.31, z0 - 0.004, 1.2, 0.4, Math.PI); return null;
  }
  const decals = [panel(W * 1.9, wall - 0.02, 0, 1.32, z0 - 0.004, Math.PI, tailArt), panel(W * 1.86, 0.16, 0, 0.485, B - 0.074, Math.PI, bumperArt), panel(W * 1.76, 0.29, 0, top + 0.215, back + 0.936, 0, crownArt)];
  for (const s of [-1, 1]) decals.push(panel(len - 0.14, wall - 0.05, s * (W + 0.003), 1.32, mid, (s * Math.PI) / 2, sideArt));
  const wheel = (w, side) => { const k = new Clay(q); k.tyre(0, 0, 0, r, w, { rim: '#f2c230', side, spin: false }); return k; };
  return { S: { wheel: 'rally' }, body, extra: c, lights, tails, decals, wz, r, outer: [W - 0.03, W - 0.01], wheel };
}

/** The same truck, for other drivers. */
export function hireTruck(q, tint) { const c = new Clay(q); buildTruck(CAR.truck, q, c, tint); return c.geometry(); }

// --- traffic -----------------------------------------------------------------------------------------------------------------
/** Three wheels, black body, yellow hood. A parked one has nobody in it. */
export function rickshaw(parked = false, q = 1, i = 0) {
  const c = new Clay(q), Y = '#f7b916', K = '#1c1e21';
  c.tyre(0, 0.23, 0.92, 0.23, 0.1, { rim: '#c9ced1' }); for (const s of [-1, 1]) c.tyre(s * 0.56, 0.23, -0.74, 0.23, 0.11, { side: s, rim: '#c9ced1' });
  // The nose: a rounded steel shell under a curved screen.
  const shell = (y0, y1, w0, w1, d0, d1, z0, z1, col, opt = {}, a0 = 1.5708, pw = 0.82) => c.sheet(c.seg(12, 4), c.seg(30, 8), (u, v) => { const a = (v * 2 - 1) * a0, y = y0 + (y1 - y0) * u, w = w0 + (w1 - w0) * u, d = d0 + (d1 - d0) * u, s = Math.sin(a), k = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** pw * w, y, z0 + (z1 - z0) * u + Math.abs(k) ** pw * d]; }, col, { out: [0, 0, 1], ...opt });
  c.as('old'); shell(0.4, 0.92, 0.47, 0.6, 0.36, 0.38, 0.58, 0.56, (u) => (u > 0.8 ? Y : K));
  c.as('chrome'); shell(0.9, 0.935, 0.606, 0.612, 0.385, 0.385, 0.56, 0.556, '#dfe4e7');
  if (c.hi) c.as('dark'); if (c.hi) shell(0.95, 1.57, 0.585, 0.55, 0.355, 0.2, 0.56, 0.44, '#ffffff', { glass: true }, 1.35);
  c.as('plastic'); for (const s of [-1, 1]) c.tube([[s * 0.592, 0.93, 0.62, 0.024], [s * 0.585, 1.25, 0.56, 0.024], [s * 0.57, 1.6, 0.48, 0.024]], K, { seg: 10, sub: 4 }).tube([[s * 0.6, 0.36, 0.42, 0.02], [s * 0.6, 0.9, 0.4, 0.02], [s * 0.6, 1.59, 0.36, 0.02]], K, { seg: 9, sub: 3 });
  c.sheet(c.seg(18, 6), 6, (u, v) => { const a = -0.35 + u * 2.55, x = (v - 0.5) * 0.19; return [x, 0.23 + Math.sin(a) * 0.285 - Math.abs(x) * 0.25, 0.92 + Math.cos(a) * 0.285]; }, Y, { out: [0, 0.6, 0.6] });
  c.as('metal').tube([[0.075, 0.23, 0.92, 0.02], [0.08, 0.5, 0.82, 0.024]], '#5b6167', { seg: 9, sub: 1 });
  lamp(c, 0, 0.72, 0.945, 0.095); for (const s of [-1, 1]) { c.as('lamp').ball(s * 0.36, 0.72, 0.84, 0.045, 0.045, 0.03, AMBER, { seg: 12 }); mirror(c, s, 0.58, 1.2, 0.68, 0.1, 0.13, 0.12); }
  wiper(c, -0.12, 0.98, 0.94, 0.26, 0.28); c.art('mh12', 0, 0.572, 0.955, 0.32, 0.08, 0);
  // Floor, engine box and back.
  c.as('old').box(0, 0.32, 0.1, 1.24, 0.07, 1.16, K, { r: 0.02 }); for (const s of [-1, 1]) c.box(s * 0.62, 0.32, 0.1, 0.03, 0.12, 1.0, Y, { r: 0.012 });
  c.coach({ w: 1.3, front: -0.36, back: -1.22, r: 0.05, rb: 0.16, crown: 0.0, arches: [[-0.74, 0.285, 0.23]], rows: [[0.28, 0.02], [0.34, 0], [0.58, 0], [0.63, 0.02]], paint: (y) => (y > 0.55 ? Y : K) });
  if (c.mid) { c.as('plastic'); for (let k = 0; k < 5; k++) c.box(0, 0.42 + k * 0.045, -1.222, 0.6, 0.016, 0.014, '#4a4f55', { r: 0.005 }); }
  // The hood: canvas over bows, down to the waist at the back.
  const P = [[0.62, 1.6], [0.45, 1.71], [0.05, 1.775], [-0.5, 1.77], [-0.93, 1.66], [-1.13, 1.38], [-1.2, 1.06], [-1.21, 0.6]], at = (u) => { const t = u * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, a = P[k], b = P[k + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  c.as('plastic').sheet(c.seg(34, 8), c.seg(26, 7), (u, v) => { const [z, y] = at(u), a = v * 2 - 1, r = Math.abs(a) ** 7, bow = 0.012 * Math.cos(u * 31), side = u > 0.55; return [Math.sign(a) * (0.655 * Math.min(1, Math.abs(a) * 1.06)) * (1 - 0.03 * r), y - (side ? 0 : 0.1 * r) + bow * (1 - r) * (side ? 0 : 1), z + (side ? 0.13 * r : 0)]; }, (u, v) => (Math.abs(v - 0.5) > 0.47 || u < 0.03 ? tone(Y, 0.8) : Y), { out: [0, 1, 0] });
  for (const s of [-1, 1]) c.sheet(c.seg(12, 4), c.seg(10, 3), (u, v) => { const y = 0.6 + v * 1.04, zb = y > 1.38 ? -1.13 + ((y - 1.38) / 0.26) * 0.3 : -1.18 + (y - 0.84) * 0.09, zf = -0.6 - 0.16 * Math.sin(v * 3.14); return [s * 0.65, y, zf + (zb + 0.05 - zf) * u]; }, (u) => (u < 0.08 ? K : Y), { out: [s, 0, 0] });
  c.as('dark').box(0, 1.14, -1.212, 0.62, 0.27, 0.02, '#1b262c', { r: 0.008 }); c.art('auto', 0, 0.965, -1.222, 0.5, 0.11, Math.PI).art('mh12', 0, 0.62, -1.236, 0.36, 0.09, Math.PI);
  for (const s of [-1, 1]) c.as('lamp').ball(s * 0.46, 0.66, -1.2, 0.05, 0.07, 0.03, RED, { seg: 12 }).ball(s * 0.46, 0.54, -1.2, 0.04, 0.035, 0.03, AMBER, { seg: 12 });
  c.as('metal').tube([[-0.6, 0.36, -1.2, 0.022], [-0.4, 0.36, -1.3, 0.022], [0.4, 0.36, -1.3, 0.022], [0.6, 0.36, -1.2, 0.022]], '#c9ced1', { seg: 9, sub: 5 });
  // Seats, meter, handlebar, a string of flowers.
  c.as('cloth').box(0, 0.62, -0.66, 1.18, 0.15, 0.46, '#8a2a22', { r: 0.06 }).box(0, 0.76, -0.95, 1.18, 0.56, 0.12, '#8a2a22', { r: 0.055 }).box(0, 0.66, 0.12, 0.56, 0.12, 0.3, '#2b2d30', { r: 0.05 }).as('old').box(0, 0.38, 0.12, 0.4, 0.28, 0.24, K, { r: 0.03 });
  c.as('metal').tube([[0, 0.4, 0.62, 0.025], [0, 1.02, 0.52, 0.025]], '#3a3f45', { seg: 10, sub: 1 }).tube([[-0.3, 1.0, 0.42, 0.015], [0, 1.05, 0.54, 0.018], [0.3, 1.0, 0.42, 0.015]], '#3a3f45', { seg: 9, sub: 5 }); for (const s of [-1, 1]) c.as('rubber').tube([[s * 0.23, 1.017, 0.455, 0.021], [s * 0.34, 0.992, 0.4, 0.021]], DARK, { seg: 9, sub: 1 });
  c.as('plastic').box(0.42, 1.02, 0.55, 0.15, 0.13, 0.1, '#e9ecef', { r: 0.02 }); c.art('meter', 0.42, 1.085, 0.497, 0.13, 0.09, Math.PI);
  if (c.mid) { c.as('cloth'); flowers(c, Array.from({ length: 13 }, (_, k) => [-0.42 + k * 0.07, 1.585 - Math.sin((k / 12) * 3.14) * 0.05, 0.62]), 22, 0.019, ['#ff922b', '#ffd43b', '#fffdf4']); }
  if (!parked) {
    sit(c, 0, 0.75, 0.04, { skin: SKIN[1], top: '#b3925c', legs: '#8a7a55', tash: 1.4, hair: 'short', shoe: 'chappal', hat: i ? null : cap('#23272b') }, { lean: 0.1, hold: bar([0.23, 1.017, 0.455], [0.34, 0.992, 0.4]), L: [[0.09, 0.87, 0], [0.2, 0.9, 0.36], [0.2, 0.52, 0.36]], R: [[-0.09, 0.87, 0], [-0.2, 0.9, 0.36], [-0.2, 0.52, 0.36]] });
    if (i) for (const [x, p] of i === 1 ? [[0.27, PEOPLE[1]], [-0.27, PEOPLE[6]]] : [[0.1, PEOPLE[4]]]) sit(c, x, p.kid ? 0.72 : 0.84, -0.66, p, { L: [[0.09, 0.87, 0], [0.11, 0.86, 0.4], [0.11, 0.47, 0.42]], R: [[-0.09, 0.87, 0], [-0.11, 0.86, 0.4], [-0.11, 0.47, 0.42]] });
  }
  return c.geometry();
}

const helmet = (col, visor = true) => (h) => { h.as('paint').ball(0, 0.02, -0.012, 0.122, 0.142, 0.142, col, { seg: 26, to: 0.62 }); h.sheet(h.seg(8, 3), h.seg(20, 7), (u, v) => { const b = 0.95 + v * (6.283 - 1.9), a = 1.85 + u * 0.75; return [Math.sin(a) * Math.sin(b) * 0.124, 0.02 + Math.cos(a) * 0.15, Math.sin(a) * Math.cos(b) * 0.143 - 0.012]; }, col, { out: [0, 0, -1] }); h.as('plastic').ring(0, 0.004, -0.012, 0.128, 0.008, DARK, { seg: 26, tube: 6, sx: 0.96 }); if (visor) h.as('paint').sheet(h.seg(5, 2), h.seg(18, 6), (u, v) => { const b = (v - 0.5) * 2.3, k = 1 - ((v - 0.5) * 2) ** 2; return [Math.sin(b) * (0.121 + u * 0.004), 0.062 - u * 0.016 * k, Math.cos(b) * 0.138 - 0.012 + u * 0.055 * k]; }, tone(col, 0.72), { out: [0, 1, 0] }).as('plastic').sheet(h.seg(5, 2), h.seg(18, 6), (u, v) => { const b = (v - 0.5) * 2.3, k = 1 - ((v - 0.5) * 2) ** 2; return [Math.sin(b) * (0.121 + u * 0.004), 0.056 - u * 0.016 * k, Math.cos(b) * 0.138 - 0.012 + u * 0.054 * k]; }, DARK, { out: [0, -1, 0] }); };
const RIDERS = [
  { fem: true, skin: SKIN[3], top: '#e07a3a', legs: '#2b3a55', shoulder: 0.15, sleeve: 1.95, hair: 'pony', shoe: 'chappal', glasses: '#17191f', hat: helmet('#f06595') },
  { skin: SKIN[0], top: '#5a7fc0', legs: '#39424e', sleeve: 1.9, hair: 'short', tash: 1.3, hat: helmet('#c92a2a') },
  { skin: SKIN[2], top: '#f1efe8', legs: '#6b5a45', sleeve: 1.2, hair: 'bald', tash: 1.6, hairC: '#8f8a80', belly: 0.07, glasses: '#2a1c14', shoe: 'chappal' },
  { skin: SKIN[5], top: '#23272b', legs: '#3f5573', sleeve: 1.93, hair: 'short', beard: true, tash: 1, build: 1.08, hat: helmet('#101214', false) },
];
/** 0 a family scooter, 1 a commuter motorbike with a pillion rider, 2 an old steel scooter, 3 a heavy motorbike. */
export function scooter(i = 0, parked = false, q = 1) {
  const c = new Clay(q), k = i % 4, C = ['#1f8f98', '#c9391f', '#cfd6b8', '#1d2f4f'][k], bike = k % 2 === 1, lean = parked ? 0.14 : 0;
  c.in(0, 0, 0, 0, () => {
    const plate = (y, z) => c.art(['mh12b', 'mh14', 'mh12b', 'mh14'][k], 0, y, z, 0.24, 0.06, Math.PI);
    const guard = (z, R, r, a0, a1, w, col) => c.as('paint').sheet(c.seg(20, 6), c.seg(8, 3), (u, v) => { const a = a0 + (a1 - a0) * u, x = v * 2 - 1, e = R - 0.045 * x * x; return [x * w, r + Math.sin(a) * e, z + Math.cos(a) * e]; }, col, { out: [0, 1, 0] });
    if (!bike) {
      const r = 0.215; c.tyre(0, r, 0.62, r, 0.1, { rim: '#b9c0c6' }); c.tyre(0, r, -0.56, r, 0.105, { rim: '#b9c0c6' });
      // Leg shield, floorboard, and the swelling body behind.
      c.as('paint').sheet(c.seg(20, 5), c.seg(20, 6), (u, v) => { const x = v * 2 - 1, y = 0.27 + u * 0.62, w = 0.2 + 0.055 * Math.sin(u * 2.4), z = 0.47 - u * 0.12 + 0.05 * (1 - x * x) - 0.05 * Math.abs(x) ** 3; return [x * w, y - 0.03 * x * x * u, z]; }, C, { out: [0, 0, 1] });
      c.tube([[0, 0.31, 0.44, 0.17, 0.045], [0, 0.275, 0.25, 0.165, 0.035], [0, 0.275, -0.05, 0.16, 0.04], [0, 0.34, -0.2, 0.13, 0.07]], C, { seg: 20, sub: 5 }).as('rubber').box(0, 0.302, 0.16, 0.27, 0.014, 0.38, '#2b2d30', { r: 0.005 });
      c.as('paint').tube([[0, 0.5, -0.12, 0.1, 0.14], [0, 0.5, -0.24, 0.155, 0.19], [0, 0.49, -0.48, k ? 0.215 : 0.178, 0.2], [0, 0.53, -0.72, k ? 0.17 : 0.14, 0.155], [0, 0.59, -0.92, 0.075, 0.08]], C, { seg: 32, sub: 7 });
      guard(0.62, 0.275, r, 0.15, 2.35, 0.095, C);
      c.as('metal').tube([[0.075, r, 0.62, 0.017], [0.05, 0.5, 0.51, 0.02], [0, 0.82, 0.43, 0.026]], '#6d747a', { seg: 10, sub: 4 });
      c.as('paint').tube([[0, 0.8, 0.42, 0.06, 0.06], [0, 0.93, 0.42, 0.105, 0.075], [0, 0.99, 0.36, 0.09, 0.045]], C, { seg: 22, sub: 5 }); lamp(c, 0, 0.93, 0.5, 0.062);
      c.as('metal').tube([[-0.31, 1.0, 0.24, 0.0125], [-0.12, 0.99, 0.36, 0.014], [0.12, 0.99, 0.36, 0.014], [0.31, 1.0, 0.24, 0.0125]], '#3a3f45', { seg: 9, sub: 5 });
      c.as('plastic').tube([[0, 0.71, -0.06, 0.1, 0.03], [0, 0.735, -0.25, 0.135, 0.05], [0, 0.735, -0.5, 0.13, 0.05], [0, 0.765, -0.78, 0.1, 0.04]], k ? '#4a2a1c' : '#1b1d20', { seg: 24, sub: 6 });
      c.as('chrome').tube([[-0.13, 0.62, -0.78, 0.011], [-0.12, 0.76, -0.9, 0.011], [0, 0.78, -0.95, 0.011], [0.12, 0.76, -0.9, 0.011], [0.13, 0.62, -0.78, 0.011]], '#dfe4e7', { seg: 8, sub: 6 });
      c.as('lamp').ball(0, 0.62, -0.985, 0.075, 0.04, 0.025, RED, { seg: 14 }); for (const s of [-1, 1]) c.as('lamp').ball(s * 0.115, 0.6, -0.92, 0.03, 0.026, 0.025, AMBER, { seg: 10 }); plate(0.5, -0.985); c.as('plastic').box(0, 0.36, -0.965, 0.18, 0.18, 0.012, DARK, { r: 0.005 });
      c.as('metal').tube([[-0.13, 0.25, -0.3, 0.02], [-0.15, 0.24, -0.5, 0.042], [-0.15, 0.27, -0.85, 0.042]], '#9aa2a8', { seg: 14, sub: 5 });
      if (k) { c.as('chrome'); for (const s of [-1, 1]) c.ring(s * 0.2, 0.5, -0.5, 0.09, 0.006, '#dfe4e7', { axis: 'x', seg: 22, tube: 5 }); c.tyre(0, 0.55, -1.0, 0.16, 0.08, { spin: false }); } else c.as('chrome').tube([[-0.18, 0.55, -0.3, 0.004, 0.012], [-0.183, 0.57, -0.6, 0.004, 0.012], [-0.14, 0.6, -0.8, 0.004, 0.01]], '#eef2f5', { seg: 8, sub: 4 }).tube([[0.18, 0.55, -0.3, 0.004, 0.012], [0.183, 0.57, -0.6, 0.004, 0.012], [0.14, 0.6, -0.8, 0.004, 0.01]], '#eef2f5', { seg: 8, sub: 4 });
    } else {
      const heavy = k === 3, r = 0.3, S = '#6d747a'; c.tyre(0, r, 0.66, r, heavy ? 0.1 : 0.08, { rim: '#d5dbe0', style: 'spoke' }); c.tyre(0, r, -0.62, r, heavy ? 0.12 : 0.09, { rim: '#d5dbe0', style: 'spoke' });
      c.as(heavy ? 'chrome' : 'metal'); for (const s of [-1, 1]) c.tube([[s * 0.075, r, 0.66, 0.022], [s * 0.075, 0.6, 0.54, 0.024], [s * 0.07, 0.9, 0.42, 0.02]], heavy ? '#dfe4e7' : S, { seg: 11, sub: 2 }).tube([[s * 0.08, r, -0.62, 0.014], [s * 0.1, 0.62, -0.5, 0.022]], heavy ? '#dfe4e7' : S, { seg: 10, sub: 1 }).tube([[s * 0.08, r, -0.62, 0.015], [s * 0.08, 0.32, -0.12, 0.017]], S, { seg: 8, sub: 1 });
      if (c.hi) for (const s of [-1, 1]) for (let j = 0; j < 8; j++) c.ring(s * (0.083 + j * 0.0022), 0.35 + j * 0.034, -0.603 + j * 0.0125, 0.027, 0.006, C, { seg: 12, tube: 5 });
      // Frame, engine with fins, tank, seat.
      c.as('metal').tube([[0, 0.82, 0.42, 0.022], [0, 0.45, 0.3, 0.022], [0, 0.27, 0.1, 0.022], [0, 0.27, -0.2, 0.022], [0, 0.65, -0.35, 0.022]], '#1d1f22', { seg: 9, sub: 5 });
      c.box(0, 0.27, 0.02, 0.24, 0.2, 0.3, '#9aa2a8', { r: 0.05 }).ball(0.12, 0.36, -0.02, 0.035, 0.1, 0.11, '#c2c9ce', { seg: 18 }).ball(-0.12, 0.36, -0.02, 0.035, 0.1, 0.11, '#c2c9ce', { seg: 18 }); const n = c.hi ? 8 : 3; for (let j = 0; j < n; j++) c.box(0, 0.47 + (j / n) * 0.16, 0.08, heavy ? 0.19 : 0.16, 0.012, 0.18, '#aab2b8', { r: 0.004 }); c.box(0, 0.47, 0.08, 0.12, 0.17, 0.13, '#7d858b', { r: 0.02 });
      c.as('paint').tube([[0, 0.77, 0.37, 0.075, 0.075], [0, 0.785, 0.24, 0.145, 0.115], [0, 0.765, 0.05, 0.13, 0.105], [0, 0.73, -0.08, 0.08, 0.06]], heavy ? (u, v) => (Math.abs(v - 0.02) < 0.05 || Math.abs(v - 0.5) < 0.05 ? GOLD : C) : (u, v) => (v < 0.1 || v > 0.9 || (v > 0.4 && v < 0.6) ? '#f1f3f5' : C), { seg: 30, sub: 7 }).as('chrome').ball(0, 0.895, 0.2, 0.028, 0.014, 0.028, '#eef2f5', { seg: 12 });
      c.as('plastic').tube([[0, 0.755, -0.03, 0.08, 0.035], [0, 0.755, -0.2, 0.125, 0.05], [0, 0.765, -0.45, 0.12, 0.05], [0, 0.8, -0.72, 0.1, 0.045]], heavy ? '#5b3320' : '#1b1d20', { seg: 24, sub: 6 });
      for (const s of [-1, 1]) c.as('paint').tube([[s * 0.09, 0.62, -0.12, 0.02, 0.07], [s * 0.115, 0.61, -0.25, 0.03, 0.1], [s * 0.09, 0.64, -0.4, 0.015, 0.05]], C, { seg: 16, sub: 5 });
      guard(0.66, 0.35, r, 0.5, 2.4, 0.06, heavy ? C : '#17191b'); guard(-0.62, 0.36, r, 0.75, 3.05, 0.07, C);
      lamp(c, 0, 0.86, 0.56, heavy ? 0.095 : 0.08); c.as('paint').ball(0, 0.86, 0.48, 0.1, 0.1, 0.085, C, { seg: 20 });
      c.as('metal').tube([[-0.33, 0.98, 0.2, 0.0125], [-0.17, 1.0, 0.33, 0.0125], [0, 0.945, 0.41, 0.014], [0.17, 1.0, 0.33, 0.0125], [0.33, 0.98, 0.2, 0.0125]], '#c9d0d6', { seg: 9, sub: 6 }); c.as('chrome'); for (const s of [-1, 1]) c.tube([[s * 0.05, 0.96, 0.47, 0.035], [s * 0.05, 0.985, 0.44, 0.035]], DARK, { seg: 14, sub: 1, cap: 0.1 });
      c.as('chrome').tube([[-0.09, 0.5, 0.2, 0.021], [-0.14, 0.3, 0.24, 0.021], [-0.15, 0.24, 0.0, 0.022], [-0.15, 0.27, -0.4, heavy ? 0.045 : 0.036], [-0.15, 0.33, -0.88, heavy ? 0.045 : 0.036]], '#d5dbe0', { seg: 16, sub: 6 });
      c.as('lamp').ball(0, 0.72, -0.86, 0.055, 0.038, 0.03, RED, { seg: 14 }); for (const s of [-1, 1]) c.as('lamp').ball(s * 0.15, 0.68, -0.8, 0.032, 0.032, 0.032, AMBER, { seg: 10 }).as('metal').tube([[s * 0.04, 0.69, -0.8, 0.007], [s * 0.14, 0.68, -0.8, 0.007]], S, { seg: 6, sub: 1 }); c.as('plastic').box(0, 0.54, -0.945, 0.22, 0.13, 0.012, DARK, { r: 0.005 }); plate(0.6, -0.955);
      c.as('metal'); for (const s of [-1, 1]) c.tube([[s * 0.1, 0.3, 0.08, 0.012], [s * 0.25, 0.3, 0.08, 0.014]], DARK, { seg: 8, sub: 1 });
    }
    for (const s of [-1, 1]) { c.as('rubber').tube([[s * 0.24, bike ? 0.993 : 0.998, bike ? 0.275 : 0.285, 0.019], [s * 0.335, bike ? 0.978 : 1.0, bike ? 0.195 : 0.225, 0.019]], DARK, { seg: 9, sub: 1 }); c.as('metal').tube([[s * 0.2, 1.0, 0.31, 0.006], [s * 0.27, 1.16, 0.34, 0.006]], '#3a3f45', { seg: 6, sub: 1 }).as('plastic').ball(s * 0.285, 1.19, 0.335, 0.06, 0.04, 0.018, DARK, { seg: 14 }).as('chrome').ball(s * 0.285, 1.19, 0.322, 0.052, 0.033, 0.012, '#b9cbd6', { seg: 12 }); }
    if (parked) { c.as('metal').tube([[0.1, 0.28, -0.05, 0.012], [0.24, 0.035, 0.0, 0.012]], '#5b6167', { seg: 7, sub: 1 }); return; }
    const feet = bike ? [[0.09, 0.87, 0], [0.21, 0.83, 0.37], [0.2, 0.5, 0.18]] : [[0.09, 0.87, 0], [0.13, 0.86, 0.41], [0.12, 0.5, 0.33]], mir = (f) => f.map((p) => [-p[0], p[1], p[2]]);
    sit(c, 0, 0.83, bike ? -0.2 : -0.24, RIDERS[k], { hold: bike ? bar([0.24, 0.993, 0.275], [0.335, 0.978, 0.195]) : bar([0.24, 0.998, 0.285], [0.335, 1, 0.225]), L: feet, R: mir(feet) });
    if (k === 1) sit(c, 0, 0.86, -0.56, { ...PEOPLE[3], top: '#ffd43b', legs: '#7048e8', sleeve: 1.1, shoe: 'chappal', turn: -0.25 }, { reach: [[0.17, 0.28, 0.26], [0.17, 0.28, 0.26]], L: [[0.09, 0.87, 0], [0.23, 0.84, 0.32], [0.22, 0.46, 0.2]], R: [[-0.09, 0.87, 0], [-0.23, 0.84, 0.32], [-0.22, 0.46, 0.2]] });
    if (k === 2) { c.as('metal'); c.in(0, 0.3, 0.2, 0, () => c.turn(0, 0, [[0.05, 0], [0.105, 0.01], [0.115, 0.24], [0.085, 0.3], [0.06, 0.34], [0.07, 0.36]], '#c9d0d6', { seg: 22 })); } // milk, between his feet
  }, { roll: lean });
  return c.geometry();
}

/** Everything the two buses share. */
function busBody(c, { L, W, top, paint, windows, doors, wz, r, seat, skirt = 0.36, sill = 1.32, head: hd = 2.2 }) {
  const F = L / 2 - 0.05, B = -L / 2 + 0.05, holes = [];
  for (const [on, list] of [['l', windows.l], ['r', windows.r]]) for (const [a, b] of list) holes.push({ on, a, b, y0: sill, y1: hd, open: windows.open });
  for (const [a, b] of doors) holes.push({ on: 'l', a, b, y0: 0.52, y1: hd, open: true, frame: 0.022 });
  holes.push({ on: 'f', a: -W / 2 + 0.2, b: W / 2 - 0.2, y0: sill - 0.06, y1: hd + 0.06, frame: 0.022 }, { on: 'b', a: W / 2 - 0.35, b: -W / 2 + 0.35, y0: sill + 0.12, y1: hd, frame: 0.02 });
  c.as('paint').coach({ w: W, front: F, back: B, r: 0.2, rb: 0.16, crown: 0.07, paint, holes, arches: wz.map((z) => [z, r * 1.16, r]), rows: [[skirt, 0.03], [skirt + 0.08, 0], [sill, 0], [hd, 0.03, 0.1], [top - 0.14, 0.05, 0.13], [top - 0.05, 0.1, 0.17, 0.03], [top, 0.2, 0.28, 0.1]] });
  for (const z of wz) for (const s of [-1, 1]) { c.tyre(s * (W / 2 - 0.16), r, z, r, 0.26, { side: s, rim: '#c9ced1' }); if (z < 0) c.tyre(s * (W / 2 - 0.46), r, z, r, 0.24, { side: s }); }
  c.as('plastic').box(0, 0.72, (F + B) / 2, W - 0.14, 0.05, L - 0.4, '#3b3f44', { r: 0.01 }).box(0, 0.5, (F + B) / 2, W * 0.6, 0.22, L - 1, '#1b1d20', { r: 0.03 });
  for (const [a, b] of doors) { c.as('metal').box(W / 2 - 0.26, 0.4, (a + b) / 2, 0.42, 0.05, Math.abs(a - b), '#7d858b', { r: 0.01 }).box(W / 2 - 0.42, 0.56, (a + b) / 2, 0.34, 0.05, Math.abs(a - b), '#7d858b', { r: 0.01 }); for (const z of [a, b]) c.as('gold').tube([[W / 2 - 0.12, 0.62, z * 0.98 + (a + b) * 0.01, 0.016], [W / 2 - 0.12, 2.0, z * 0.98 + (a + b) * 0.01, 0.016]], '#f2c230', { seg: 8, sub: 1 }); }
  // Dashboard and driver, on the right.
  c.as('plastic').box(0, 1.0, F - 0.42, W - 0.3, 0.34, 0.5, '#2a2d31', { r: 0.08 }).as('cloth').box(-0.68, 1.0, F - 1.35, 0.52, 0.14, 0.5, '#33373b', { r: 0.05 }).box(-0.68, 1.1, F - 1.6, 0.52, 0.66, 0.1, '#33373b', { r: 0.05 });
  atWheel(c, { skin: SKIN[2], top: '#b3925c', tash: 1.7, belly: 0.05, hat: cap('#8a6d3f'), hair: 'short' }, [-0.68, 1.22, F - 1.32], { at: [-0.68, 1.5, F - 0.86], r: 0.25, pitch: 0.95, col: 0.5 }, { knees: false });
  const zs = []; for (let z = F - 2.35; z > B + 0.6; z -= 0.82) zs.push(z);
  cabinFull(c, zs, [-W / 2 + 0.36, -W / 2 + 0.83], 1.02, seat); cabinFull(c, zs.filter((z) => !doors.some(([a, b]) => z < Math.max(a, b) + 0.5 && z > Math.min(a, b) - 0.35)), [W / 2 - 0.36], 1.02, seat, 3);
  if (c.mid) { c.as('gold'); for (const x of [-0.35, 0.35]) c.tube([[x, 2.28, F - 1.8, 0.016], [x, 2.28, B + 0.5, 0.016]], '#f2c230', { seg: 8, sub: 1 }); }
  // Face and tail.
  for (const s of [-1, 1]) { lamp(c, s * (W / 2 - 0.34), 0.86, F + 0.0, 0.12); lamp(c, s * (W / 2 - 0.62), 0.86, F + 0.0, 0.085); c.as('lamp').ball(s * (W / 2 - 0.12), 0.9, F - 0.05, 0.06, 0.085, 0.05, AMBER, { seg: 14 }).box(s * (W / 2 - 0.2), 0.92, B - 0.0, 0.15, 0.3, 0.04, RED, { r: 0.018 }).box(s * (W / 2 - 0.2), 0.74, B - 0.0, 0.15, 0.13, 0.04, AMBER, { r: 0.018 }); mirror(c, s, W / 2 - 0.1, 1.98, F - 0.12, 0.2, 0.42, 0.2); wiper(c, s > 0 ? 0.1 : -0.85, sill - 0.02, F + 0.0, 0.62, 0.13); }
  c.as('metal').box(0, 0.4, F - 0.05, W - 0.1, 0.22, 0.2, '#3a3f45', { r: 0.06 }).box(0, 0.4, B + 0.04, W - 0.1, 0.2, 0.16, '#3a3f45', { r: 0.05 });
  return { F, B };
}
/** The city bus: red and cream, two doors, a lit route board. */
function cityBus(q = 1) {
  const c = new Clay(q), W = 2.5, red = '#d1242b', cream = '#f7f1e3', wz = [3.25, -2.9], pane = (from, n, w, gap) => Array.from({ length: n }, (_, k) => [from - k * (w + gap), from - k * (w + gap) - w]);
  const paint = (y, z) => (y > 2.74 ? cream : y > 2.32 ? red : y > 1.2 ? red : y > 1.12 ? '#ffd43b' : y > 0.98 && Math.sin(z * 1.2 + y * 6) > 0.2 ? '#f6a21d' : y < 0.5 ? '#3a3f45' : y > 0.98 ? red : cream); paint.cuts = [0.5, 0.98, 1.12, 1.2, 2.32, 2.74];
  const { F, B } = busBody(c, { L: 10.4, W, top: 3.08, wz, r: 0.47, seat: '#2456b8', paint, doors: [[4.55, 3.95], [0.55, -0.6]], windows: { l: [...pane(2.65, 1, 0.95, 0.12), ...pane(1.6, 1, 0.9, 0.12), ...pane(-0.8, 4, 0.92, 0.12)], r: pane(4.3, 8, 1.0, 0.13) } });
  c.as('plastic').box(0, 2.42, F - 0.13, 1.96, 0.34, 0.1, DARK, { r: 0.03 }); c.art('route', 0, 2.59, F - 0.075, 1.86, 0.285, 0, { pitch: -0.06 }).art('routeside', W / 2 - 0.018, 2.5, 3.2, 1.3, 0.2, 1.5708).art('route', 0, 2.46, B - 0.0, 1.5, 0.22, Math.PI);
  c.art('citybus', W / 2 + 0.004, 0.8, -4.0, 1.75, 0.246, 1.5708).art('citybus', -W / 2 - 0.004, 0.8, 0.5, 1.9, 0.268, -1.5708).art('mh12c', 0, 0.62, F + 0.056, 0.5, 0.12, 0).art('mh12c', 0, 0.62, B - 0.05, 0.5, 0.12, Math.PI).art('grille', 0, 1.0, B - 0.006, 1.2, 0.36, Math.PI);
  c.as('chrome').ball(0, 1.05, F + 0.008, 0.11, 0.11, 0.02, '#eef2f5', { seg: 24 });
  for (const z of [2.6, -0.4, -3.2]) c.as('metal').box(0, 3.08, z, 0.7, 0.1, 0.7, '#d8d2c2', { r: 0.04 });
  if (c.mid) for (const [a, b] of [[4.55, 3.95], [0.55, -0.6]]) for (const [z, t] of [[a, 1], [b, -1]]) c.as('paint').box(W / 2 - 0.13, 0.56, z - t * 0.05, 0.26, 1.6, 0.035, red, { r: 0.012 }); // folded doors
  if (c.mid) c.plainer(0.6, () => c.in(W / 2 - 0.34, 0.6, 0.0, 1.2, () => { const o = { skin: SKIN[1], top: '#7a3b8f', legs: '#2b3a55', sleeve: 0.75, hair: 'short', headY: 1.605 }; legs(c, o, { amp: 0 }); hips(c, o); shirt(c, o); head(c, o); arm(c, 1, o, 'down', { amp: 0 }); arm(c, -1, o, 'up', { amp: 0, grip: true }); }, { s: 0.95 })); // standing in the door, of course
  return c.geometry();
}
/** The red state-transport bus that goes everywhere. */
function stBus(q = 1) {
  const c = new Clay(q), W = 2.45, red = '#bf1f1a', cream = '#f4e6bd', wz = [3.05, -2.65], pane = (from, n, w, gap) => Array.from({ length: n }, (_, k) => [from - k * (w + gap), from - k * (w + gap) - w]);
  const paint = (y) => (y > 2.86 ? '#e9e2d0' : y > 2.3 ? red : y > 1.24 ? red : y > 1.02 ? cream : y > 0.98 ? DARK : red); paint.cuts = [0.98, 1.02, 1.24, 2.3, 2.86];
  const { F, B } = busBody(c, { L: 9.9, W, top: 2.98, wz, r: 0.48, seat: '#7d2620', paint, sill: 1.36, doors: [[-3.65, -4.35]], windows: { open: true, l: [...pane(4.1, 7, 0.9, 0.16)], r: pane(4.1, 8, 0.9, 0.16) } });
  if (c.mid) for (const [s, n] of [[1, 7], [-1, 8]]) for (let k = 0; k < n; k++) for (const y of c.hi ? [1.5, 1.62, 1.74] : [1.6]) c.as('metal').tube([[s * (W / 2 - 0.03), y, 4.1 - k * 1.06, 0.009], [s * (W / 2 - 0.03), y, 3.2 - k * 1.06, 0.009]], '#d5dbe0', { seg: 6, sub: 1 });
  c.as('paint').box(0, 2.4, F - 0.12, 1.9, 0.36, 0.12, cream, { r: 0.04 }); c.art('st', 0, 2.58, F - 0.055, 1.78, 0.276, 0).art('stside', W / 2 + 0.004, 0.8, 0.5, 2.0, 0.286, 1.5708).art('stside', -W / 2 - 0.004, 0.8, 0.5, 2.0, 0.286, -1.5708).art('st', 0, 2.5, B - 0.0, 1.4, 0.217, Math.PI).art('mh20', 0, 0.62, F + 0.056, 0.5, 0.12, 0).art('mh20', 0, 0.62, B - 0.05, 0.5, 0.12, Math.PI);
  c.as('plastic').box(0, 0.92, F + 0.0, 1.1, 0.3, 0.04, DARK, { r: 0.02 }); c.as('chrome'); for (let k = 0; k < 4; k++) c.box(0, 0.95 + k * 0.066, F + 0.022, 1.06, 0.022, 0.02, '#dfe4e7', { r: 0.008 });
  // Roof rack: rails, ladder, and everybody's luggage.
  c.as('metal'); const Y = 3.18; for (const s of [-1, 1]) { c.tube([[s * 0.86, Y, 1.9, 0.018], [s * 0.86, Y, -4.2, 0.018]], '#6c757d', { seg: 8, sub: 1 }); for (let z = 1.9; z > -4.3; z -= 1.22) c.tube([[s * 0.86, Y, z, 0.014], [s * 0.86, 2.96, z, 0.014]], '#6c757d', { seg: 7, sub: 1 }); c.tube([[0.35 + s * 0.17, 3.2, B - 0.08, 0.014], [0.35 + s * 0.17, 1.0, B - 0.08, 0.014]], '#6c757d', { seg: 7, sub: 1 }); }
  for (let z = 1.9; z > -4.3; z -= 0.61) c.tube([[-0.86, 3.04, z, 0.012], [0.86, 3.04, z, 0.012]], '#6c757d', { seg: 6, sub: 1 }); if (c.mid) for (let k = 0; k < 8; k++) c.tube([[0.18, 1.1 + k * 0.27, B - 0.08, 0.011], [0.52, 1.1 + k * 0.27, B - 0.08, 0.011]], '#6c757d', { seg: 6, sub: 1 });
  [[-0.45, 1.3, 0.7, 0.34, 0.5, '#8a5a34', 'old'], [0.35, 1.2, 0.8, 0.28, 0.6, '#2f7f86', 'metal'], [0.0, 0.3, 0.6, 0.4, 0.6, '#c9ad7c', 'cloth'], [-0.5, -0.6, 0.55, 0.3, 0.7, '#a61e4d', 'cloth'], [0.4, -0.8, 0.8, 0.45, 0.55, '#b98553', 'old'], [-0.3, -1.8, 0.75, 0.34, 0.6, '#4c5a70', 'cloth'], [0.45, -2.4, 0.6, 0.38, 0.7, '#c9ad7c', 'cloth'], [-0.4, -3.1, 0.8, 0.26, 0.55, '#2f7f86', 'metal']].forEach(([x, z, w, h, d, col, k], n) => { c.as(k).box(x, 3.05, z, w, h, d, col, { r: k === 'cloth' ? 0.12 : 0.03 }); if (c.mid) c.as('cloth').box(x + (n % 2 ? 0.12 : -0.1), 3.05, z, 0.025, h + 0.012, d + 0.012, '#f1e3bd', { r: 0.008 }); });
  c.in(0.05, 3.05, -4.0, 0.3, () => { c.as('old').turn(0, 0, [[0.18, 0], [0.24, 0.12], [0.26, 0.24], [0.02, 0.26]], '#b98a55', { seg: 24 }); for (let k = 0; k < 3; k++) c.as('cloth').ball(-0.1 + k * 0.1, 0.32, 0.02 * k, 0.075, 0.09, 0.1, ['#c9391f', '#fff4e0', '#5b3a22'][k], { seg: 12 }); }); // hens
  return c.geometry();
}
/** A van: one box, sliding door, milk to deliver. */
export function van(q = 1) {
  const c = new Clay(q), W = 1.88, F = 2.36, B = -2.36, wz = [1.52, -1.5], white = '#f3f5f4', blue = '#1971c2', top = 2.02;
  const paint = (y) => (y > 0.92 && y < 1.0 ? blue : y < 0.42 ? '#3a3f45' : white); paint.cuts = [0.42, 0.92, 1.0];
  c.as('paint').coach({ w: W, front: F, back: B, r: 0.26, rb: 0.14, crown: 0.06, paint, arches: wz.map((z) => [z, 0.37, 0.33]), rows: [[0.3, 0.05], [0.38, 0.01], [0.7, 0], [1.08, 0.015, 0.1], [1.32, 0.045, 0.3], [1.72, 0.1, 0.62], [1.9, 0.13, 0.76, 0.03], [1.98, 0.18, 0.84, 0.07], [top, 0.28, 0.98, 0.16]],
    holes: [{ on: 'f', a: -0.62, b: 0.62, y0: 1.14, y1: 1.76, frame: 0.02 }, { on: 'l', a: 1.6, b: 0.82, y0: 1.16, y1: 1.7 }, { on: 'r', a: 1.6, b: 0.82, y0: 1.16, y1: 1.7, open: true }, { on: 'l', a: 0.62, b: -0.32, y0: 1.16, y1: 1.7 }, { on: 'b', a: 0.66, b: -0.66, y0: 1.2, y1: 1.72 }] });
  for (const z of wz) for (const s of [-1, 1]) c.tyre(s * (W / 2 - 0.13), 0.32, z, 0.32, 0.19, { side: s, rim: '#d5dbe0' });
  c.as('plastic').box(0, 0.4, 0, W - 0.2, 0.06, 4.4, '#2a2d31', { r: 0.02 }).box(0, 0.84, F - 0.62, W - 0.28, 0.24, 0.4, '#33373b', { r: 0.08 }).box(0, 0.44, 0.5, W - 0.16, 1.0, 0.04, '#5b6167', { r: 0.01 });
  c.as('cloth'); for (const s of [-1, 1]) c.box(s * 0.42, 0.66, 1.02, 0.5, 0.14, 0.48, '#3d4248', { r: 0.05 }).box(s * 0.42, 0.76, 0.76, 0.5, 0.6, 0.11, '#3d4248', { r: 0.05 });
  atWheel(c, { skin: SKIN[0], top: '#2f9e44', sleeve: 0.75, hair: 'short', tash: 1, hat: topi }, [-0.42, 0.88, 1.03], { at: [-0.42, 1.16, 1.5], r: 0.19, pitch: 0.7, col: 0.45, up: 0.6 }, { knees: c.hi });
  // Cans of milk by the window.
  c.as('metal'); for (let k = 0; k < 3; k++) c.turn(0.5, 0.2 - k * 0.36, [[0.13, 0.46], [0.16, 0.48], [0.165, 0.9], [0.1, 1.04], [0.095, 1.14], [0.125, 1.18], [0.11, 1.24], [0.001, 1.25]], '#c9d0d6', { seg: 24 });
  for (const s of [-1, 1]) {
    lamp(c, s * 0.66, 0.74, F - 0.005, 0.105); c.as('lamp').ball(s * 0.84, 0.74, F - 0.12, 0.045, 0.06, 0.06, AMBER, { seg: 12 }).box(s * 0.8, 0.72, B - 0.0, 0.13, 0.36, 0.04, RED, { r: 0.02 }).box(s * 0.8, 1.02, B - 0.004, 0.12, 0.08, 0.04, AMBER, { r: 0.016 }); mirror(c, s, W / 2 - 0.07, 1.26, F - 0.55, 0.13, 0.17, 0.12);
    if (c.mid) { c.as('plastic'); for (const z of [1.75, 0.72, -0.42]) c.tube([[s * (W / 2 + 0.001), 0.46, z, 0.004], [s * (W / 2 - 0.01), 1.12, z, 0.004]], '#5b6167', { seg: 4, sub: 1 }); c.as('metal').box(s * (W / 2 + 0.008), 0.985, 0.86, 0.02, 0.03, 0.12, DARK, { r: 0.008 }).box(s * (W / 2 + 0.004), 1.075, -1.25, 0.014, 0.022, 1.5, '#7d858b', { r: 0.006 }); }
    c.art('dairy', s * (W / 2 - 0.02), 1.42, -1.38, 1.42, 0.46, s * 1.5708, { pitch: -0.13 });
  }
  c.art('dairy', 0, 0.98, B - 0.012, 0.9, 0.29, Math.PI).art('mh14', 0, 0.55, F + 0.02, 0.44, 0.107, 0).art('mh14', 0, 0.62, B - 0.012, 0.44, 0.107, Math.PI);
  c.as('plastic').box(0, 0.33, F - 0.03, W - 0.16, 0.15, 0.14, '#4a4f55', { r: 0.05 }).box(0, 0.33, B + 0.03, W - 0.12, 0.15, 0.14, '#4a4f55', { r: 0.05 }).box(0, 0.7, F - 0.005, 0.8, 0.1, 0.03, DARK, { r: 0.012 }); wiper(c, -0.4, 1.12, F - 0.12, 0.34, 0.75); wiper(c, 0.08, 1.12, F - 0.12, 0.34, 0.75);
  return c.geometry();
}
/** A goods lorry with every panel painted. */
function lorry(q = 1) {
  const c = new Clay(q), W = 2.44, F = 3.84, B = -3.86, back = 1.75, top = 2.62, wz = [2.85, -1.85, -2.95], r = 0.48, orange = '#e8590c', paint = (y) => (y > 1.42 && y < 1.5 ? GOLD : y < 0.72 ? '#23272b' : y > 2.3 ? '#1d57c9' : orange); paint.cuts = [0.72, 1.42, 1.5, 2.3];
  c.as('paint').coach({ w: W - 0.08, front: F, back, r: 0.2, rb: 0.08, crown: 0.05, paint, arches: [[wz[0], r * 1.15, r]], rows: [[0.6, 0.03], [0.68, 0], [1.5, 0, 0.02], [2.2, 0.04, 0.12], [top - 0.08, 0.07, 0.16], [top, 0.15, 0.24]], holes: [{ on: 'f', a: -0.98, b: 0.98, y0: 1.62, y1: 2.26, frame: 0.022 }, ...['l', 'r'].map((on) => ({ on, a: 3.4, b: 2.3, y0: 1.6, y1: 2.24, open: true }))] });
  for (const z of wz) for (const s of [-1, 1]) { c.tyre(s * (W / 2 - 0.17), r, z, r, 0.25, { side: s, rim: z > 0 ? '#c92a2a' : '#f2c230' }); if (z < 0) c.tyre(s * (W / 2 - 0.46), r, z, r, 0.24, { side: s }); }
  c.as('plastic').box(0, 0.86, 2.75, W - 0.24, 0.08, 1.9, '#2a2d31', { r: 0.02 }).box(0, 1.34, F - 0.38, W - 0.3, 0.26, 0.4, '#4a2f22', { r: 0.07 }).as('cloth').box(0, 1.12, 2.22, W - 0.4, 0.16, 0.5, '#1d57c9', { r: 0.06 }).box(0, 1.24, 1.95, W - 0.4, 0.7, 0.12, '#1d57c9', { r: 0.05 });
  atWheel(c, { skin: SKIN[4], top: '#c9d8b0', sleeve: 0.7, tash: 2.1, beard: true, hat: (h) => h.as('cloth').ball(0, 0.066, -0.012, 0.1, 0.07, 0.116, '#7048e8').ring(0, 0.055, -0.012, 0.106, 0.022, '#5f3dc4', { seg: 24, sx: 0.88 }) }, [-0.6, 1.34, 2.3], { at: [-0.6, 1.65, 2.8], r: 0.27, pitch: 0.95, col: 0.7 }, { knees: false });
  if (c.mid) c.plainer(0.5, () => sit(c, 0.62, 1.34, 2.3, PEOPLE[7], { knees: false }));
  if (c.mid) { c.as('cloth'); flowers(c, Array.from({ length: 19 }, (_, i) => [-0.9 + i * 0.1, 2.2 - Math.sin(((i % 6) / 6) * 3.14) * 0.11, F - 0.02]), 34, 0.033, ['#ff922b', '#ffd43b', '#fffdf4']); }
  // Face.
  c.as('plastic').box(0, 0.94, F - 0.01, 1.3, 0.42, 0.05, DARK, { r: 0.03 }); c.as('chrome'); for (let k = 0; k < 5; k++) c.box(0, 0.98 + k * 0.075, F + 0.02, 1.24, 0.026, 0.025, '#e4e9ec', { r: 0.01 });
  for (const s of [-1, 1]) { lamp(c, s * 0.88, 1.14, F + 0.01, 0.125); c.as('lamp').ball(s * 1.05, 1.34, F - 0.08, 0.05, 0.05, 0.05, AMBER, { seg: 12 }); mirror(c, s, W / 2 - 0.1, 2.02, F - 0.2, 0.18, 0.4, 0.22); tassel(c, s * (W / 2 + 0.12), 1.8, F - 0.16, 0.42); c.art('folk2', s * (W / 2 - 0.036), 1.08, 2.0, 0.44, 0.52, s * 1.5708); wiper(c, s > 0 ? 0.1 : -0.8, 1.58, F + 0.0, 0.5, 0.17); c.as('metal').box(s * (W / 2 - 0.15), 0.44, 2.05, 0.26, 0.05, 0.4, '#5b6167', { r: 0.012 }); }
  c.as('paint').box(0, 0.56, F + 0.02, W - 0.04, 0.26, 0.16, GOLD, { r: 0.05 }); c.art('goods', 0, 0.69, F + 0.104, 1.3, 0.2, 0).art('mh42', -0.88, 0.69, F + 0.104, 0.42, 0.102, 0);
  c.as('paint').box(0, top - 0.02, 2.5, W - 0.22, 0.36, 0.9, '#0e8f6e', { r: 0.04, top: GOLD }); c.art('horn', 0, top + 0.16, 2.955, 1.8, 0.3, 0); for (let k = 0; k < 9; k++) c.as('lamp').ball(-0.96 + k * 0.24, top + 0.38, 2.88, 0.045, 0.05, 0.045, [RED, GOLD, '#2f9e44', '#4dabf7'][k % 4], { seg: 12 });
  // Chassis.
  c.as('metal'); for (const s of [-1, 1]) c.box(s * 0.42, 0.66, -0.7, 0.11, 0.24, 6.2, '#2a2d31', { r: 0.02 }); c.tube([[0.92, 0.7, 1.2, 0.24], [0.92, 0.7, 0.2, 0.24]], '#aab2b8', { seg: 26, sub: 1, cap: 0.2 }); c.as('old').box(-0.94, 0.48, 0.7, 0.4, 0.42, 0.9, '#a61e4d', { r: 0.03 }); for (const s of [-1, 1]) for (const z of [-1.2, -3.55]) c.as('plastic').box(s * (W / 2 - 0.3), 0.2, z, 0.52, 0.56, 0.02, '#101113', { r: 0.008 });
  // The painted body: posts, beams, panels, all round.
  const z0 = B, z1 = back - 0.12, y0 = 1.02, H = 1.5, n = 6, len = z1 - z0, zm = (z0 + z1) / 2, art = ['folk1', 'folk2', 'folk3', 'folk1', 'folk3', 'folk2'];
  c.as('old').box(0, y0 - 0.1, zm, W, 0.12, len, '#7a4a2a', { r: 0.02 });
  for (const s of [-1, 1]) {
    const X = s * (W / 2 - 0.05); c.as('paint').box(X, y0, zm, 0.06, H, len, '#c9391f', { r: 0.012 }); for (const y of [y0 - 0.02, y0 + 0.68, y0 + H - 0.04]) c.box(X + s * 0.012, y, zm, 0.09, 0.08, len + 0.03, GOLD, { r: 0.022 });
    for (let k = 0; k <= n; k++) c.box(X + s * 0.012, y0 - 0.05, z0 + 0.05 + (k / n) * (len - 0.1), 0.1, H + 0.12, 0.09, k % 2 ? '#0e8f6e' : '#1d57c9', { r: 0.022 });
    for (let k = 0; k < n; k++) { const z = z0 + 0.05 + ((k + 0.5) / n) * (len - 0.1); c.art(art[k], X + s * 0.036, y0 + 0.37, z, len / n - 0.16, 0.56, s * 1.5708).art(k % 2 ? 'peacock' : art[(k + 1) % 6], X + s * 0.036, y0 + 1.09, z, len / n - 0.16, 0.66, s * 1.5708); }
  }
  c.as('paint').box(0, y0, z0 + 0.03, W - 0.06, H, 0.06, '#c9391f', { r: 0.012 }).box(0, y0, z1 - 0.03, W - 0.06, H + 0.25, 0.06, '#0e8f6e', { r: 0.02 }); for (const y of [y0 - 0.02, y0 + 0.42, y0 + H - 0.04]) c.box(0, y, z0 + 0.0, W + 0.02, 0.08, 0.08, GOLD, { r: 0.022 });
  c.art('horn', 0, y0 + 0.24, z0 - 0.008, 2.1, 0.34, Math.PI).art('peacock', 0, y0 + 0.96, z0 - 0.008, 1.0, 0.86, Math.PI).art('folk1', -0.84, y0 + 0.96, z0 - 0.008, 0.6, 0.86, Math.PI).art('folk3', 0.84, y0 + 0.96, z0 - 0.008, 0.6, 0.86, Math.PI);
  for (const s of [-1, 1]) c.as('lamp').box(s * 0.98, 0.72, z0 - 0.02, 0.26, 0.14, 0.05, RED, { r: 0.02 }).box(s * 0.72, 0.72, z0 - 0.02, 0.16, 0.14, 0.05, AMBER, { r: 0.02 }); c.as('metal').box(0, 0.5, z0 - 0.0, W - 0.1, 0.17, 0.1, DARK, { r: 0.03 }); c.art('nazar', 0, 0.585, z0 - 0.054, 1.1, 0.145, Math.PI).art('mh42', 0, 0.79, z0 - 0.01, 0.46, 0.112, Math.PI);
  // Sacks under a tied tarpaulin.
  c.as('cloth').sheet(c.seg(30, 7), c.seg(30, 7), (u, v) => { const x = v * 2 - 1, z = z0 + 0.1 + u * (len - 0.24), e = Math.max(0, Math.min(1, Math.sin(u * 3.1416) * 4)), l = 0.05 * Math.sin(u * 21) * Math.cos(x * 6) + 0.03 * Math.sin(x * 13 + u * 9); return [x * (W / 2 - 0.1), y0 + H - 0.14 + (0.5 + l) * e ** 0.5 * (1 - Math.abs(x) ** 3.2), z]; }, (u, v) => (Math.sin(v * 40) > 0.85 ? '#1b5e8c' : '#2277ad'), { out: [0, 1, 0] }); if (c.mid) for (let k = 0; k < 6; k++) { const z = z0 + 0.6 + k * 0.84; c.tube([[-W / 2 + 0.06, y0 + H, z, 0.012], [-0.7, y0 + H + 0.34, z, 0.012], [0, y0 + H + 0.42, z + 0.02, 0.012], [0.7, y0 + H + 0.34, z, 0.012], [W / 2 - 0.06, y0 + H, z, 0.012]], '#e9d3a0', { seg: 6, sub: 5 }); }
  return c.geometry();
}
/** A tractor pulling a trolley piled with sugarcane. */
export function tractor(q = 1) {
  const c = new Clay(q), C = '#d1242b';
  for (const s of [-1, 1]) {
    c.tyre(s * 0.76, 0.76, 1.3, 0.76, 0.34, { side: s, rim: '#f2c230' }); c.tyre(s * 0.62, 0.4, 3.22, 0.4, 0.2, { side: s, rim: '#f2c230' }); c.tyre(s * 0.86, 0.45, -2.05, 0.45, 0.22, { side: s, rim: '#c9ced1' }); c.tyre(s * 0.86, 0.45, -3.05, 0.45, 0.22, { side: s, rim: '#c9ced1' });
    if (c.mid) for (let k = 0; k < (c.hi ? 22 : 12); k++) { const n = c.hi ? 22 : 12, a = (k / n) * 6.283; const w = c.wheel; c.wheel = [0.76, 1.3, 1 / 0.76]; for (const e of [-1, 1]) c.as('rubber').in(s * 0.76 + e * 0.08, 0.76 + Math.sin(a + e * 0.07) * 0.765, 1.3 + Math.cos(a + e * 0.07) * 0.765, 0, () => c.box(0, -0.025, 0, 0.17, 0.05, 0.06, '#17181a', { r: 0 }), { pitch: -a + 1.5708 }); c.wheel = w; }
    // Curved mudguards with a lamp and a seat-side handle.
    c.as('paint').sheet(c.seg(18, 6), c.seg(6, 2), (u, v) => { const a = 0.35 + u * 2.35; return [s * (0.52 + v * 0.44), 0.76 + Math.sin(a) * 0.87, 1.3 + Math.cos(a) * 0.87]; }, C, { out: [0, 1, 0] }).sheet(c.seg(18, 6), 2, (u, v) => { const a = 0.35 + u * 2.35, R = 0.87 - v * 0.2; return [s * 0.52, 0.76 + Math.sin(a) * R, 1.3 + Math.cos(a) * R]; }, tone(C, 0.8), { out: [-s, 0, 0] });
    c.as('lamp').ball(s * 0.88, 1.6, 0.92, 0.05, 0.05, 0.03, RED, { seg: 12 }).ball(s * 0.88, 1.58, 1.9, 0.05, 0.05, 0.04, AMBER, { seg: 12 });
  }
  // Bonnet, grille, engine, exhaust.
  c.as('paint').tube([[0, 1.2, 1.95, 0.29, 0.3], [0, 1.2, 2.3, 0.3, 0.29], [0, 1.17, 3.0, 0.28, 0.27], [0, 1.12, 3.42, 0.25, 0.24]], (u, v) => (v > 0.96 || v < 0.04 || (v > 0.46 && v < 0.54) ? '#f1f3f5' : C), { seg: 40, sub: 6, pow: 3.4, cap: 0.16 }).as('plastic').box(0, 0.92, 3.43, 0.4, 0.38, 0.05, DARK, { r: 0.03 }); if (c.mid) { c.as('chrome'); for (let k = 0; k < 7; k++) c.box(0, 0.96 + k * 0.046, 3.462, 0.36, 0.012, 0.012, '#c9d0d6', { r: 0.004 }); } for (const s of [-1, 1]) lamp(c, s * 0.28, 1.0, 3.42, 0.075);
  c.as('metal').box(0, 0.58, 2.62, 0.42, 0.42, 1.5, '#4a4f55', { r: 0.06 }).box(0, 0.5, 1.5, 0.5, 0.5, 1.0, '#3a3f45', { r: 0.08 }).tube([[-0.6, 0.42, 3.22, 0.05], [0, 0.55, 3.22, 0.06], [0.6, 0.42, 3.22, 0.05]], '#3a3f45', { seg: 12, sub: 4 }).tube([[-0.62, 0.76, 1.3, 0.09], [0, 0.76, 1.3, 0.09], [0.01, 0.76, 1.3, 0.09], [0.62, 0.76, 1.3, 0.09]], '#3a3f45', { seg: 14, sub: 1 });
  if (c.mid) { for (let k = 0; k < 4; k++) for (const s of [-1, 1]) c.tube([[s * 0.2, 0.92, 2.1 + k * 0.2, 0.025], [s * 0.27, 0.8, 2.1 + k * 0.2, 0.025], [s * 0.24, 0.66, 2.1 + k * 0.2, 0.025]], k % 2 ? '#8d959b' : '#6d747a', { seg: 9, sub: 3 }); }
  c.as('rubber').tube([[0.2, 1.4, 2.75, 0.035], [0.2, 1.72, 2.75, 0.052], [0.2, 2.0, 2.75, 0.052], [0.2, 2.1, 2.75, 0.026], [0.2, 2.42, 2.72, 0.026], [0.2, 2.48, 2.64, 0.026]], '#2a2d31', { seg: 14, sub: 5 });
  // The farmer at the wheel, garland on the bonnet.
  c.as('plastic').tube([[0, 1.05, 1.95, 0.03], [0, 1.3, 1.8, 0.03]], DARK, { seg: 9, sub: 1 }).box(0, 1.24, 1.86, 0.4, 0.2, 0.14, DARK, { r: 0.04 });
  c.as('cloth').box(0, 1.12, 1.02, 0.48, 0.1, 0.42, DARK, { r: 0.05 }).box(0, 1.18, 0.8, 0.48, 0.34, 0.09, DARK, { r: 0.045 }); atWheel(c, { skin: SKIN[2], top: '#faf7ee', legs: '#f3ecd9', sleeve: 1.2, tash: 2.2, hairC: '#5b534c', shoe: 'chappal', hat: (h) => h.as('cloth').ball(0, 0.07, -0.012, 0.102, 0.075, 0.118, '#ff7a1a').ring(0, 0.052, -0.012, 0.108, 0.024, '#ff7a1a', { seg: 26, sx: 0.88 }).ring(0, 0.09, -0.012, 0.09, 0.022, '#e8590c', { seg: 24, sx: 0.88 }) }, [0, 1.3, 1.05], { at: [0, 1.57, 1.53], r: 0.21, pitch: 0.95, col: 0.36 }, { L: [[0.09, 0.87, 0], [0.24, 0.86, 0.4], [0.27, 0.45, 0.5]], R: [[-0.09, 0.87, 0], [-0.24, 0.86, 0.4], [-0.27, 0.45, 0.5]] });
  c.as('metal').box(0, 0.78, 1.6, 1.1, 0.04, 0.5, '#5b6167', { r: 0.01 }); if (c.mid) { c.as('cloth'); flowers(c, Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * 3.1416; return [Math.cos(a) * 0.32, 1.12 + Math.sin(a) * 0.36, 3.2]; }), 24, 0.03, ['#ff922b', '#ffd43b', '#fffdf4']); }
  // Trolley.
  c.as('metal').tube([[0, 0.62, 0.55, 0.05], [0, 0.68, -0.5, 0.06]], '#3a3f45', { seg: 12, sub: 1 }).tube([[-0.86, 0.45, -2.05, 0.05], [0.86, 0.45, -2.05, 0.05]], '#3a3f45', { seg: 10, sub: 1 }).tube([[-0.86, 0.45, -3.05, 0.05], [0.86, 0.45, -3.05, 0.05]], '#3a3f45', { seg: 10, sub: 1 }); for (const s of [-1, 1]) c.box(s * 0.45, 0.62, -2.3, 0.1, 0.16, 3.6, '#2a2d31', { r: 0.02 });
  c.as('old').box(0, 0.78, -2.3, 1.94, 0.1, 3.66, '#1d57c9', { r: 0.02 }); for (const s of [-1, 1]) { c.box(s * 0.95, 0.86, -2.3, 0.05, 0.5, 3.66, '#1d57c9', { r: 0.012 }).box(s * 0.96, 1.33, -2.3, 0.08, 0.06, 3.7, GOLD, { r: 0.02 }); for (let k = 0; k < 6; k++) c.box(s * 0.97, 0.84, -4.05 + k * 0.7, 0.06, 0.5, 0.07, k % 2 ? GOLD : '#c92a2a', { r: 0.014 }); c.art('jai', s * 0.98, 1.1, -2.3, 1.3, 0.24, s * 1.5708); c.as('lamp').ball(s * 0.82, 0.76, -4.16, 0.06, 0.05, 0.03, RED, { seg: 12 }).as('old'); }
  c.as('sign').box(0, 0.6, -4.13, 0.5, 0.13, 0.02, '#ffffff', { r: 0.005 }); c.art('mh42', 0, 0.665, -4.143, 0.48, 0.117, Math.PI); cane(c, 1.82, 1.0, 0.88, -4.15, -0.5);
  return c.geometry();
}
/** A bullock cart at rest, loaded with sugarcane, the farmer on the shaft. */
export function bullockCart(q = 1) {
  const c = new Clay(q), W = '#8a5a34', D = '#6b4226', R = 0.68, z = -0.5;
  c.as('old').box(0, 0.86, z, 1.36, 0.08, 2.7, W, { r: 0.02 }); for (let k = 0; k < 7; k++) c.box(-0.57 + k * 0.19, 0.93, z, 0.175, 0.025, 2.7, k % 2 ? '#a9764a' : '#9a6a40', { r: 0.006 });
  for (const s of [-1, 1]) {
    // Wooden wheels: felloes, spokes, an iron tyre and a painted hub.
    const x = s * 0.85; c.as('old').ring(x, R, z, R - 0.075, 0.06, D, { axis: 'x', seg: 48, tube: 10 }).as('metal').ring(x, R, z, R - 0.012, 0.018, '#3a3f45', { axis: 'x', seg: 48, tube: 6, flat: 3 }); c.as('old').tube([[x - 0.13, R, z, 0.1], [x, R, z, 0.125], [x + 0.13, R, z, 0.1]], '#c9391f', { seg: 20, sub: 4 }).as('metal').tube([[x + s * 0.12, R, z, 0.03], [x + s * 0.19, R, z, 0.03]], '#3a3f45', { seg: 10, sub: 1 });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; c.as('old').tube([[x, R + Math.sin(a) * 0.1, z + Math.cos(a) * 0.1, 0.03], [x, R + Math.sin(a) * (R - 0.1), z + Math.cos(a) * (R - 0.1), 0.024]], k % 2 ? '#c9391f' : '#d9a441', { seg: 9, sub: 1 }); }
    c.as('old').box(s * 0.68, 0.93, z, 0.05, 0.42, 2.7, W, { r: 0.015 }); for (let k = 0; k < 5; k++) c.tube([[s * 0.7, 0.88, z - 1.2 + k * 0.6, 0.026], [s * 0.74, 1.6, z - 1.2 + k * 0.6, 0.02]], D, { seg: 9, sub: 1 });
    c.in(s * 0.52, 0, 2.05, 0, () => ox(c, { hide: s > 0 ? '#f3ecdf' : '#ded3c3', horn: 0.42, hump: 0.2, tips: s > 0 ? ['#e8590c', '#e8590c'] : ['#1971c2', '#1971c2'], jhool: s > 0 ? '#c2255c' : '#1d57c9' }), { s: 0.95 });
  }
  c.as('metal').tube([[-0.85, R, z, 0.045], [0.85, R, z, 0.045]], '#3a3f45', { seg: 12, sub: 1 });
  c.as('old').tube([[0, 0.88, 0.7, 0.055], [0, 1.0, 1.6, 0.05], [0, 1.3, 2.62, 0.045]], D, { seg: 14, sub: 4 }).tube([[-0.98, 1.44, 2.6, 0.045], [-0.5, 1.5, 2.6, 0.055], [0, 1.42, 2.6, 0.06], [0.5, 1.5, 2.6, 0.055], [0.98, 1.44, 2.6, 0.045]], '#c9391f', { seg: 16, sub: 5 }); for (const x of [-0.75, -0.29, 0.29, 0.75]) c.tube([[x, 1.6, 2.6, 0.018], [x, 1.02, 2.6, 0.018]], D, { seg: 8, sub: 1 });
  cane(c, 1.2, 0.72, 0.95, -1.95, 0.62);
  sit(c, 0, 1.06, 0.92, { skin: SKIN[2], top: '#faf7ee', legs: '#f3ecd9', sleeve: 1.2, tash: 2.2, hairC: '#d9d5cc', browC: '#8f8a80', shoe: 'chappal', hat: (h) => h.as('cloth').ball(0, 0.07, -0.012, 0.102, 0.075, 0.118, '#c92a2a').ring(0, 0.052, -0.012, 0.108, 0.024, '#c92a2a', { seg: 26, sx: 0.88 }).ring(0, 0.09, -0.012, 0.09, 0.022, '#a61e1e', { seg: 24, sx: 0.88 }) }, { reach: [[0.18, 0.16, 0.34], [0.25, 0.42, 0.34]], L: [[0.09, 0.87, 0], [0.14, 0.86, 0.4], [0.14, 0.43, 0.38]], R: [[-0.09, 0.87, 0], [-0.14, 0.86, 0.4], [-0.14, 0.43, 0.38]] });
  c.as('old').tube([[-0.25, 1.4, 1.2, 0.012], [-0.3, 1.95, 1.75, 0.009]], '#c79a62', { seg: 7, sub: 1 }); for (const s of [-1, 1]) c.as('cloth').tube([[s * 0.18, 1.24, 1.28, 0.008], [s * 0.35, 1.38, 2.0, 0.008], [s * 0.45, 1.36, 3.05, 0.008]], '#c9ad7c', { seg: 6, sub: 5 });
  return c.geometry();
}

/** What drives round Pune, for Traffic's `kinds`. make(q) builds it at a level of detail; w is how common each is in the city, out on the open road. */
export const PUNE_TRAFFIC = [
  ...[0, 1, 2].map((i) => ({ box: 'rickshaw' + i, make: (q) => rickshaw(false, q, i), len: 2.5, wid: 1.35, mass: 460, v: 0.86, w: 3, out: 0.4 })),
  ...[0, 1, 2, 3].map((i) => ({ box: 'scooter' + i, make: (q) => scooter(i, false, q), len: 1.8, wid: 0.75, mass: 210, v: 0.95, w: 2.6, out: 1.4 })),
  { box: 'bus', make: cityBus, len: 10.4, wid: 2.5, mass: 9000, v: 0.78, w: 2, out: 0.4 }, { box: 'truck', make: lorry, len: 7.8, wid: 2.45, mass: 6500, v: 0.82, w: 1.2, out: 3.4 }, { box: 'van', make: van, len: 4.9, wid: 1.95, mass: 1900, v: 0.92, w: 1.6, out: 2.4 },
  { box: 'stbus', make: stBus, len: 9.9, wid: 2.45, mass: 8500, v: 0.8, w: 0.9, out: 3 }, { box: 'tractor', make: tractor, len: 8.4, wid: 2, mass: 4200, v: 0.5, w: 0, out: 1.6 },
  { id: 'hatch', w: 4, out: 4 }, { id: 'sedan', w: 2.2, out: 2 },
];
