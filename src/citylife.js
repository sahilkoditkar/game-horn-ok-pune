// What makes the city busy: people on the pavements, food stalls, bunting over the streets, a few cows
// and the gate of Shaniwar Wada. Also the figures and loads used by the jobs.
import * as THREE from 'three';
import * as W from './worlddef.js';
import { Builder } from './geo.js';
import { vertexMat } from './scenery.js';
import { canvasTex } from './textures.js';
import { rng, damp, clamp } from './util.js';
import { WADA } from './jobs.js';

// --- people ------------------------------------------------------------------------------------------------
const SKIN = ['#8d5a3b', '#a86f4a', '#7a4a30', '#b98058'];
/** look: sari | aaji | kurta | shirt | student | office | cook | artist | shop | kid */
export function person(look, i = 0, { wave = false, load = null } = {}) {
  const b = new Builder(), skin = SKIN[i % 4], hair = look === 'aaji' ? '#e4e2dc' : '#17130f';
  const S = { sari: ['#c2255c', '#e8590c', '#7048e8', '#0b7285'][i % 4], aaji: '#2b8a3e', kurta: ['#f1efe8', '#ffd43b', '#a5d8ff', '#ffc9a3'][i % 4], shirt: ['#3a56c5', '#d8372a', '#5c940d', '#868e96'][i % 4], student: '#4aa3ff', office: '#f1f3f5', cook: '#fff4e0', artist: '#e07a3a', shop: '#d8372a', kid: ['#ff922b', '#20c997'][i % 2] }[look];
  const face = { jag: 0, detail: 1, shade: 0.12 };
  const arm = (s, up, col, w = 0.085) => {
    if (up) b.beam([s * 0.2, 1.36, 0], [s * 0.38, 1.58, 0.05], w, col).beam([s * 0.38, 1.58, 0.05], [s * 0.36, 1.86, 0.08], w * 0.8, skin);
    else b.beam([s * 0.2, 1.36, 0], [s * 0.27, 1.08, 0.03], w, col).beam([s * 0.27, 1.08, 0.03], [s * 0.25, 0.84, 0.1], w * 0.8, skin);
  };
  if (look === 'sari' || look === 'aaji') {
    const gold = look === 'aaji' ? '#ffd43b' : '#ffe066';
    b.cyl(0, 0.04, 0, 0.29, 0.17, 0.92, 9, S, { cap: false }).cyl(0, 0.03, 0, 0.295, 0.28, 0.08, 9, gold, { cap: false });
    b.cyl(0, 0.94, 0, 0.17, 0.2, 0.44, 8, look === 'aaji' ? '#c92a2a' : gold);
    // The loose end over the shoulder.
    b.beam([-0.16, 0.96, 0.13], [0.15, 1.4, 0.1], 0.15, S).beam([0.15, 1.4, 0.06], [0.17, 0.72, -0.2], 0.17, S).beam([0.17, 0.78, -0.24], [0.17, 0.7, -0.25], 0.185, gold);
    b.blob(0, 1.57, -0.01, 0.115, 0.14, 0.12, skin, face).blob(0, 1.61, -0.05, 0.125, 0.12, 0.11, hair, face).blob(0, 1.6, -0.17, 0.07, 0.07, 0.07, hair, face);
    b.box(0, 1.6, 0.105, 0.025, 0.025, 0.02, '#c92a2a');
    arm(-1, wave, look === 'aaji' ? '#c92a2a' : gold); arm(1, false, look === 'aaji' ? '#c92a2a' : gold);
    if (look === 'aaji') b.box(-0.05, 1.555, 0.115, 0.07, 0.045, 0.015, '#495057').box(0.05, 1.555, 0.115, 0.07, 0.045, 0.015, '#495057');
  } else {
    const k = look === 'kid' ? 0.72 : 1, pants = look === 'kurta' ? '#f8f1e0' : look === 'office' ? '#343a40' : look === 'cook' ? '#5c677d' : '#2b3a55';
    if (k !== 1) b.at(0, 0, 0, 0, k);
    for (const s of [-1, 1]) b.beam([s * 0.09, 0.05, 0], [s * 0.09, 0.86, 0], 0.14, pants).box(s * 0.09, 0, 0.04, 0.12, 0.07, 0.25, '#3b2a20');
    if (look === 'kurta') b.cyl(0, 0.56, 0, 0.25, 0.2, 0.86, 8, S); else b.cyl(0, 0.82, 0, 0.18, 0.21, 0.6, 8, S);
    b.blob(0, 1.59, 0, 0.115, 0.14, 0.12, skin, face).blob(0, 1.65, -0.025, 0.125, 0.105, 0.125, hair, face);
    arm(-1, wave, S);
    if (look === 'office') b.beam([0.2, 1.36, 0], [0.34, 1.2, 0.14], 0.085, S).beam([0.34, 1.2, 0.14], [0.17, 1.53, 0.06], 0.07, skin).box(0.15, 1.5, 0.06, 0.03, 0.15, 0.07, '#17191f').box(0, 1.0, 0.2, 0.06, 0.38, 0.015, '#c92a2a').box(-0.36, 0.5, 0.05, 0.1, 0.3, 0.42, '#5a3a22');
    else arm(1, false, S);
    if (look === 'student') b.box(0, 0.95, -0.27, 0.32, 0.46, 0.2, '#e8590c').box(0, 1.0, -0.38, 0.24, 0.2, 0.05, '#c2410c');
    if (look === 'kurta' && i % 2) b.box(0, 1.7, -0.01, 0.23, 0.1, 0.27, '#f8f9fa'); // Gandhi topi
    if (look === 'cook') b.box(0, 0.72, 0.17, 0.36, 0.6, 0.04, '#e03131').box(0, 1.7, 0, 0.23, 0.09, 0.25, '#fff4e0');
    if (look === 'artist') b.box(0.05, 0.9, 0.2, 0.12, 0.1, 0.02, '#ffd43b').box(-0.08, 1.15, 0.2, 0.09, 0.08, 0.02, '#20c997');
    b.at(0, 0, 0);
  }
  if (load === 'pot') b.cyl(0.05, 0.98, 0.3, 0.13, 0.17, 0.2, 10, '#c0c6cc', { capColor: '#ffd866' });
  return b.geometry();
}
export function personMesh(look, i, opt) {
  const m = new THREE.Mesh(person(look, i, opt), vertexMat());
  m.castShadow = true;
  return m;
}

