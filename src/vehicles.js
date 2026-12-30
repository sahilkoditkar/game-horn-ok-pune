// The hire fleet and everyday Pune traffic: a yellow taxi, a painted medium truck, rickshaws and scooters.
import * as THREE from 'three';
import { Builder } from './geo.js';
import { canvasTex } from './textures.js';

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
const signArt = () => canvasTex('taxi-sign', 256, 80, (g, w, h) => {
  g.fillStyle = '#17191f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc83d'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'italic 900 66px "Arial Narrow", Arial, sans-serif'; g.fillText('TAXI', w / 2, h / 2 + 4);
});

const panel = (w, h, x, y, z, ry, tex) => {
  const m = new THREE.MeshStandardMaterial({ map: tex(), roughness: 0.55, metalness: 0.05, emissive: '#ffffff', emissiveMap: tex(), emissiveIntensity: 0.1 });
  m.userData.shared = true;
  return { geo: new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), mat: m };
};

/** Lemon and green chillies on a thread, against the evil eye. */
function charm(b, x, y, z) {
  b.beam([x, y + 0.3, z], [x, y - 0.32, z], 0.014, '#17191f');
  b.blob(x, y - 0.3, z, 0.075, 0.085, 0.075, '#f2d21f', { jag: 0, detail: 1 });
  for (let i = 0; i < 4; i++) b.beam([x - 0.1, y - 0.12 + i * 0.085, z], [x + 0.1, y - 0.15 + i * 0.085, z], 0.032, '#2f9a35');
}

/** Extra pieces for the taxi, on top of the usual body. */
export function dressTaxi(p, c) {
  p.accent.box(0, 1.5, 0.02, 0.78, 0.2, 0.24, '#17191f', { top: '#ffc83d' });
  for (const s of [-1, 1]) p.trim.beam([s * 0.5, 1.5, -0.5], [s * 0.5, 1.5, -1.0], 0.03, '#dfe4e7');
  for (const z of [-0.5, -0.75, -1.0]) p.trim.beam([-0.5, 1.5, z], [0.5, 1.5, z], 0.025, '#dfe4e7');
  charm(p.trim, 0.46, 0.4, c.len / 2 + 0.02);
  p.decals = [panel(0.74, 0.18, 0, 1.6, 0.143, 0, signArt), panel(0.74, 0.18, 0, 1.6, -0.103, Math.PI, signArt)];
}

/** Where the load stands in the truck, relative to its middle. */
export const BED = { y: 1.02, z: -1.02, len: 3.7, wid: 1.92 };

