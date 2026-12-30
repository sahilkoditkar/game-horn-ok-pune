// The places out of town: an arch with the name over the road, houses, stalls, and something to see at each.
import * as THREE from 'three';
import { Builder } from './geo.js';
import { vertexMat } from './scenery.js';
import { canvasTex } from './textures.js';
import { TOWNS, SPAN } from './jobs.js';
import { ROAD, FAIR } from './worlddef.js';
import { goat } from './figures.js';

const DEVA = '"Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", FreeSans, sans-serif';
const archText = (t) => canvasTex('arch-' + t.id, 1024, 128, (g, w, h) => {
  g.fillStyle = '#c2255c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd43b'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff4e0'; g.font = `800 76px ${DEVA}`; g.fillText(t.local, w * 0.27, h / 2 + 6, w * 0.4);
  g.fillStyle = '#ffd43b'; g.font = 'italic 900 78px "Arial Narrow", Arial, sans-serif'; g.fillText(t.name.toUpperCase(), w * 0.7, h / 2 + 4, w * 0.5);
}, { repeat: false });
const board = (key, big, small, bg, fg) => canvasTex('board-' + key, 512, 160, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.font = `800 74px ${DEVA}`; g.fillText(big, w / 2, h * 0.38, w - 50);
  g.font = 'italic 900 44px "Arial Narrow", Arial, sans-serif'; g.fillText(small, w / 2, h * 0.78, w - 50);
}, { repeat: false });

const flag = (b, x, y, z, s = 1, c = '#ff7a1a') => b.cyl(x, y, z, 0.05, 0.04, 2.6 * s, 5, '#d9dde0').tri([x, y + 2.6 * s, z], [x, y + 1.5 * s, z], [x + 1.5 * s, y + 2.05 * s, z], c).tri([x + 1.5 * s, y + 2.05 * s, z], [x, y + 1.5 * s, z], [x, y + 2.6 * s, z], c);