// --- loads for the truck -------------------------------------------------------------------------------------
/** Built round the middle of the load bed, floor at y = 0. */
export function cargoMesh(kind) {
  const g = new THREE.Group(), b = new Builder(), add = (geo) => { const m = new THREE.Mesh(geo, vertexMat()); m.castShadow = true; g.add(m); return m; };
  if (kind === 'misal') {
    for (const [x, z, r] of [[0, 0.35, 0.62], [-0.5, -0.95, 0.38], [0.5, -0.95, 0.38]]) {
      b.at(x, 0, z).cyl(0, 0, 0, r * 0.86, r, r * 1.15, 18, '#b9c0c7', { cap: false }).cyl(0, r * 1.13, 0, r * 1.06, r * 1.06, 0.05, 18, '#dfe4e8', { capColor: '#8b939b' });
      for (const s of [-1, 1]) b.beam([s * r, r * 0.9, -0.12], [s * (r + 0.1), r * 0.9, 0], 0.05, '#7d858d').beam([s * (r + 0.1), r * 0.9, 0], [s * r, r * 0.9, 0.12], 0.05, '#7d858d');
    }
    b.at(0, 0, 0).box(0, 0, 1.35, 1.5, 0.42, 0.5, '#a9764a', { top: '#e9b872' });
    for (let i = 0; i < 8; i++) b.blob(-0.6 + (i % 4) * 0.4, 0.46, 1.25 + (i >> 2) * 0.22, 0.17, 0.1, 0.11, '#e0a35c', { jag: 0, detail: 1 });
    add(b.geometry());
    const top = new Builder();
    top.cyl(0, 0, 0, 0.6, 0.6, 0.03, 18, '#d9480f', { capColor: '#e8590c' });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.08 + (i / 16) * 0.42; top.box(Math.cos(a) * r, 0.03, Math.sin(a) * r, 0.08, 0.03, 0.05, i % 3 ? '#ffd43b' : '#40c057'); }
    g.surface = add(top.geometry());
    g.surface.position.set(0, 0.75, 0.35);
  } else if (kind === 'idol') {
    // Seated Ganpati on a decorated stand.
    const O = '#f59f6c', gold = '#ffc83d', o = { jag: 0, detail: 2, shade: 0.15 };
    b.box(0, 0, 0, 1.6, 0.24, 1.4, '#c2255c', { top: gold }).box(0, 0.24, 0, 1.3, 0.2, 1.1, '#e8590c', { top: gold });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; b.blob(Math.cos(a) * 0.66, 0.3, Math.sin(a) * 0.58, 0.08, 0.08, 0.08, i % 2 ? '#ff922b' : gold, { jag: 0.1 }); }
    const y = 0.44;
    b.blob(0, y + 0.42, 0, 0.42, 0.4, 0.36, O, o).blob(0, y + 1.0, 0.04, 0.29, 0.28, 0.27, O, o);
    for (const s of [-1, 1]) {
      b.blob(s * 0.38, y + 0.12, -0.16, 0.34, 0.15, 0.2, '#ffd43b', o).blob(s * 0.38, y + 1.02, -0.0, 0.17, 0.23, 0.05, O, o).blob(s * 0.1, y + 1.06, -0.24, 0.028, 0.036, 0.02, '#17130f', o);
      b.beam([s * 0.36, y + 0.7, 0], [s * 0.56, y + 0.52, -0.16], 0.14, O).beam([s * 0.56, y + 0.52, -0.16], [s * 0.42, y + 0.76, -0.34], 0.12, O);
      b.beam([s * 0.36, y + 0.72, 0.08], [s * 0.6, y + 0.98, 0.02], 0.12, O).beam([s * 0.11, y + 0.92, -0.24], [s * 0.15, y + 0.84, -0.4], 0.045, '#fff4e0');
    }
    b.beam([0, y + 0.96, -0.24], [0.02, y + 0.66, -0.38], 0.15, O).beam([0.02, y + 0.68, -0.38], [0.14, y + 0.48, -0.42], 0.115, O).beam([0.14, y + 0.5, -0.42], [0.24, y + 0.56, -0.42], 0.09, O);
    b.cyl(0, y + 1.2, 0.05, 0.25, 0.2, 0.12, 14, gold).cyl(0, y + 1.3, 0.05, 0.2, 0.04, 0.34, 14, gold).blob(0, y + 1.68, 0.05, 0.05, 0.06, 0.05, '#e03131', o);
    for (let i = 0; i < 9; i++) { const t = (i / 8) * Math.PI; b.blob(Math.cos(t) * 0.33, y + 0.76 - Math.sin(t) * 0.32, -0.2 - Math.sin(t) * 0.16, 0.06, 0.06, 0.05, i % 2 ? '#ff922b' : '#fff4e0', { jag: 0.1 }); }
    // A halo behind the head.
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; b.beam([Math.cos(a) * 0.36, y + 1.04 + Math.sin(a) * 0.36, 0.24], [Math.cos(a) * 0.52, y + 1.04 + Math.sin(a) * 0.52, 0.26], 0.07, gold); }
    add(b.geometry()).scale.setScalar(1.05);
  } else {
    const cols = ['#e03131', '#1971c2', '#f08c00', '#2f9e44', '#9c36b5'];
    for (let i = 0; i < 8; i++) { const x = i % 2 ? 0.44 : -0.44, z = -1.2 + (i >> 1) * 0.8; b.box(x, 0, z, 0.82, 0.5, 0.72, cols[i % 5], { top: '#ffe066' }).box(x, 0.18, z, 0.84, 0.12, 0.74, '#ffe066'); }
    for (let i = 0; i < 14; i++) {
      const x = -0.66 + (i % 5) * 0.33, z = -1.25 + Math.floor(i / 5) * 0.85 + (i % 2) * 0.2, h = 0.5 + (i % 3) * 0.09;
      b.cyl(x, 0.5, z, 0.07, 0.07, h, 8, cols[(i + 2) % 5]).cyl(x, 0.5 + h, z, 0.1, 0, 0.18, 8, '#ffe066').beam([x, 0.5, z], [x + 0.05, 0.9, z + 0.09], 0.02, '#a9764a');
    }
    add(b.geometry());
  }
  return g;
}