/** A medium truck with a painted open body: bigger than a tempo, smaller than a lorry. */
export function buildTruck(c) {
  const L = c.len, W = c.wid / 2, r = c.wheel, wz = [c.wb / 2 + 0.25, -c.wb / 2 + 0.25];
  const cab = new Builder(), trim = new Builder(), accent = new Builder(), lights = new Builder(), tails = new Builder(), glass = new Builder();
  const F = L / 2, B = -L / 2, back = 1.0, Y0 = 0.62, belt = 1.5, top = 2.32, Wc = W - 0.04, Wt = Wc - 0.1;
  // Cab: a box with a raked screen.
  cab.box(0, Y0, (F + back) / 2 - 0.05, Wc * 2, belt - Y0, F - back - 0.1, c.color);
  cab.quad([-Wc, belt, back], [-Wt, top, back], [-Wt, top, F - 0.52], [-Wc, belt, F - 0.1], c.color);
  cab.quad([Wc, belt, F - 0.1], [Wt, top, F - 0.52], [Wt, top, back], [Wc, belt, back], c.color);
  cab.quad([-Wc, belt, F - 0.1], [-Wt, top, F - 0.52], [Wt, top, F - 0.52], [Wc, belt, F - 0.1], c.color);
  cab.quad([Wc, belt, F - 0.1], [Wt, top, F - 0.52], [-Wt, top, F - 0.52], [-Wc, belt, F - 0.1], c.color);
  cab.quad([Wc, belt, back], [Wt, top, back], [-Wt, top, back], [-Wc, belt, back], c.color);
  cab.quad([-Wt, top, F - 0.52], [Wt, top, F - 0.52], [Wt, top, back], [-Wt, top, back], c.color);
  const on = (x, t, o = 0.012) => [x, belt + (top - belt) * t, F - 0.1 - 0.42 * t + o];
  glass.quad(on(-Wc + 0.12, 0.1), on(Wc - 0.12, 0.1), on(Wt - 0.08, 0.84), on(-Wt + 0.08, 0.84), '#fff');
  for (const s of [-1, 1]) {
    const X = (t) => s * (Wc - 0.1 * t + 0.008), q = [[X(0.12), belt + 0.1, back + 0.42], [X(0.12), belt + 0.1, F - 0.24], [X(0.84), top - 0.13, F - 0.56], [X(0.84), top - 0.13, back + 0.42]];
    if (s > 0) glass.quad(q[1], q[0], q[3], q[2], '#fff'); else glass.quad(q[0], q[1], q[2], q[3], '#fff');
    accent.box(s * (Wc + 0.004), 1.02, (F + back) / 2, 0.02, 0.1, F - back - 0.2, '#ffc83d').box(s * (Wc + 0.004), 1.16, (F + back) / 2, 0.02, 0.06, F - back - 0.2, '#0e8f6e');
    trim.beam([s * Wc, 1.7, F - 0.3], [s * (Wc + 0.22), 1.76, F - 0.16], 0.03, '#17191f').box(s * (Wc + 0.24), 1.5, F - 0.15, 0.05, 0.42, 0.16, '#17191f');
    lights.box(s * (Wc - 0.24), 0.86, F - 0.09, 0.26, 0.2, 0.05, '#ffffff');
    accent.box(s * (Wc - 0.24), 0.8, F - 0.1, 0.34, 0.32, 0.03, '#ffc83d');
    accent.box(s * (Wc - 0.24), 1.16, F - 0.09, 0.2, 0.07, 0.04, '#ff8a1f');
    tails.box(s * (W - 0.2), 0.6, B - 0.02, 0.24, 0.12, 0.04, '#ffffff');
    // Mudguards and flaps.
    for (const z of wz) trim.box(s * (W - 0.14), r * 2 + 0.05, z, 0.3, 0.04, r * 2.4, '#17191f');
    trim.box(s * (W - 0.15), 0.16, wz[1] - r - 0.12, 0.28, 0.5, 0.02, '#17191f');
  }
  // Grille, bumpers and the board over the cab.
  accent.box(0, 0.8, F - 0.1, Wc * 1.1, 0.42, 0.04, '#17191f');
  for (let i = 0; i < 4; i++) accent.box(0, 0.84 + i * 0.1, F - 0.075, Wc * 1.04, 0.035, 0.03, '#dfe4e7');
  trim.box(0, 0.42, F - 0.02, W * 2, 0.24, 0.16, '#dfe4e7', { bottom: true });
  accent.box(0, top, back + 0.55, Wt * 2.04, 0.34, 0.9, '#1d57c9', { top: '#ffc83d' });
  for (let i = 0; i < 9; i++) accent.blob(-Wt + (i / 8) * Wt * 2, top + 0.37, back + 0.98, 0.075, 0.075, 0.075, i % 2 ? '#ff8a1f' : '#ffc83d', { jag: 0, detail: 0 });
  // Frame and load bed.
  trim.box(0, 0.56, -0.3, 0.9, 0.2, L - 1.2, '#2a2d31', { bottom: true });
  trim.box(0, 0.5, 0.1, W * 1.7, 0.34, 0.8, '#3a3f45', { bottom: true });
  const z0 = B + 0.02, z1 = back - 0.1, mid = (z0 + z1) / 2, len = z1 - z0, wall = 0.62;
  accent.box(0, 0.84, mid, W * 2, 0.18, len, '#8a5a34', { top: '#a9764a', bottom: true });
  for (const s of [-1, 1]) {
    accent.box(s * (W - 0.03), 1.02, mid, 0.06, wall, len, '#c9391f', { top: '#ffc83d' });
    for (let i = 0; i <= 4; i++) accent.box(s * (W - 0.03), 0.9, z0 + 0.04 + (i / 4) * (len - 0.08), 0.1, wall + 0.16 + (i % 4 ? 0 : 0.1), 0.08, '#ffc83d');
  }
  accent.box(0, 1.02, z0 + 0.03, W * 2, wall, 0.06, '#c9391f', { top: '#ffc83d' });
  accent.box(0, 1.02, z1 - 0.03, W * 2, 1.0, 0.06, '#0e8f6e', { top: '#ffc83d' });
  trim.box(0, 0.4, B - 0.02, W * 1.9, 0.18, 0.1, '#17191f', { bottom: true });
  charm(trim, 0, 0.42, F + 0.09); charm(trim, W - 0.32, 0.72, B - 0.06);
  // Black tassels that keep bad luck off the mirrors.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) trim.beam([s * (Wc + 0.24) + (i - 1) * 0.03, 1.5, F - 0.15], [s * (Wc + 0.24) + (i - 1) * 0.055, 1.16, F - 0.18], 0.02, '#17191f');
  const decals = [panel(W * 1.94, wall + 0.1, 0, 1.3, z0 - 0.006, Math.PI, tailArt), panel(W * 1.86, 0.17, 0, 0.49, B - 0.076, Math.PI, bumperArt), panel(Wt * 1.95, 0.29, 0, top + 0.17, back + 1.006, 0, crownArt)];
  for (const s of [-1, 1]) decals.push(panel(len - 0.1, wall - 0.06, s * (W + 0.028), 1.33, mid, (s * Math.PI) / 2, sideArt));
  return { S: { wheel: 'rally' }, paint: cab.pos, roof: [], glass: glass.pos, trim, accent, lights, tails, decals, wz, r, outer: [W, W] };
}