/** A hill-fort gate: rough black basalt, two bastions and a run of wall, with a cannon in front. */
function fort(b, solid) {
  const S = '#9c9083', T = '#b8ab9b', D = '#877b6f', K = '#4a3520';
  for (const s of [-1, 1]) {
    b.cyl(s * 5.6, -2, 0, 3.5, 2.9, 11, 12, S, { capColor: T }).cyl(s * 5.6, 8.2, 0, 3.2, 3.2, 0.5, 12, T);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; b.box(s * 5.6 + Math.cos(a) * 2.8, 8.7, Math.sin(a) * 2.8, 0.95, 1, 0.95, T); }
    for (let i = 0; i < 4; i++) { b.box(s * (10.6 + i * 4.4), -2, -0.8 - i * 0.7, 4.8, 8.2 - i * 0.7, 2.2, i % 2 ? D : S, { top: T }); for (const k of [-1.3, 1.3]) b.box(s * (10.6 + i * 4.4) + k, 6.2 - i * 0.7, -0.8 - i * 0.7, 1.2, 0.9, 2.2, T); }
    solid(s * 5.6, 0, 3.2, 3.2); solid(s * 17, -1.8, 9, 1.6);
    flag(b, s * 5.6, 9, 0, 1.5);
  }
  b.box(0, 5.6, 0, 6.4, 3, 3.2, S, { top: T }).box(-2.6, -2, 0, 1.4, 7.7, 3.2, S).box(2.6, -2, 0, 1.4, 7.7, 3.2, S).box(0, 5.2, 1.7, 5.4, 0.5, 0.3, T).box(0, -0.5, -1.2, 4, 6.3, 0.4, K);
  for (let i = -2; i <= 2; i++) b.box(i * 1.25, 8.6, 1.1, 0.7, 0.9, 0.7, T);
  for (const x of [-1.2, 0, 1.2]) for (let k = 0; k < 5; k++) b.box(x, 0.4 + k, -0.96, 0.16, 0.16, 0.12, '#c9a227');
  solid(0, -0.6, 3, 1.4);
  // The cannon.
  b.box(8, 0, 6.6, 1.1, 0.5, 1.6, D).beam([8, 0.75, 5.6], [8, 1.15, 8.2], 0.42, '#2b2d30').blob(8, 0.75, 5.6, 0.27, 0.27, 0.27, '#2b2d30', { jag: 0 }).blob(8, 1.15, 8.2, 0.2, 0.2, 0.05, '#0c0d0e', { jag: 0 });
  solid(8, 6.8, 0.8, 1.4);
}
/** A temple: plinth, pillared hall, stepped spire and two lamp towers. */
function temple(b, solid, gold) {
  const S = gold ? '#d8b56a' : '#f1e6cf', T = gold ? '#f0cf83' : '#fff8ea', A = gold ? '#e8590c' : '#d6336c', G = '#ffc83d';
  b.box(0, -1.5, 0, 17, 2.3, 13, '#8f867a', { top: '#b5aa9a' }); for (let i = 0; i < 4; i++) b.box(0, -1.5, 6.9 + i * 0.5, 5, 2.1 - i * 0.5, 0.6, '#a59b8c');
  b.box(0, 0.8, -2.6, 8, 5, 6.4, S, { top: T }).box(0, 5.8, -2.6, 8.8, 0.5, 7.2, A, { top: T }).box(0, 5.1, 3.2, 8.8, 0.7, 5, A, { top: T });
  for (const x of [-3.6, -1.3, 1.3, 3.6]) b.cyl(x, 0.8, 5, 0.34, 0.28, 4.3, 8, T).box(x, 4.8, 5, 0.8, 0.3, 0.8, G);
  b.box(0, 0.8, 0.62, 2.2, 3.4, 0.1, '#4a2c1a').box(0, 4.2, 0.66, 2.8, 0.4, 0.2, G);
  for (let i = 0; i < 6; i++) { const w = 6.6 - i * 0.95; b.box(0, 6.3 + i * 1.35, -2.8, w, 1.0, w * 0.86, i % 2 ? T : S, { top: S }).box(0, 7.3 + i * 1.35, -2.8, w + 0.35, 0.35, w * 0.86 + 0.35, i % 2 ? A : G); for (const s of [-1, 1]) b.blob(s * w * 0.42, 7.95 + i * 1.35, -2.8 + w * 0.36, 0.28, 0.42, 0.28, G, { jag: 0, detail: 0 }); }
  b.blob(0, 15, -2.8, 0.8, 0.7, 0.8, T, { jag: 0 }).cyl(0, 15.5, -2.8, 0.3, 0.05, 1.3, 8, G); flag(b, 0.2, 15.6, -2.8, 1.3);
  for (const s of [-1, 1]) {
    // Deepmala: a stone tower studded with brackets for lamps.
    b.cyl(s * 7.4, -1, 10.4, 1.1, 0.42, 9, 10, S).blob(s * 7.4, 8.2, 10.4, 0.4, 0.45, 0.4, G, { jag: 0 });
    for (let k = 0; k < 8; k++) for (let q = 0; q < 5; q++) { const a = q * 1.2566 + k * 0.6, r = 1.05 - k * 0.075; b.box(s * 7.4 + Math.cos(a) * r, 0.9 + k * 0.85, 10.4 + Math.sin(a) * r, 0.26, 0.12, 0.26, '#7d7264').box(s * 7.4 + Math.cos(a) * r, 1.02 + k * 0.85, 10.4 + Math.sin(a) * r, 0.1, 0.16, 0.1, '#ff922b'); }
    solid(s * 7.4, 10.4, 1.1, 1.1);
  }
  solid(0, 0.8, 8.6, 7.8);
}
/** Market sheds with sacks and crates, and a pen of goats. */
function market(b, solid) {
  for (const s of [-1, 1]) {
    for (const x of [-7, 0, 7]) for (const z of [-3, 3]) b.box(s * 10 + x, -1, z, 0.25, 5, 0.25, '#5c677d');
    for (let i = 0; i < 16; i++) { const x = s * 10 - 8 + i, c = i % 2 ? '#9aa7b1' : '#b7c1c9', P = (X, Z, Y) => [X, Y, Z]; b.quad(P(x, 4.4, 3.8), P(x + 1, 4.4, 3.8), P(x + 1, 0, 5.2), P(x, 0, 5.2), c).quad(P(x, 0, 5.2), P(x + 1, 0, 5.2), P(x + 1, -4.4, 3.8), P(x, -4.4, 3.8), c).quad(P(x, 0, 5.1), P(x + 1, 0, 5.1), P(x + 1, 4.4, 3.7), P(x, 4.4, 3.7), '#59626a').quad(P(x, -4.4, 3.7), P(x + 1, -4.4, 3.7), P(x + 1, 0, 5.1), P(x, 0, 5.1), '#59626a'); }
    for (let i = 0; i < 14; i++) { const x = s * 10 - 6.4 + (i % 7) * 2.1, z = i > 6 ? 1.6 : -1.6; if (i % 3) for (let k = 0; k < 3; k++) b.blob(x + (k - 1) * 0.6, 0.32 + (k === 1 ? 0.45 : 0), z, 0.42, 0.34, 0.5, '#c9ad7c', { jag: 0.06, seed: i + k }); else b.box(x, 0, z, 1.3, 0.5, 0.9, '#a9764a', { top: ['#e03131', '#f08c00', '#7048e8'][i % 3] }).box(x, 0.5, z, 1.2, 0.4, 0.8, '#b98a55', { top: ['#2f9e44', '#e03131'][i % 2] }); }
    solid(s * 10, 0, 7.6, 3.4);
  }
  for (let i = 0; i <= 8; i++) for (const z of [7, 11]) b.box(-4 + i, 0, z, 0.1, 1.15, 0.1, '#7a5a34');
  for (const y of [0.5, 1.0]) { for (const z of [7, 11]) b.box(0, y, z, 8, 0.08, 0.07, '#9a7446'); for (const x of [-4, 4]) b.box(x, y, 9, 0.07, 0.08, 4, '#9a7446'); }
  solid(0, 9, 4.1, 2.1);
}
/** A wedding under a striped tent, with a gate of marigolds. */
function pandal(b, solid) {
  const cols = ['#e8175d', '#ffd43b'];
  for (let i = 0; i < 14; i++) { const x = -9.8 + i * 1.4, c = cols[i % 2], q = [[[x, 4.6, 6], [x + 1.4, 4.6, 6], [x + 1.4, 7.6, 0], [x, 7.6, 0]], [[x, 7.6, 0], [x + 1.4, 7.6, 0], [x + 1.4, 4.6, -6], [x, 4.6, -6]]]; for (const f of q) b.quad(...f, c).quad(f[3], f[2], f[1], f[0], c); b.quad([x, 3.9, 6.02], [x + 1.4, 3.9, 6.02], [x + 1.4, 4.6, 6], [x, 4.6, 6], cols[(i + 1) % 2]); }
  for (const x of [-9.6, -3.4, 3.4, 9.6]) for (const z of [-5.8, 5.8]) { b.cyl(x, -1, z, 0.13, 0.13, 5.6, 6, '#fff4e0'); for (let k = 0; k < 5; k++) b.blob(x, 0.6 + k * 0.85, z, 0.2, 0.2, 0.2, k % 2 ? '#ff922b' : '#ffd43b', { jag: 0.1, detail: 0 }); }
  b.box(0, -0.5, -3.8, 7, 1.2, 3, '#c2255c', { top: '#ffe066' }).box(0, 0.7, -5.2, 7, 3.2, 0.2, '#ffd43b'); for (const s of [-1, 1]) b.box(s * 0.7, 0.7, -4.1, 1, 0.5, 0.9, '#c9a227').box(s * 0.7, 1.2, -4.5, 1, 1.1, 0.15, '#c92a2a');
  for (let i = 0; i < 24; i++) b.box(-6.6 + (i % 8) * 1.9, 0, 0.2 + (i >> 3) * 1.5, 0.5, 0.48, 0.5, '#e03131').box(-6.6 + (i % 8) * 1.9, 0.48, 0.42 + (i >> 3) * 1.5, 0.5, 0.55, 0.06, '#e03131');
  // The gate by the road.
  for (const s of [-1, 1]) b.cyl(s * 2.8, -0.5, 9.6, 0.25, 0.25, 4.6, 8, '#fff4e0'); b.box(0, 4, 9.6, 6.4, 0.9, 0.5, '#e8175d', { top: '#ffd43b' });
  for (let i = 0; i <= 22; i++) { const t = i / 22; b.blob(-2.8 + t * 5.6, 3.9 - Math.sin(t * Math.PI * 3) ** 2 * 0.6, 9.9, 0.16, 0.16, 0.16, i % 2 ? '#ff922b' : '#ffd43b', { jag: 0.1, detail: 0 }); }
  for (const s of [-1, 1]) solid(s * 2.8, 9.6, 0.4, 0.4);
  solid(0, -1, 9.8, 5);
}
/** A long chikki shop and a lookout with a railing. */
function hill(b, solid) {
  b.box(-8, -1, -1, 15, 5.4, 7, '#f3d9a4', { top: '#d9b36a' }).box(-8, 4.4, -1, 15.8, 0.4, 7.8, '#c92a2a').box(-8, 4.8, -1.4, 11, 3.2, 5.6, '#fff4e0', { top: '#c92a2a' });
  for (let i = 0; i < 6; i++) { const x = -14 + i * 2.4; b.box(x, 0.1, 2.56, 2, 1.1, 0.1, '#8a5a34').box(x, 1.3, 2.54, 2, 1.9, 0.06, '#5b3a22'); for (let k = 0; k < 6; k++) b.box(x - 0.6 + (k % 3) * 0.6, 1.36 + (k > 2 ? 0.75 : 0), 2.6, 0.44, 0.44, 0.08, ['#d9a441', '#ffd43b', '#e8590c'][(k + i) % 3]); }
  for (let i = 0; i < 12; i++) { const x = -15.2 + i * 1.2; b.quad([x, 3.2, 4.4], [x + 1.2, 3.2, 4.4], [x + 1.2, 4.1, 2.5], [x, 4.1, 2.5], i % 2 ? '#fff4e0' : '#d6336c').quad([x, 4.1, 2.5], [x + 1.2, 4.1, 2.5], [x + 1.2, 3.2, 4.4], [x, 3.2, 4.4], i % 2 ? '#fff4e0' : '#d6336c'); }
  solid(-8, -1, 7.6, 3.6);
  b.box(10, -2, 0, 12, 2.4, 9, '#8f867a', { top: '#c4b89f' }).cyl(10, 0.4, -1, 0.2, 0.2, 3, 8, '#7a3b22').cyl(10, 3.2, -1, 3.6, 0.2, 1.7, 8, '#a5482f'); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.cyl(10 + Math.cos(a) * 2.8, 0.4, -1 + Math.sin(a) * 2.8, 0.12, 0.12, 2.9, 6, '#7a3b22'); }
  for (let i = 0; i <= 10; i++) b.box(4.2 + i * 1.16, 0.4, -4.3, 0.1, 1.1, 0.1, '#e9ecef'); b.box(10, 1.4, -4.3, 11.8, 0.1, 0.12, '#e9ecef').box(10, 0.95, -4.3, 11.8, 0.06, 0.08, '#e9ecef');
  solid(10, 0, 6, 4.6);
}
const SIGHTS = { fort: [fort, 21], temple: [temple, 21], market: [market, 17], pandal: [pandal, 16], hill: [hill, 14] };