// --- street furniture ------------------------------------------------------------------------------------------
const SIGNS = [['गरम चहा', 'CHAI', '#c2255c'], ['वडापाव', 'VADA PAV', '#d9480f'], ['ताजी फळे', 'FRESH FRUIT', '#2b8a3e'], ['फुले हार', 'FLOWERS', '#862e9c'], ['मिसळ', 'MISAL', '#c92a2a'], ['पुस्तके', 'BOOKS', '#1864ab']];
const sign = (i) => canvasTex('stall' + i, 256, 72, (g, w, h) => {
  const [m, e, c] = SIGNS[i];
  g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd43b'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#fff4e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 34px "Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", FreeSans, sans-serif'; g.fillText(m, w * 0.28, h / 2 + 3, w * 0.46);
  g.font = 'italic 900 34px "Arial Narrow", Arial, sans-serif'; g.fillStyle = '#ffd43b'; g.fillText(e, w * 0.73, h / 2 + 2, w * 0.44);
});
/** A stall 2.4 m wide, open towards +z. */
function stall(i) {
  const b = new Builder(), [, , c] = SIGNS[i], alt = '#fff4e0';
  for (const x of [-1.15, 1.15]) for (const z of [-0.7, 0.75]) b.beam([x, 0, z], [x, z > 0 ? 2.15 : 2.4, z], 0.06, '#5a4030');
  for (let k = 0; k < 8; k++) { const x0 = -1.35 + k * 0.3375, x1 = x0 + 0.3375, col = k % 2 ? alt : c; b.quad([x0, 2.12, 1.1], [x1, 2.12, 1.1], [x1, 2.5, -0.8], [x0, 2.5, -0.8], col).quad([x0, 2.5, -0.8], [x1, 2.5, -0.8], [x1, 2.12, 1.1], [x0, 2.12, 1.1], col).quad([x0, 1.94, 1.11], [x1, 1.94, 1.11], [x1, 2.12, 1.1], [x0, 2.12, 1.1], col); }
  b.box(0, 0.12, 0.35, 2.2, 0.76, 0.7, '#8a5a34', { top: '#c08a56' }).box(0, 0.2, 0.71, 2.0, 0.5, 0.02, c);
  const R = rng(50 + i), t = 0.88;
  if (i === 0) { b.cyl(-0.6, t, 0.3, 0.2, 0.24, 0.3, 10, '#adb5bd'); for (let k = 0; k < 10; k++) b.cyl(0.0 + (k % 5) * 0.2, t, 0.2 + (k > 4 ? 0.22 : 0), 0.045, 0.055, 0.12, 6, '#c98a4b'); } else if (i === 1 || i === 4) { b.cyl(-0.55, t, 0.35, 0.3, 0.38, 0.16, 12, '#343a40', { capColor: i === 4 ? '#e8590c' : '#d9a441' }); for (let k = 0; k < 9; k++) b.blob(0.1 + (k % 3) * 0.3, t + 0.09, 0.15 + Math.floor(k / 3) * 0.2, 0.11, 0.09, 0.1, k % 2 ? '#e0a35c' : '#d08a2e', { jag: 0.1 }); } else if (i === 5) { for (let k = 0; k < 18; k++) b.box(-0.9 + (k % 6) * 0.35, t + Math.floor(k / 6) * 0.07, 0.35, 0.3, 0.06, 0.4, R.pick(['#e03131', '#1971c2', '#f08c00', '#f1efe8', '#2f9e44'])); } else { const cs = i === 2 ? ['#ff922b', '#e03131', '#ffd43b', '#74b816'] : ['#ff922b', '#ffd43b', '#f783ac', '#fff4e0']; for (let k = 0; k < 28; k++) b.blob(-0.92 + (k % 7) * 0.3, t + 0.09, 0.12 + Math.floor(k / 7) * 0.17, 0.12, 0.11, 0.11, cs[Math.floor((k % 7) / 2)], { jag: 0.05, detail: 0 }); }
  // The keeper behind the counter.
  b.cyl(0.35, 0.1, -0.3, 0.2, 0.21, 1.3, 7, ['#fff4e0', '#a5d8ff', '#ffd43b'][i % 3]).blob(0.35, 1.57, -0.3, 0.12, 0.14, 0.12, SKIN[i % 4], { jag: 0, detail: 1 }).blob(0.35, 1.64, -0.33, 0.13, 0.1, 0.12, '#17130f', { jag: 0, detail: 1 });
  return b.geometry();
}
function cow() {
  const b = new Builder(), C = '#efe6d6', D = '#b88b62', o = { jag: 0.03, detail: 1, shade: 0.2 };
  b.blob(0, 1.0, 0, 0.36, 0.38, 0.82, C, o).blob(0, 1.36, 0.42, 0.18, 0.2, 0.24, C, o).blob(0, 1.28, 0.98, 0.16, 0.19, 0.28, C, o).blob(0, 1.18, 1.22, 0.12, 0.12, 0.12, '#d9b9a3', o).blob(0.24, 1.05, -0.2, 0.16, 0.22, 0.3, D, o);
  for (const s of [-1, 1]) { for (const z of [-0.52, 0.5]) b.beam([s * 0.2, 0, z], [s * 0.2, 0.85, z], 0.13, C).box(s * 0.2, 0, z, 0.14, 0.08, 0.15, '#4a3a2c'); b.beam([s * 0.09, 1.44, 0.9], [s * 0.17, 1.68, 0.96], 0.05, s > 0 ? '#e8590c' : '#1971c2').beam([s * 0.14, 1.34, 0.84], [s * 0.32, 1.28, 0.8], 0.09, C); }
  b.beam([0, 1.2, -0.78], [0.05, 0.5, -0.9], 0.05, C).blob(0.05, 0.45, -0.9, 0.06, 0.1, 0.06, '#4a3a2c', o);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; b.blob(Math.cos(a) * 0.22, 1.22 + Math.sin(a) * 0.22, 0.76, 0.055, 0.055, 0.055, i % 2 ? '#ff922b' : '#ffd43b', { jag: 0 }); }
  return b.geometry();
}