// --- traffic ---------------------------------------------------------------------------------------------
function wheelBox(b, x, z, r, w = 0.12) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832, c = ((i + 1) / 10) * 6.2832, p = (t, X) => [X, r + Math.sin(t) * r, z + Math.cos(t) * r];
    b.quad(p(a, x - w / 2), p(a, x + w / 2), p(c, x + w / 2), p(c, x - w / 2), '#17191b').quad(p(c, x - w / 2), p(c, x + w / 2), p(a, x + w / 2), p(a, x - w / 2), '#17191b');
    b.tri([x + w / 2, r, z], p(a, x + w / 2), p(c, x + w / 2), '#3a3d40').tri([x - w / 2, r, z], p(c, x - w / 2), p(a, x - w / 2), '#3a3d40');
    b.tri([x + w / 2, r, z], p(c, x + w / 2), p(a, x + w / 2), '#3a3d40').tri([x - w / 2, r, z], p(a, x - w / 2), p(c, x - w / 2), '#3a3d40');
  }
}
/** Three wheels, black body, yellow hood. A parked one has no driver. */
export function rickshaw(parked = false) {
  const b = new Builder(), Y = '#f5b81c', K = '#1b1d20', G = '#141c22';
  wheelBox(b, 0, 0.95, 0.24); wheelBox(b, 0.56, -0.75, 0.24); wheelBox(b, -0.56, -0.75, 0.24);
  b.box(0, 0.3, -0.35, 1.3, 0.5, 1.6, K, { bottom: true }).box(0, 0.3, 0.75, 1.0, 0.42, 0.7, K, { bottom: true });
  b.quad([-0.5, 0.72, 1.1], [0.5, 0.72, 1.1], [0.52, 1.1, 0.95], [-0.52, 1.1, 0.95], Y).quad([-0.52, 1.1, 0.95], [0.52, 1.1, 0.95], [0.54, 1.66, 0.72], [-0.54, 1.66, 0.72], G);
  b.box(0, 1.64, -0.22, 1.26, 0.12, 1.96, Y, { bottom: true }).box(0, 1.74, -0.3, 1.02, 0.07, 1.6, Y);
  b.box(0, 0.8, -1.14, 1.28, 0.86, 0.06, Y).box(0, 1.2, -1.175, 0.6, 0.3, 0.02, G);
  for (const s of [-1, 1]) {
    b.box(s * 0.63, 0.8, -0.86, 0.04, 0.86, 0.56, Y).box(s * 0.62, 0.8, 0.05, 0.05, 0.86, 0.05, K);
    b.box(s * 0.44, 0.66, -1.18, 0.14, 0.12, 0.03, '#c3190f').box(s * 0.3, 0.6, 1.11, 0.13, 0.13, 0.03, '#fffbe8');
  }
  b.box(0, 0.78, -0.72, 1.1, 0.2, 0.42, '#7d2620');
  if (!parked) b.box(0, 0.98, 0.3, 0.42, 0.5, 0.26, '#a98a5a').blob(0, 1.52, 0.32, 0.11, 0.13, 0.11, '#9a6a45', { jag: 0, detail: 1 });
  b.box(0, 0.42, -1.18, 0.5, 0.13, 0.02, '#f5e9c0');
  const g = b.geometry(); g.userData.shared = true; return g;
}
export function scooter(i = 0, parked = false) {
  const b = new Builder(), C = ['#2f7f86', '#c9391f', '#d9dde0', '#3a56c5'][i % 4], S = ['#e07a3a', '#5a7fc0', '#f1efe8', '#7a4d8c'][i % 4];
  wheelBox(b, 0, 0.62, 0.23, 0.1); wheelBox(b, 0, -0.55, 0.23, 0.1);
  b.box(0, 0.3, -0.42, 0.34, 0.42, 0.72, C, { bottom: true }).box(0, 0.26, 0.1, 0.34, 0.08, 0.5, C, { bottom: true }).box(0, 0.3, 0.42, 0.36, 0.62, 0.08, C);
  b.beam([0, 0.3, 0.6], [0, 1.0, 0.4], 0.05, '#3a3d40').beam([-0.3, 1.0, 0.4], [0.3, 1.0, 0.4], 0.04, '#17191b').box(0, 0.86, 0.46, 0.18, 0.16, 0.08, '#fffbe8');
  b.box(0, 0.72, -0.4, 0.3, 0.09, 0.66, '#17191b').box(0, 0.5, -0.8, 0.14, 0.09, 0.03, '#c3190f');
  // Rider.
  if (!parked) b.box(0, 0.8, -0.28, 0.36, 0.56, 0.24, S).blob(0, 1.52, -0.24, 0.13, 0.14, 0.14, i % 3 ? '#17191f' : '#f1efe8', { jag: 0, detail: 1 });
  if (!parked) for (const s of [-1, 1]) b.beam([s * 0.18, 1.28, -0.24], [s * 0.26, 1.02, 0.36], 0.08, S).beam([s * 0.12, 0.8, -0.2], [s * 0.15, 0.66, 0.16], 0.13, '#39424e').beam([s * 0.15, 0.66, 0.16], [s * 0.14, 0.36, 0.12], 0.1, '#39424e');
  const g = b.geometry(); g.userData.shared = true; return g;
}
/** The red state-transport bus that goes everywhere. */
export function stBus() {
  const b = new Builder(), C = '#c4261d', G = '#141c22';
  for (const z of [3.1, -2.7]) for (const x of [1.12, -1.12]) wheelBox(b, x, z, 0.48, 0.28);
  b.box(0, 0.45, 0, 2.45, 1.05, 9.8, C, { bottom: true }).box(0, 1.5, 0, 2.45, 0.12, 9.8, '#f3e3b0').box(0, 1.62, 0.1, 2.4, 0.95, 9.4, G).box(0, 2.57, 0, 2.45, 0.5, 9.8, C, { top: '#e8e2d4' });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.box(s * 1.2, 1.62, -4.3 + i * 1.18, 0.06, 0.95, 0.14, C);
  b.box(0, 1.55, 4.86, 2.2, 1.0, 0.1, G).box(0, 2.62, 4.9, 1.7, 0.34, 0.06, '#17191f').box(0, 2.69, 4.94, 1.4, 0.2, 0.02, '#ffc83d').box(0, 0.45, 4.95, 2.45, 0.3, 0.12, '#dfe4e7');
  b.box(0, 3.07, -0.6, 1.9, 0.08, 5.4, '#6c757d'); for (let i = 0; i < 5; i++) b.box(-0.6 + (i % 3) * 0.6, 3.15, -2.4 + i * 0.9, 0.62, 0.36, 0.6, ['#a9764a', '#2f7f86', '#c9ad7c'][i % 3]);
  for (const s of [-1, 1]) b.box(s * 0.92, 0.85, 4.92, 0.3, 0.22, 0.06, '#fffbe8').box(s * 0.98, 0.85, -4.93, 0.24, 0.24, 0.05, '#ff6b5a');
  const g = b.geometry(); g.userData.shared = true; return g;
}
/** A tractor pulling a trolley piled with sugarcane. */
export function tractor() {
  const b = new Builder(), C = '#d8261c';
  for (const s of [-1, 1]) { wheelBox(b, s * 0.78, 1.3, 0.78, 0.32); wheelBox(b, s * 0.62, 3.2, 0.42, 0.2); wheelBox(b, s * 0.95, -2.3, 0.45, 0.22); b.box(s * 0.78, 1.5, 1.15, 0.36, 0.08, 1.2, C); }
  b.box(0, 0.75, 2.6, 0.72, 0.75, 1.7, C, { bottom: true }).box(0, 0.62, 1.4, 0.7, 0.4, 1.2, '#3a3f45').box(0, 0.85, 3.47, 0.6, 0.5, 0.05, '#17191f').cyl(0.24, 1.5, 2.9, 0.05, 0.05, 0.8, 6, '#17191f').box(0, 1.1, 0.95, 0.5, 0.12, 0.45, '#17191f');
  b.cyl(0, 1.2, 1.0, 0.2, 0.2, 0.6, 7, '#f8f9fa').blob(0, 1.98, 1.0, 0.12, 0.14, 0.12, '#8d5a3b', { jag: 0, detail: 1 }).box(0, 2.07, 1.0, 0.24, 0.1, 0.27, '#f8f9fa').beam([0, 1.45, 1.8], [0, 1.6, 1.5], 0.3, '#17191f');
  b.beam([0, 0.7, 0.8], [0, 0.75, -0.6], 0.1, '#3a3f45').box(0, 0.8, -2.3, 1.95, 0.14, 3.6, '#1d57c9', { bottom: true }); for (const s of [-1, 1]) b.box(s * 0.95, 0.94, -2.3, 0.06, 0.5, 3.6, '#1d57c9', { top: '#ffc83d' });
  for (let i = 0; i < 44; i++) { const x = -0.82 + (i % 9) * 0.205, y = 1.02 + Math.floor(i / 9) * 0.2; b.beam([x, y, -4.7], [x + 0.03, y + 0.06, -0.4], 0.17, i % 3 ? '#8f7a3e' : '#7aa04a').box(x, y - 0.08, -4.72, 0.17, 0.17, 0.02, '#d9cf9a'); }
  const g = b.geometry(); g.userData.shared = true; return g;
}
/** What drives round Pune, for Traffic's `kinds`. w is how common each is in the city, out on the open road. */
export const PUNE_TRAFFIC = [
  { box: 'rickshaw', geo: () => rickshaw(), len: 2.5, wid: 1.35, mass: 460, v: 0.86, w: 9, out: 1.2 },
  ...[0, 1, 2, 3].map((i) => ({ box: 'scooter' + i, geo: () => scooter(i), len: 1.8, wid: 0.75, mass: 210, v: 0.95, w: 2.6, out: 1.4 })),
  { box: 'bus', w: 2, out: 0.4 }, { box: 'truck', w: 1.2, out: 3.4 }, { box: 'van', w: 1.6, out: 2.4 },
  { box: 'stbus', geo: stBus, len: 9.9, wid: 2.45, mass: 8500, v: 0.8, w: 0.9, out: 3 }, { box: 'tractor', geo: tractor, len: 8.4, wid: 2, mass: 4200, v: 0.5, w: 0, out: 1.6 },
  { id: 'hatch', w: 4, out: 4 }, { id: 'sedan', w: 2.2, out: 2 },
];