/** A bullock cart at rest, loaded with sugarcane. */
function bullockCart(b) {
  b.box(0, 0.85, -0.5, 1.5, 0.12, 2.6, '#8a5a34').beam([0, 0.9, 0.7], [0, 1.0, 3.4], 0.1, '#7a4a2a').beam([-0.8, 1.08, 3.2], [0.8, 1.08, 3.2], 0.1, '#7a4a2a');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, c = ((i + 1) / 12) * 6.2832, P = (t, r) => [s * 0.86, 0.72 + Math.sin(t) * r, -0.5 + Math.cos(t) * r]; b.beam(P(a, 0.66), P(c, 0.66), 0.11, '#5a3a22'); if (i % 2) b.beam([s * 0.86, 0.72, -0.5], P(a, 0.66), 0.06, '#c9391f'); }
    b.blob(s * 0.5, 1.05, 2.5, 0.27, 0.34, 0.75, '#efe6d6', { jag: 0.03, detail: 1 }).blob(s * 0.5, 1.42, 2.9, 0.15, 0.2, 0.2, '#efe6d6', { jag: 0 }).blob(s * 0.5, 1.25, 3.5, 0.14, 0.16, 0.27, '#efe6d6', { jag: 0 });
    for (const x of [-0.13, 0.13]) { for (const z of [2.05, 2.95]) b.beam([s * 0.5 + x, 0, z], [s * 0.5 + x, 0.85, z], 0.12, '#e4d9c4'); b.beam([s * 0.5 + x * 0.6, 1.4, 3.45], [s * 0.5 + x * 1.5, 1.8, 3.4], 0.05, s > 0 ? '#e8590c' : '#1971c2'); }
  }
  for (let i = 0; i < 26; i++) b.beam([-0.6 + (i % 7) * 0.2, 1.05 + Math.floor(i / 7) * 0.17, -2.2], [-0.62 + (i % 7) * 0.205, 1.1 + Math.floor(i / 7) * 0.17, 1.0], 0.13, i % 3 ? '#8f7a3e' : '#7aa04a');
}