/** The Dilli Darwaza: two round bastions, a pointed arch, spiked doors and a balcony above. */
function wadaGate() {
  const b = new Builder(), S = '#9b8468', T = '#b59d7d', K = '#4a3520';
  for (const s of [-1, 1]) {
    b.cyl(s * 6.2, -1, 0, 3.0, 2.6, 9.2, 14, S, { capColor: T }).cyl(s * 6.2, 7.6, 0, 2.95, 2.95, 0.45, 14, T);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; b.box(s * 6.2 + Math.cos(a) * 2.6, 8.05, Math.sin(a) * 2.6, 0.75, 0.85, 0.75, T); }
    b.box(s * 11, -1, -0.6, 6, 7, 1.8, S, { top: T });
    for (let i = 0; i < 4; i++) b.box(s * (8.9 + i * 1.45), 6, -0.6, 0.8, 0.8, 1.8, T);
  }
  b.box(0, 5.4, 0, 7.4, 2.8, 3, S, { top: T }).box(-2.85, -1, 0, 1.6, 6.4, 3, S).box(2.85, -1, 0, 1.6, 6.4, 3, S);
  for (const s of [-1, 1]) for (const f of [1, -1]) { const z = f * 1.51, q = [[s * 2.05, 3.6, z], [0, 5.42, z], [s * 2.05, 5.42, z]]; if (s * f > 0) b.tri(q[0], q[2], q[1], S); else b.tri(q[0], q[1], q[2], S); }
  b.box(-1.03, -0.4, -0.2, 2.02, 5.8, 0.3, K).box(1.03, -0.4, -0.2, 2.02, 5.8, 0.3, K);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) for (const s of [-1, 1]) b.cyl(s * (0.35 + i * 0.45), 0.5 + k * 0.7, -0.03, 0.09, 0.09, 0.09, 5, '#c9a227').beam([s * (0.35 + i * 0.45), 0.55 + k * 0.7, -0.04], [s * (0.35 + i * 0.45), 0.55 + k * 0.7, 0.2], 0.06, '#2a2119');
  // Timber balcony with pillars.
  b.box(0, 8.2, 0, 7.8, 0.3, 3.6, K).box(0, 10.8, 0, 8.4, 0.3, 4.2, '#7a3b22').gable(0, 11.1, 0, 8.4, 1.3, 4.2, '#8a4527');
  for (let i = 0; i < 6; i++) for (const z of [-1.5, 1.5]) b.box(-3.5 + i * 1.4, 8.5, z, 0.24, 2.3, 0.24, K);
  b.box(0, 8.5, 1.55, 7.2, 0.7, 0.08, '#6b4a2c').cyl(0, 12.3, 0, 0.06, 0.05, 3.6, 5, '#d9dde0');
  b.tri([0, 15.8, 0], [0, 14.3, 0], [2.2, 15.05, 0], '#ff7a1a').tri([2.2, 15.05, 0], [0, 14.3, 0], [0, 15.8, 0], '#ff7a1a');
  return b.geometry();
}

