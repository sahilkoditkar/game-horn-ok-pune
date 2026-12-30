// Figures and loads, built from little shapes: people, animals, and what the truck carries.
import * as THREE from 'three';
import { Builder } from './geo.js';
import { vertexMat } from './scenery.js';

// --- people ------------------------------------------------------------------------------------------------
const SKIN = ['#8d5a3b', '#a86f4a', '#7a4a30', '#b98058'];
/**
 * look: sari | aaji | kurta | shirt | student | office | cook | artist | shop | kid | farmer | groom | trek
 * and for processions: dhol | tasha | flag | dancer | band | warkari
 */
export function person(look, i = 0, { wave = false, load = null } = {}) {
  const b = new Builder(), skin = SKIN[i % 4], hair = look === 'aaji' ? '#e4e2dc' : '#17130f';
  const S = { sari: ['#c2255c', '#e8590c', '#7048e8', '#0b7285'][i % 4], aaji: '#2b8a3e', kurta: ['#f1efe8', '#ffd43b', '#a5d8ff', '#ffc9a3'][i % 4], shirt: ['#3a56c5', '#d8372a', '#5c940d', '#868e96'][i % 4], student: '#4aa3ff', office: '#f1f3f5', cook: '#fff4e0', artist: '#e07a3a', shop: '#d8372a', kid: ['#ff922b', '#20c997'][i % 2],
    farmer: '#f8f9fa', groom: '#fff3d6', trek: ['#20c997', '#ff6b9d'][i % 2], dhol: '#f8f9fa', tasha: '#f8f9fa', flag: '#f8f9fa', dancer: ['#e64980', '#4c6ef5', '#fab005'][i % 3], band: '#c92a2a', warkari: '#f8f9fa' }[look];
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
    const k = look === 'kid' ? 0.72 : 1, white = ['farmer', 'dhol', 'tasha', 'flag', 'warkari', 'groom'].includes(look), pants = look === 'kurta' || white ? '#f8f1e0' : look === 'band' ? '#17191f' : look === 'office' ? '#343a40' : look === 'cook' ? '#5c677d' : '#2b3a55';
    if (k !== 1) b.at(0, 0, 0, 0, k);
    for (const s of [-1, 1]) b.beam([s * 0.09, 0.05, 0], [s * 0.09, 0.86, 0], 0.14, pants).box(s * 0.09, 0, 0.04, 0.12, 0.07, 0.25, '#3b2a20');
    if (look === 'kurta' || white) b.cyl(0, 0.56, 0, 0.25, 0.2, 0.86, 8, S); else b.cyl(0, 0.82, 0, 0.18, 0.21, 0.6, 8, S);
    b.blob(0, 1.59, 0, 0.115, 0.14, 0.12, skin, face).blob(0, 1.65, -0.025, 0.125, 0.105, 0.125, hair, face);
    const up = look === 'dancer';
    if (!['dhol', 'tasha', 'band', 'flag'].includes(look)) arm(-1, wave || up, S);
    if (look === 'office') b.beam([0.2, 1.36, 0], [0.34, 1.2, 0.14], 0.085, S).beam([0.34, 1.2, 0.14], [0.17, 1.53, 0.06], 0.07, skin).box(0.15, 1.5, 0.06, 0.03, 0.15, 0.07, '#17191f').box(0, 1.0, 0.2, 0.06, 0.38, 0.015, '#c92a2a').box(-0.36, 0.5, 0.05, 0.1, 0.3, 0.42, '#5a3a22');
    else if (!['dhol', 'tasha', 'band', 'flag'].includes(look)) arm(1, up, S);
    if (look === 'student') b.box(0, 0.95, -0.27, 0.32, 0.46, 0.2, '#e8590c').box(0, 1.0, -0.38, 0.24, 0.2, 0.05, '#c2410c');
    if (look === 'kurta' && i % 2) b.box(0, 1.7, -0.01, 0.23, 0.1, 0.27, '#f8f9fa'); // Gandhi topi
    if (look === 'cook') b.box(0, 0.72, 0.17, 0.36, 0.6, 0.04, '#e03131').box(0, 1.7, 0, 0.23, 0.09, 0.25, '#fff4e0');
    if (look === 'artist') b.box(0.05, 0.9, 0.2, 0.12, 0.1, 0.02, '#ffd43b').box(-0.08, 1.15, 0.2, 0.09, 0.08, 0.02, '#20c997');
    if (look === 'farmer') b.box(0, 1.7, -0.01, 0.23, 0.1, 0.27, '#f8f9fa').cyl(0, 0.86, 0.32, 0.2, 0.27, 0.2, 9, '#b98a55', { capColor: '#5c940d' }).blob(-0.08, 1.08, 0.3, 0.09, 0.08, 0.09, '#2f9e44').blob(0.1, 1.07, 0.35, 0.08, 0.07, 0.08, '#e03131');
    if (look === 'trek') b.box(0, 0.95, -0.27, 0.34, 0.56, 0.2, '#364fc7').cyl(0, 1.53, -0.28, 0.09, 0.09, 0.01, 6, '#ffd43b').beam([-0.2, 1.52, -0.28], [0.2, 1.52, -0.28], 0.13, '#ffd43b').cyl(0, 1.69, 0, 0.21, 0.19, 0.03, 10, '#e9d8a6').cyl(0, 1.7, 0, 0.13, 0.11, 0.1, 9, '#e9d8a6');
    if (['groom', 'dhol', 'tasha', 'flag'].includes(look)) {
      // A pheta: the wound turban with its fan and tail.
      const P = look === 'groom' ? '#e8175d' : '#ff7a1a';
      b.cyl(0, 1.64, 0, 0.14, 0.17, 0.12, 9, P).beam([0.06, 1.74, 0.02], [0.1, 1.9, -0.02], 0.09, P).beam([0.08, 1.68, -0.15], [0.09, 1.3, -0.2], 0.07, P);
      if (look === 'groom') { for (let k = -2; k <= 2; k++) b.beam([k * 0.045, 1.67, 0.15], [k * 0.05, 1.42, 0.16], 0.022, k % 2 ? '#ffffff' : '#ffd43b'); b.beam([-0.16, 1.4, 0.12], [0.14, 0.9, 0.19], 0.07, '#c92a2a').box(0, 0.98, 0.2, 0.2, 0.05, 0.03, '#ffc83d'); } else b.beam([-0.17, 1.4, 0.14], [0.17, 0.95, 0.18], 0.06, P);
    }
    if (look === 'dhol') { b.blob(0, 0.98, 0.36, 0.36, 0.25, 0.25, '#a5662f', { jag: 0, detail: 1 }).box(-0.3, 0.79, 0.36, 0.06, 0.38, 0.38, '#fff4e0').box(0.3, 0.79, 0.36, 0.06, 0.38, 0.38, '#fff4e0').box(-0.12, 0.74, 0.36, 0.05, 0.48, 0.48, '#ff7a1a').box(0.12, 0.74, 0.36, 0.05, 0.48, 0.48, '#ff7a1a'); for (const s of [-1, 1]) b.beam([s * 0.2, 1.36, 0], [s * 0.42, 1.2, 0.2], 0.085, S).beam([s * 0.42, 1.2, 0.2], [s * 0.46, 1.08, 0.36], 0.07, skin).beam([s * 0.6, 1.24, 0.42], [s * 0.42, 1.0, 0.36], 0.025, '#5a3a22'); }
    if (look === 'tasha') { b.cyl(0, 0.92, 0.33, 0.12, 0.24, 0.17, 10, '#c58b2f', { capColor: '#fff4e0' }); for (const s of [-1, 1]) b.beam([s * 0.2, 1.36, 0], [s * 0.3, 1.14, 0.12], 0.085, S).beam([s * 0.3, 1.14, 0.12], [s * 0.14, 1.2, 0.32], 0.07, skin); }
    if (look === 'flag') { for (const s of [-1, 1]) b.beam([s * 0.2, 1.36, 0], [0.02, 1.2, 0.26], 0.085, S); b.beam([0, 0.8, 0.26], [0, 3.5, 0.34], 0.045, '#8a5a34'); for (const k of [0, 1]) b.tri([0, 3.45, 0.34], [0, 2.5, 0.31], [k ? 1.0 : 1.0, 3.35, 0.2], '#ff7a1a').tri([1.0, 3.35, 0.2], [0, 2.5, 0.31], [0, 3.45, 0.34], '#ff7a1a').tri([0, 2.98, 0.32], [0, 2.4, 0.31], [0.85, 2.45, 0.2], '#ff922b').tri([0.85, 2.45, 0.2], [0, 2.4, 0.31], [0, 2.98, 0.32], '#ff922b'); }
    if (look === 'band') { b.cyl(0, 1.68, 0, 0.13, 0.13, 0.16, 9, '#17191f').cyl(0, 1.84, 0.02, 0.05, 0.02, 0.14, 5, '#ffd43b').box(0, 1.1, 0.19, 0.28, 0.04, 0.02, '#ffd43b').box(0, 1.24, 0.19, 0.3, 0.04, 0.02, '#ffd43b'); for (const s of [-1, 1]) b.beam([s * 0.2, 1.36, 0], [s * 0.26, 1.3, 0.24], 0.085, S).beam([s * 0.26, 1.3, 0.24], [s * 0.05, 1.5, 0.34], 0.07, skin); b.beam([0, 1.54, 0.12], [0, 1.56, 0.62], 0.05, '#ffc83d').blob(0, 1.57, 0.68, 0.11, 0.11, 0.06, '#ffd866', { jag: 0, detail: 1 }); }
    if (look === 'warkari') { b.box(0, 1.7, -0.01, 0.23, 0.1, 0.27, '#f8f9fa').box(0, 1.6, 0.115, 0.03, 0.08, 0.01, '#8a5a34').beam([-0.17, 1.4, 0.13], [-0.13, 0.95, 0.18], 0.07, '#ff7a1a'); if (i % 2) b.beam([0.25, 0.84, 0.12], [0.25, 2.7, 0.12], 0.035, '#8a5a34').tri([0.25, 2.7, 0.12], [0.25, 2.1, 0.12], [0.95, 2.4, 0.05], '#ff7a1a').tri([0.95, 2.4, 0.05], [0.25, 2.1, 0.12], [0.25, 2.7, 0.12], '#ff7a1a'); }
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
  } else if (kind === 'pots') {
    b.box(0, 0, 0, 1.7, 0.12, 3.2, '#d9c27a', { top: '#e6d28c' });
    const cl = ['#c8693a', '#b65a30', '#d47a48'];
    const pot = (x, y, z, r, k) => b.blob(x, y + r * 0.85, z, r, r * 0.88, r, cl[k % 3], { jag: 0, detail: 1, shade: 0.35 }).cyl(x, y + r * 1.55, z, r * 0.42, r * 0.52, r * 0.24, 9, cl[(k + 1) % 3], { capColor: '#3b2418' });
    for (let i = 0; i < 24; i++) pot(-0.6 + (i % 4) * 0.4, 0.1, -1.3 + (i >> 2) * 0.52, 0.215, i);
    for (let i = 0; i < 15; i++) pot(-0.4 + (i % 3) * 0.4, 0.45, -1.04 + Math.floor(i / 3) * 0.52, 0.2, i + 1);
    for (let i = 0; i < 4; i++) pot(-0.02 + (i % 2) * 0.05, 0.78, -0.78 + i * 0.52, 0.19, i + 2);
    add(b.geometry());
  } else if (kind === 'goats') {
    b.box(0, 0, 0, 1.75, 0.08, 3.3, '#d9c27a');
    add(b.geometry());
    g.goats = [[-0.42, 0.9, 0.2], [0.44, 0.35, 2.9], [-0.4, -0.45, -0.3], [0.42, -1.05, 0.5]].map(([x, z, h], i) => { const m = add(goat(i)); m.position.set(x, 0.08, z); m.rotation.y = h; return m; });
  } else if (kind === 'haldi') {
    for (let i = 0; i < 11; i++) {
      const top = i > 7, x = top ? 0 : i % 2 ? 0.44 : -0.44, z = top ? -0.8 + (i - 8) * 0.85 : -1.2 + (i >> 1) * 0.82, y = top ? 0.66 : 0;
      b.blob(x, y + 0.34, z, 0.4, 0.38, 0.37, i % 2 ? '#cdb384' : '#bda072', { jag: 0.06, detail: 1, seed: i }).cyl(x, y + 0.6, z, 0.29, 0.3, 0.1, 10, '#e8d3a4', { capColor: '#ffc400' }).blob(x, y + 0.7, z, 0.24, 0.12, 0.24, '#ffcf1f', { jag: 0.1, detail: 1, seed: i });
    }
    add(b.geometry());
  } else if (kind === 'fruit') {
    for (let i = 0; i < 12; i++) {
      const top = i > 7, x = top ? 0 : i % 2 ? 0.45 : -0.45, z = top ? -1.05 + (i - 8) * 0.72 : -1.2 + (i >> 1) * 0.8, y = top ? 0.52 : 0;
      b.box(x, y, z, 0.84, 0.36, 0.7, '#b98a55', { top: '#7a5a34' }).box(x, y + 0.1, z, 0.86, 0.06, 0.72, '#8a5a34');
      for (let k = 0; k < 6; k++) b.blob(x - 0.26 + (k % 3) * 0.26, y + 0.41, z - 0.15 + (k > 2 ? 0.3 : 0), 0.125, 0.115, 0.125, k % 2 ? '#8fbf5a' : '#a6cf6e', { jag: 0.12, detail: 1, seed: k });
    }
    add(b.geometry());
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

// --- animals ----------------------------------------------------------------------------------------------------
export function cow() {
  const b = new Builder(), C = '#efe6d6', D = '#b88b62', o = { jag: 0.03, detail: 1, shade: 0.2 };
  b.blob(0, 1.0, 0, 0.36, 0.38, 0.82, C, o).blob(0, 1.36, 0.42, 0.18, 0.2, 0.24, C, o).blob(0, 1.28, 0.98, 0.16, 0.19, 0.28, C, o).blob(0, 1.18, 1.22, 0.12, 0.12, 0.12, '#d9b9a3', o).blob(0.24, 1.05, -0.2, 0.16, 0.22, 0.3, D, o);
  for (const s of [-1, 1]) { for (const z of [-0.52, 0.5]) b.beam([s * 0.2, 0, z], [s * 0.2, 0.85, z], 0.13, C).box(s * 0.2, 0, z, 0.14, 0.08, 0.15, '#4a3a2c'); b.beam([s * 0.09, 1.44, 0.9], [s * 0.17, 1.68, 0.96], 0.05, s > 0 ? '#e8590c' : '#1971c2').beam([s * 0.14, 1.34, 0.84], [s * 0.32, 1.28, 0.8], 0.09, C); }
  b.beam([0, 1.2, -0.78], [0.05, 0.5, -0.9], 0.05, C).blob(0.05, 0.45, -0.9, 0.06, 0.1, 0.06, '#4a3a2c', o);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; b.blob(Math.cos(a) * 0.22, 1.22 + Math.sin(a) * 0.22, 0.76, 0.055, 0.055, 0.055, i % 2 ? '#ff922b' : '#ffd43b', { jag: 0 }); }
  return b.geometry();
}
export function goat(i = 0) {
  const b = new Builder(), C = ['#6b4a32', '#efe6d6', '#2f2a26', '#b08a62'][i % 4], D = ['#efe6d6', '#8a5a34', '#efe6d6', '#6b4a32'][i % 4], o = { jag: 0.05, detail: 1, shade: 0.25 };
  b.blob(0, 0.56, 0, 0.19, 0.2, 0.4, C, o).blob(0.1, 0.6, -0.12, 0.12, 0.13, 0.16, D, o).beam([0, 0.66, 0.3], [0, 0.92, 0.46], 0.16, C).blob(0, 0.98, 0.54, 0.09, 0.1, 0.17, C, o).box(0, 0.8, 0.62, 0.035, 0.1, 0.035, D);
  for (const s of [-1, 1]) { for (const z of [-0.26, 0.26]) b.beam([s * 0.11, 0, z], [s * 0.11, 0.46, z], 0.065, C); b.beam([s * 0.05, 1.05, 0.46], [s * 0.09, 1.2, 0.34], 0.035, '#3b3128').beam([s * 0.08, 1.02, 0.48], [s * 0.21, 0.92, 0.46], 0.055, D); }
  b.beam([0, 0.68, -0.38], [0, 0.8, -0.46], 0.05, D);
  return b.geometry();
}
export function dog(i = 0) {
  const b = new Builder(), C = ['#b98a55', '#4a3a2c', '#e6d5b8'][i % 3], D = ['#efe0c4', '#b98a55', '#b98a55'][i % 3], o = { jag: 0.03, detail: 1, shade: 0.22 };
  b.blob(0, 0.42, 0, 0.13, 0.14, 0.33, C, o).blob(0, 0.4, 0.18, 0.12, 0.13, 0.14, D, o).beam([0, 0.46, 0.26], [0, 0.62, 0.36], 0.13, C).blob(0, 0.67, 0.42, 0.09, 0.09, 0.11, C, o).beam([0, 0.64, 0.5], [0, 0.63, 0.6], 0.08, D).blob(0, 0.66, 0.61, 0.025, 0.02, 0.02, '#17191f', { jag: 0, detail: 0 });
  for (const s of [-1, 1]) { for (const z of [-0.22, 0.2]) b.beam([s * 0.08, 0, z], [s * 0.08, 0.36, z], 0.06, C); b.beam([s * 0.06, 0.72, 0.39], [s * 0.1, 0.83, 0.37], 0.05, C); }
  b.beam([0, 0.48, -0.31], [0, 0.72, -0.44], 0.05, C);
  return b.geometry();
}
/** A white horse in wedding dress, with the groom in the saddle. */
export function weddingHorse() {
  const b = new Builder(), C = '#f4f1ea', o = { jag: 0.02, detail: 1, shade: 0.2 }, gold = '#ffc83d', red = '#d6336c';
  b.blob(0, 1.25, 0, 0.33, 0.36, 0.82, C, o).beam([0, 1.45, 0.62], [0, 2.05, 1.02], 0.34, C).blob(0, 2.12, 1.14, 0.15, 0.17, 0.24, C, o).beam([0, 2.08, 1.2], [0, 1.88, 1.5], 0.2, C);
  for (const s of [-1, 1]) { for (const z of [-0.55, 0.55]) b.beam([s * 0.18, 0, z], [s * 0.18, 1.1, z], 0.14, C).box(s * 0.18, 0, z, 0.16, 0.1, 0.17, '#4a3a2c').beam([s * 0.18, 0.42, z], [s * 0.18, 0.52, z], 0.18, red); b.beam([s * 0.07, 2.24, 1.06], [s * 0.09, 2.42, 1.08], 0.07, C); }
  b.beam([0, 2.25, 0.96], [0, 1.6, 0.52], 0.13, '#cfc6b4').beam([0, 1.45, -0.78], [0, 0.6, -0.95], 0.13, '#cfc6b4').beam([0, 2.25, 1.16], [0, 2.62, 1.12], 0.09, red);
  b.box(0, 1.52, -0.05, 0.74, 0.1, 0.86, red, { top: gold }).box(0, 0.98, -0.05, 0.72, 0.56, 0.8, red).box(0, 0.94, -0.05, 0.74, 0.08, 0.84, gold);
  // The groom.
  b.cyl(0, 1.6, -0.05, 0.21, 0.2, 0.62, 9, '#fff3d6').blob(0, 2.38, -0.05, 0.115, 0.14, 0.12, '#a86f4a', { jag: 0, detail: 1 }).cyl(0, 2.44, -0.05, 0.14, 0.17, 0.13, 9, '#e8175d').beam([0.05, 2.55, -0.05], [0.1, 2.75, -0.1], 0.1, '#e8175d');
  for (const s of [-1, 1]) b.beam([s * 0.16, 1.64, -0.02], [s * 0.4, 1.25, 0.18], 0.16, '#fff3d6').beam([s * 0.4, 1.25, 0.18], [s * 0.4, 0.9, 0.12], 0.12, '#fff3d6').beam([s * 0.2, 2.14, -0.05], [s * 0.24, 1.82, 0.2], 0.09, '#fff3d6');
  for (let k = -2; k <= 2; k++) b.beam([k * 0.045, 2.46, 0.1], [k * 0.05, 2.2, 0.11], 0.022, k % 2 ? '#ffffff' : '#ffd43b');
  return b.geometry();
}
/** The palkhi: a silver palanquin under a canopy, on the shoulders of four warkaris. */
export function palkhi() {
  const b = new Builder(), silver = '#d5dbe1', gold = '#ffc83d';
  for (const s of [-1, 1]) b.beam([s * 0.32, 1.42, -1.7], [s * 0.32, 1.42, 1.7], 0.07, '#8a5a34');
  b.box(0, 1.42, 0, 0.94, 0.34, 1.3, silver, { top: '#c2255c' }).box(0, 1.76, -0.5, 0.86, 0.36, 0.14, silver).box(0, 1.76, 0.1, 0.5, 0.2, 0.42, '#ff922b', { top: gold }).cyl(0, 1.96, 0.1, 0.1, 0.12, 0.2, 9, gold);
  for (const x of [-0.42, 0.42]) for (const z of [-0.58, 0.58]) b.beam([x, 1.76, z], [x, 2.55, z], 0.05, gold);
  b.box(0, 2.52, 0, 1.06, 0.1, 1.42, '#c2255c', { top: '#ff7a1a' }).cyl(0, 2.62, 0, 0.5, 0.08, 0.4, 10, '#ff7a1a').blob(0, 3.06, 0, 0.07, 0.09, 0.07, gold, { jag: 0 });
  for (let i = 0; i < 14; i++) { const t = i / 13; b.blob(-0.5 + t, 2.46 - Math.sin(t * Math.PI) * 0.12, 0.72, 0.055, 0.055, 0.055, i % 2 ? '#ff922b' : gold, { jag: 0, detail: 0 }).blob(-0.5 + t, 2.46 - Math.sin(t * Math.PI) * 0.12, -0.72, 0.055, 0.055, 0.055, i % 2 ? '#ff922b' : gold, { jag: 0, detail: 0 }); }
  for (const x of [-0.32, 0.32]) for (const z of [-1.35, 1.35]) b.at(x * 1.15, 0, z).cyl(0, 0.56, 0, 0.22, 0.19, 0.84, 8, '#f8f9fa').blob(0, 1.6, 0, 0.115, 0.14, 0.12, '#8d5a3b', { jag: 0, detail: 1 }).box(0, 1.7, 0, 0.23, 0.1, 0.27, '#f8f9fa').beam([-0.09, 0.05, 0], [-0.09, 0.6, 0], 0.13, '#f8f1e0').beam([0.09, 0.05, 0], [0.09, 0.6, 0], 0.13, '#f8f1e0');
  b.at(0, 0, 0);
  return b.geometry();
}