/**
 * Builds every town into the world.
 * @returns places for the city to fill: [{ town, at(along, lat), stalls: [[x, y, z, h]], far }]
 */
export function buildTowns(world) {
  const out = [];
  for (const t of TOWNS) {
    const r = ROAD[t.road], p = r.path, hw = p.hw, b = new Builder(), far = -t.side;
    /** x, y, z of a point beside the road, and the heading that faces it. */
    const at = (along, lat) => { const q = p.point(t.s + along, lat, {}), o = p.point(t.s + along, 0, {}); return [q.x, world.height(q.x, q.z), q.z, Math.atan2(o.x - q.x, o.z - q.z)]; };
    const place = { town: t, at, far, stalls: [] };
    out.push(place);
    // The arches, one at each end. The fair has one, over its own stretch of road.
    for (const e of t.sight === 'fair' ? [-34] : [-SPAN, SPAN]) {
      const A = at(e, hw + 1.9), B = at(e, -hw - 1.9), o = p.point(t.s + e, 0, {}), y = world.height(o.x, o.z), W = (hw + 1.9) * 2, h = o.h;
      b.at(o.x, y, o.z, h);
      for (const s of [-1, 1]) b.box(s * W * 0.5, -2, 0, 1.3, 8.2, 1.3, '#f0d9a8', { top: '#ffc83d' }).box(s * W * 0.5, 0.6, 0, 1.45, 0.4, 1.45, '#c2255c').box(s * W * 0.5, 4.4, 0, 1.45, 0.35, 1.45, '#0e8f6e').blob(s * W * 0.5, 9, 0, 0.62, 0.8, 0.62, '#ffc83d', { jag: 0 });
      b.box(0, 6.2, 0, W + 1.4, 2.1, 0.8, '#0e8f6e', { top: '#ffc83d', bottom: true }).box(0, 8.3, 0, W * 0.5, 0.7, 0.7, '#c2255c', { top: '#ffc83d' }).cyl(0, 9, 0, 0.8, 0.1, 1.2, 8, '#ffc83d'); flag(b, 0, 10, 0, 0.8);
      for (let i = 0; i <= 26; i++) { const k = i / 26; b.blob(-W / 2 + 0.7 + k * (W - 1.4), 6.05 - Math.abs(Math.sin(k * Math.PI * 4)) * 0.55, 0.42, 0.15, 0.15, 0.15, i % 2 ? '#ff922b' : '#ffd43b', { jag: 0, detail: 0 }); }
      for (const [k, H] of [[0.43, h], [-0.43, h + Math.PI]]) world._panel(o.x + Math.sin(h) * k, y + 7.25, o.z + Math.cos(h) * k, H, W * 0.94, 1.75, archText(t));
      world._circle(A[0], A[2], 0.85); world._circle(B[0], B[2], 0.85);
    }
    if (t.sight === 'fair') { for (let a = -26; a <= 30; a += 7) if (Math.abs(a) > 9) place.stalls.push(at(a, t.side * (hw + 4.6))); }
    else {
      const [sight, back] = SIGHTS[t.sight], [x, y, z, h] = at(4, far * (hw + back)), co = Math.cos(h), si = Math.sin(h);
      b.at(x, y, z, h);
      const solid = (dx, dz, hx, hz) => world._box(x + co * dx + si * dz, z - si * dx + co * dz, hx, hz, h);
      sight(b, solid, t.id === 'jejuri');
      if (t.sight === 'market') for (let i = 0; i < 7; i++) { const g = new THREE.Mesh(goat(i), vertexMat()), dx = -3 + (i % 4) * 2, dz = 8 + (i >> 2) * 2; g.position.set(x + co * dx + si * dz, y, z - si * dx + co * dz); g.rotation.y = i * 2.1; world.scene.add(g); }
      if (t.sight === 'hill') world._panel(x + co * -8 + si * 1.5, y + 6.45, z - si * -8 + co * 1.5, h, 9.4, 2.6, board('chikki', 'लोणावळा चिक्की', 'CHIKKI · FUDGE · TEA', '#c92a2a', '#ffe066'));
      // Stalls along both sides, leaving room at the stop and in front of the sight.
      for (let a = -50; a <= 50; a += 6.4) { if (Math.abs(a) > 9) place.stalls.push(at(a, t.side * (hw + 4.6))); if (Math.abs(a - 4) > 25) place.stalls.push(at(a, far * (hw + 4.6))); }
      const c = at(-46, far * (hw + 9.5));
      b.at(c[0], c[1], c[2], c[3] + 1.9); bullockCart(b);
      world._box(c[0] + Math.sin(c[3] + 1.9) * 0.7, c[2] + Math.cos(c[3] + 1.9) * 0.7, 1, 2.8, c[3] + 1.9);
    }
    const m = new THREE.Mesh(b.geometry(), vertexMat());
    m.castShadow = m.receiveShadow = true;
    world.scene.add(m);
  }
  return out;
}
/** Where houses go in a town: [along, lat] pairs. The sight and the stop keep their space. */
export function townPlots(t) {
  if (t.sight === 'fair') return [];
  const hw = ROAD[t.road].path.hw, out = [];
  for (let a = -48; a <= 48; a += 16) { out.push([a, t.side * (hw + 15)]); if (Math.abs(a - 4) > 32) out.push([a, -t.side * (hw + 17)]); }
  return out;
}
export const townNear = (x, z, m) => TOWNS.find((t) => t.sight !== 'fair' && Math.hypot(t.x - x, t.z - z) < m) || (Math.hypot(FAIR.x - x, FAIR.z - z) < m ? TOWNS.find((t) => t.sight === 'fair') : null);