export class CityLife {
  /** @param world a built World. @param count how many people to keep near the player */
  constructor(world, { count = 90 } = {}) {
    this.world = world; this.scene = world.scene;
    this.R = rng(2024);
    this.streets = W.roads.filter((r) => r.kind === 'street');
    this.busy = []; // spots already taken
    this._wada(); this._stalls(); this._bunting(); this._cows(); this._crowd(count);
  }

  /** Is this bit of pavement clear of roads, buildings and everything placed so far? */
  _free(x, z, r, road) {
    if (W.index.near(x, z).edge < road || W.waterAt(x, z, {}).edge < 8 || this.busy.some((b) => Math.hypot(b[0] - x, b[1] - z) < b[2] + r)) return false;
    return !(this.world.col.at(x, z) || []).some((c) => {
      if (c.gone) return false;
      if (!c.box) return Math.hypot(c.x - x, c.z - z) < c.r + r;
      const q = c.box, dx = x - q.x, dz = z - q.z, C = Math.cos(q.h), S = Math.sin(q.h);
      return Math.abs(dx * C - dz * S) < q.hx + r && Math.abs(dx * S + dz * C) < q.hz + r;
    });
  }

  _wada() {
    const [x, z] = WADA, n = W.index.near(x, z), m = new THREE.Mesh(wadaGate(), vertexMat()), p = n.road.path, i = p.wrapI(n.i);
    const h = Math.atan2(p.X[i] - x, p.Z[i] - z);
    m.position.set(x, W.base(x, z) + 0.1, z); m.rotation.y = h; m.castShadow = m.receiveShadow = true;
    this.scene.add(m);
    this.world._box(x, z, 13.8, 2.2, h);
    this.busy.push([x, z, 15]);
  }

  _stalls() {
    const at = [[], [], [], [], [], []], R = this.R, y = (x, z) => this.world.height(x, z);
    for (const r of this.streets) {
      const p = r.path;
      for (let i = 5; i < p.n - 5; i += 3) for (const s of [1, -1]) {
        if (R() > 0.3 || r.onBridge[i]) continue;
        const l = s * (p.hw + 3.1), x = p.X[i] + p.TZ[i] * l, z = p.Z[i] - p.TX[i] * l;
        if (!this._free(x, z, 1.45, 2.2)) continue;
        at[R.int(0, 5)].push([x, y(x, z), z, Math.atan2(p.X[i] - x, p.Z[i] - z)]);
        this.busy.push([x, z, 6]);
        this.world._box(x, z, 1.25, 0.95, Math.atan2(p.X[i] - x, p.Z[i] - z));
      }
    }
    const o = new THREE.Object3D();
    this.stallCount = 0; this.stalls = [];
    at.forEach((list, k) => {
      if (!list.length) return;
      this.stallCount += list.length;
      const mat = new THREE.MeshLambertMaterial({ map: sign(k), emissive: '#ffffff', emissiveMap: sign(k), emissiveIntensity: 0.15 });
      const a = new THREE.InstancedMesh(stall(k), vertexMat(), list.length), b = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.1, 0.58).translate(0, 2.72, 0.98), mat, list.length);
      a.castShadow = true;
      list.forEach(([x, Y, z, h], i) => { o.position.set(x, Y, z); o.rotation.set(0, h, 0); o.updateMatrix(); list[i].push(o.matrix.clone()); });
      a.frustumCulled = b.frustumCulled = false;
      a.count = b.count = 0;
      this.stalls.push({ a, b, list });
      this.scene.add(a, b);
    });
  }

  /** Only the stalls close enough to make out are drawn. */
  _showStalls(car) {
    for (const { a, b, list } of this.stalls) {
      let n = 0;
      for (const q of list) if (Math.hypot(q[0] - car.x, q[2] - car.z) < 210) { a.setMatrixAt(n, q[4]); b.setMatrixAt(n++, q[4]); }
      a.count = b.count = n;
      a.visible = b.visible = n > 0;
      a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
    }
  }

  /** Paper flags and marigold strings from one side of a street to the other. */
  _bunting() {
    const b = new Builder(), cols = ['#ff7a1a', '#ffd43b', '#e03131', '#20c997', '#4dabf7', '#f783ac'], R = this.R;
    this.strings = 0;
    for (const r of this.streets) {
      const p = r.path;
      for (let i = 9; i < p.n - 9; i += R.int(11, 19)) {
        if (r.onBridge[i]) continue;
        const e = p.hw + 2.2, q = (l) => [p.X[i] + p.TZ[i] * l, p.Z[i] - p.TX[i] * l], ends = [q(e), q(-e)];
        if (ends.some(([x, z]) => !this._free(x, z, 0.2, 1.4))) continue;
        this.strings++;
        const top = 6.6, Y = ends.map(([x, z]) => this.world.height(x, z)), n = 18, kind = R.int(0, 2);
        ends.forEach(([x, z], k) => { b.at(0, 0, 0).beam([x, Y[k] - 0.2, z], [x, Y[k] + top + 0.2, z], 0.12, k ? '#e8590c' : '#1971c2'); this.world._circle(x, z, 0.12); });
        const P = (t) => { const u = clamp(t, 0, 1); return [ends[0][0] + (ends[1][0] - ends[0][0]) * u, Y[0] + (Y[1] - Y[0]) * u + top - 0.95 * 4 * u * (1 - u), ends[0][1] + (ends[1][1] - ends[0][1]) * u]; };
        for (let k = 0; k < n; k++) {
          const a = P(k / n), c = P((k + 1) / n), m = P((k + 0.5) / n), col = kind === 0 ? cols[k % 2] : cols[(k + i) % 6];
          b.beam(a, c, 0.025, '#5a4030');
          if (kind === 0) for (const v of [a, m]) b.blob(v[0], v[1] - 0.1, v[2], 0.14, 0.14, 0.14, v === a ? '#ff922b' : '#ffd43b', { jag: 0.08, detail: 0 });
          else { const d = [m[0], m[1] - 0.55, m[2]]; b.tri(a, d, c, col).tri(c, d, a, col); }
        }
      }
    }
    if (!b.empty) this.scene.add(new THREE.Mesh(b.geometry(), vertexMat()));
  }

  _cows() {
    const g = cow(), R = this.R;
    this.cows = [];
    for (let t = 0; t < 400 && this.cows.length < 7; t++) {
      const r = R.pick(this.streets), p = r.path, i = R.int(6, p.n - 7), l = (R() < 0.5 ? 1 : -1) * (p.hw + 2.4), x = p.X[i] + p.TZ[i] * l, z = p.Z[i] - p.TX[i] * l;
      if (!this._free(x, z, 1.4, 1.8)) continue;
      const m = new THREE.Mesh(g, vertexMat());
      m.position.set(x, this.world.height(x, z), z); m.rotation.y = R.range(0, 6.28); m.castShadow = true;
      this.scene.add(m); this.busy.push([x, z, 2.5]); this.world._circle(x, z, 0.8); this.cows.push(m);
    }
  }

  // --- the crowd -------------------------------------------------------------------------------------------------
  _crowd(count) {
    const kinds = [['sari', 0], ['kurta', 0], ['shirt', 0], ['sari', 1], ['shirt', 1], ['student', 0], ['kurta', 1], ['sari', 2], ['kid', 0], ['shirt', 2], ['sari', 3], ['kid', 1]];
    const per = Math.max(1, Math.round(count / kinds.length));
    this.people = [];
    this.meshes = kinds.map(([look, i]) => {
      const m = new THREE.InstancedMesh(person(look, i), vertexMat(), per);
      m.castShadow = true; m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(m);
      for (let k = 0; k < per; k++) this.people.push({ m, k, on: false, wait: 0 });
      return m;
    });
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }

  _spawn(q, cx, cz, first) {
    const R = this.R;
    for (let t = 0; t < 10; t++) {
      const r = R.pick(this.streets), p = r.path, i = R.int(2, p.n - 3), d = Math.hypot(p.X[i] - cx, p.Z[i] - cz);
      if (d > 125 || d < (first ? 8 : 60) || r.onBridge[i]) continue;
      Object.assign(q, { on: true, r, s: i * p.ds, side: R() < 0.5 ? 1 : -1, dir: R() < 0.5 ? 1 : -1, lat: p.hw + R.range(1.3, 2.9), v: R() < 0.2 ? 0 : R.range(0.8, 1.6), t: R.range(0, 9), jump: 0, away: 0 });
      return;
    }
  }

  /** @param car the player. People step back from anything that comes near: nobody can be run over. */
  update(dt, car) {
    const o = this.o, out = {};
    this.frame = (this.frame || 0) + 1;
    if (this.frame % 20 === 1) this._showStalls(car);
    let turn = 0;
    for (const q of this.people) {
      if (!q.on) { this._spawn(q, car.x, car.z, !this.warm); if (!q.on) { this._hide(q); continue; } }
      const p = q.r.path;
      q.t += dt;
      q.s += q.dir * q.v * dt * (q.away > 0.2 ? 0 : 1);
      if (q.s < 6 || q.s > p.length - 6) { if (p.closed) q.s = (q.s + p.length) % p.length; else { q.dir *= -1; q.s = clamp(q.s, 6, p.length - 6); } }
      const g = p.point(q.s, q.side * (q.lat + q.away), out), x = g.x, z = g.z;
      const dx = x - car.x, dz = z - car.z, d = Math.hypot(dx, dz);
      if (d > 150) { q.on = false; this._hide(q); continue; }
      // Hurry over side streets. Looking that up is slow, so everyone gets a turn every eighth frame.
      if (++turn % 8 === this.frame % 8) q.cross = d > 12 && W.index.near(x, z).edge < 0.7;
      if (q.cross) q.s += q.dir * dt * 3.5;
      // A car on the pavement: jump well clear.
      const reach = 3.4 + car.speed * 0.22;
      const danger = d < reach && car.speed > 1.5;
      if (danger && q.away < 0.3) q.jump = 0.35;
      q.away = damp(q.away, danger ? 3.6 : 0, danger ? 14 : 1.2, dt);
      q.jump = Math.max(0, q.jump - dt);
      // Whatever happens, never closer than the edge of the car.
      let px = x, pz = z;
      const C = Math.cos(car.h), S = Math.sin(car.h), l = dx * C - dz * S, f = dx * S + dz * C, w = car.halfW + 0.55;
      if (Math.abs(l) < w && Math.abs(f) < car.halfL + 0.5) { const k = (l < 0 ? -1 : 1) * w - l; px += C * k; pz -= S * k; }
      const y = this.world.height(px, pz), walking = q.v > 0 && q.away < 0.4;
      o.position.set(px, y + Math.sin((q.jump / 0.35) * Math.PI) * 0.5 + (walking ? Math.abs(Math.sin(q.t * 5.5)) * 0.045 : 0), pz);
      o.rotation.set(0, walking ? g.h + (q.dir < 0 ? Math.PI : 0) : Math.atan2(-g.tz * q.side, g.tx * q.side), walking ? Math.sin(q.t * 5.5) * 0.055 : Math.sin(q.t * 1.3) * 0.015);
      o.scale.setScalar(1); o.updateMatrix();
      q.m.setMatrixAt(q.k, o.matrix);
      q.x = px; q.z = pz;
    }
    this.warm = true;
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
  }
  _hide(q) { this.o.scale.setScalar(0); this.o.updateMatrix(); q.m.setMatrixAt(q.k, this.o.matrix); }
}
