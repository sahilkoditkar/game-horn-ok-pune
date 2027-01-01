// What makes the place busy: people, stalls, shop signs, parked rickshaws, processions, dogs, pigeons and kites.
import * as THREE from 'three';
import * as W from './worlddef.js';
import { Builder } from './geo.js';
import { vertexMat } from './scenery.js';
import { canvasTex } from './textures.js';
import { rng, damp, clamp, lerp } from './util.js';
import { WADA, STOP, SPAN } from './jobs.js';
import { person, cow, dog, weddingHorse, palkhi, lookMat } from './figures.js';
import { rickshaw, scooter } from './vehicles.js';
import { NEAR, clayMat, folkMat, showMat } from './clay.js';
import { Troop } from './troop.js';
import { buildTowns, townNear } from './towns.js';
import { audio } from './audio.js';


// --- street furniture ------------------------------------------------------------------------------------------
// The first six are found in the city, all of them out of town.
const SIGNS = [['गरम चहा', 'CHAI', '#c2255c'], ['वडापाव', 'VADA PAV', '#d9480f'], ['ताजी फळे', 'FRESH FRUIT', '#2b8a3e'], ['फुले हार', 'FLOWERS', '#862e9c'], ['मिसळ', 'MISAL', '#c92a2a'], ['पुस्तके', 'BOOKS', '#1864ab'],
  ['चिक्की', 'CHIKKI', '#c92a2a'], ['भंडारा', 'HALDI', '#e67700'], ['पिठलं भाकरी', 'PITHLA', '#5f3dc4'], ['कांदा बटाटा', 'ONIONS', '#a61e4d'], ['ऊसाचा रस', 'SUGARCANE', '#2b8a3e'], ['सीताफळ', 'SITAPHAL', '#087f5b']];
const sign = (i) => canvasTex('stall' + i, 256, 72, (g, w, h) => {
  const [m, e, c] = SIGNS[i];
  g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd43b'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#fff4e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 34px "Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", FreeSans, sans-serif'; g.fillText(m, w * 0.26, h / 2 + 3, w * 0.41);
  g.font = 'italic 900 34px "Arial Narrow", Arial, sans-serif'; g.fillStyle = '#ffd43b'; g.fillText(e, w * 0.73, h / 2 + 2, w * 0.42);
});
/** A stall 2.4 m wide, open towards +z. */
function stall(i) {
  const b = new Builder(), [, , c] = SIGNS[i], alt = '#fff4e0';
  for (const x of [-1.15, 1.15]) for (const z of [-0.7, 0.75]) b.beam([x, 0, z], [x, z > 0 ? 2.15 : 2.4, z], 0.06, '#5a4030');
  for (let k = 0; k < 8; k++) { const x0 = -1.35 + k * 0.3375, x1 = x0 + 0.3375, col = k % 2 ? alt : c; b.quad([x0, 2.12, 1.1], [x1, 2.12, 1.1], [x1, 2.5, -0.8], [x0, 2.5, -0.8], col).quad([x0, 2.5, -0.8], [x1, 2.5, -0.8], [x1, 2.12, 1.1], [x0, 2.12, 1.1], col).quad([x0, 1.94, 1.11], [x1, 1.94, 1.11], [x1, 2.12, 1.1], [x0, 2.12, 1.1], col); }
  b.box(0, 0.12, 0.35, 2.2, 0.76, 0.7, '#8a5a34', { top: '#c08a56' }).box(0, 0.2, 0.71, 2.0, 0.5, 0.02, c);
  const R = rng(50 + i), t = 0.88;
  if (i === 0) { b.cyl(-0.6, t, 0.3, 0.2, 0.24, 0.3, 10, '#adb5bd'); for (let k = 0; k < 10; k++) b.cyl(0.0 + (k % 5) * 0.2, t, 0.2 + (k > 4 ? 0.22 : 0), 0.045, 0.055, 0.12, 6, '#c98a4b'); } else if (i === 1 || i === 4) { b.cyl(-0.55, t, 0.35, 0.3, 0.38, 0.16, 12, '#343a40', { capColor: i === 4 ? '#e8590c' : '#d9a441' }); for (let k = 0; k < 9; k++) b.blob(0.1 + (k % 3) * 0.3, t + 0.09, 0.15 + Math.floor(k / 3) * 0.2, 0.11, 0.09, 0.1, k % 2 ? '#e0a35c' : '#d08a2e', { jag: 0.1 }); } else if (i === 5) { for (let k = 0; k < 18; k++) b.box(-0.9 + (k % 6) * 0.35, t + Math.floor(k / 6) * 0.07, 0.35, 0.3, 0.06, 0.4, R.pick(['#e03131', '#1971c2', '#f08c00', '#f1efe8', '#2f9e44'])); } else if (i === 6) { for (let k = 0; k < 24; k++) b.box(-0.9 + (k % 8) * 0.26, t + (k >> 3) * 0.1, 0.2 + (k >> 3) * 0.12, 0.22, 0.1, 0.24, ['#d9a441', '#c77d2a', '#ffd43b'][k % 3]); } else if (i === 7) { for (let k = 0; k < 5; k++) b.cyl(-0.85 + k * 0.42, t, 0.35, 0.2, 0.02, 0.36, 10, k % 2 ? '#ffc400' : '#ffd43b'); } else if (i === 8) { b.cyl(-0.6, t, 0.35, 0.34, 0.34, 0.05, 12, '#343a40', { capColor: '#e9d8a6' }).cyl(0.1, t, 0.35, 0.2, 0.26, 0.24, 12, '#adb5bd', { capColor: '#e0a800' }); for (let k = 0; k < 5; k++) b.cyl(0.62, t + k * 0.035, 0.35, 0.2, 0.2, 0.03, 10, '#e9d8a6'); } else if (i === 10) { for (let k = 0; k < 14; k++) b.beam([-0.95 + k * 0.05, t - 0.6, 0.72], [-0.75 + k * 0.05, t + 1.0, 0.1], 0.05, k % 2 ? '#7aa04a' : '#a89a4a'); b.cyl(0.4, t, 0.35, 0.2, 0.2, 0.42, 10, '#c92a2a').cyl(0.85, t, 0.35, 0.05, 0.06, 0.15, 6, '#d8e8a0'); } else { const cs = { 2: ['#ff922b', '#e03131', '#ffd43b', '#74b816'], 9: ['#b5476d', '#c9a26a', '#a63d62', '#d0ad78'], 11: ['#8fbf5a', '#a6cf6e', '#7fae4c', '#9cc766'] }[i] || ['#ff922b', '#ffd43b', '#f783ac', '#fff4e0']; for (let k = 0; k < 28; k++) b.blob(-0.92 + (k % 7) * 0.3, t + 0.09, 0.12 + Math.floor(k / 7) * 0.17, 0.12, 0.11, 0.11, cs[Math.floor((k % 7) / 2)], { jag: 0.05, detail: 0 }); }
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

const CROWD = [['sari', 0], ['kurta', 0], ['shirt', 0], ['sari', 1], ['shirt', 1], ['student', 0], ['kurta', 1], ['sari', 2], ['kid', 0], ['shirt', 2], ['salwar', 0], ['kid', 1],
  ['sari', 3], ['shirt', 3], ['office', 0], ['aaji', 0], ['kurta', 2], ['salwar', 1], ['shirt', 4], ['farmer', 0], ['sari', 4], ['kid', 2], ['student', 1], ['kurta', 4]];
const KITES = ['#ff4b2b', '#ffc83d', '#4dabf7', '#69db7c', '#f783ac', '#9775fa'];
/*
 * Processions. Each member: [figure, variation, metres behind the front, sideways, how much they dance].
 * 'horse' and 'palkhi' are single pieces.
 */
const PARADES = {
  dhol: [['flag', 0, 0, 0.6, 0.3], ['dancer', 0, 1.8, 0, 1], ['dancer', 1, 2.2, 1.3, 1], ['dhol', 0, 4, 0, 0.6], ['dhol', 0, 4, 1.4, 0.6], ['dhol', 0, 5.7, 0, 0.6], ['dhol', 0, 5.7, 1.4, 0.6], ['tasha', 0, 7.3, 0.1, 0.5], ['tasha', 0, 7.3, 1.3, 0.5], ['dhol', 0, 8.9, 0, 0.6], ['dhol', 0, 8.9, 1.4, 0.6], ['dancer', 2, 10.6, 0.7, 1], ['flag', 0, 11.8, 0.6, 0.3]],
  baraat: [['band', 0, 0, 0, 0.3], ['band', 0, 0, 1.3, 0.3], ['band', 0, 1.6, 0, 0.3], ['band', 0, 1.6, 1.3, 0.3], ['dancer', 0, 3.4, 0.1, 1], ['dancer', 1, 3.9, 1.3, 1], ['dancer', 2, 5.1, 0.6, 1], ['kid', 0, 5.4, 1.5, 1], ['sari', 0, 6.5, 0, 0.7], ['sari', 1, 6.8, 1.3, 0.7], ['horse', 0, 9.4, 0.7, 0.15], ['kurta', 1, 11.6, 0.1, 0.4], ['sari', 2, 11.8, 1.2, 0.5]],
  palkhi: [['warkari', 1, 0, 0, 0.5], ['warkari', 1, 0, 1.4, 0.5], ['warkari', 0, 1.6, 0.1, 0.6], ['warkari', 0, 1.6, 1.3, 0.6], ['warkari', 0, 3.1, 0, 0.6], ['warkari', 0, 3.1, 1.4, 0.6], ['palkhi', 0, 5.8, 0.7, 0.12], ['sari', 1, 8.4, 0, 0.4], ['sari', 3, 8.4, 1.4, 0.4], ['warkari', 1, 9.9, 0.1, 0.5], ['warkari', 0, 9.9, 1.3, 0.6], ['warkari', 0, 11.4, 0.7, 0.6]],
};
const PAUSE = [200, 360]; // seconds without any procession between one and the next
const YELPS = ['Aho!', 'Arre!', 'Savkash!', 'Baju!', 'Aga bai!', 'Dada!'];

const shoutTex = (text, col) => canvasTex(`shout-${text}-${col}`, 256, 96, (g, w, h) => {
  g.font = 'italic 900 58px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.translate(w / 2, h / 2); g.rotate(-0.06);
  g.lineWidth = 14; g.strokeStyle = '#17191f'; g.strokeText(text, 0, 0, w - 30); g.fillStyle = col; g.fillText(text, 0, 0, w - 30);
}, { repeat: false });

export class CityLife {
  /** @param world a built World. @param count how many people to keep near the player */
  constructor(world, { count = 90 } = {}) {
    this.world = world; this.scene = world.scene;
    this.R = rng(2024);
    this.streets = W.roads.filter((r) => r.kind === 'street');
    this.busy = []; // spots already taken
    this.herds = [];
    this.sets = []; // things drawn only when close: { meshes, list: [[x, z, matrix]], range }
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
    this.towns = buildTowns(world);
    this._wada(); this._stalls(); this._parked(); this._bunting(); this._cows(); this._balloons();
    this._crowd(count); this._parades(); this._dogs(); this._pigeons(); this._kites();
    this.shouts = Array.from({ length: 7 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
      s.visible = false; s.renderOrder = 5; s.t = 0;
      this.scene.add(s);
      return s;
    });
    this.beat = 0; this.toot = 2;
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
  /** Copies of one or more geometries, drawn only within `range` of the player. places: [[x, y, z, h]] */
  _set(parts, places, range) {
    if (!places.length) return;
    const o = this.o, meshes = parts.map(([geo, mat, cast]) => {
      const m = new THREE.InstancedMesh(geo, mat, places.length);
      m.castShadow = !!cast; m.frustumCulled = false; m.count = 0;
      this.scene.add(m);
      return m;
    });
    this.sets.push({ meshes, range, list: places.map(([x, y, z, h]) => { o.position.set(x, y, z); o.rotation.set(0, h, 0); o.scale.setScalar(1); o.updateMatrix(); return [x, z, o.matrix.clone()]; }) });
  }
  /** The same for things worth drawing in full from close by. */
  _herd(make, mat, places, range, near = NEAR.cars) {
    if (!places.length) return;
    const o = this.o;
    this.herds.push({ range, troop: new Troop(this.scene, make, mat, places.length, near, { walks: near === NEAR.folk, now: near !== NEAR.folk }), list: places.map(([x, y, z, h]) => { o.position.set(x, y, z); o.rotation.set(0, h, 0); o.scale.setScalar(1); o.updateMatrix(); return [x, z, o.matrix.clone()]; }) });
  }
  /** Everything that stands still but is drawn as finely as its distance asks. */
  _still(car) {
    for (const { troop, list, range } of this.herds) { for (const [x, z, m] of list) { const d = Math.hypot(x - car.x, z - car.z); if (d < range) troop.add(m, d); } troop.flush(); }
    for (const { troop, at } of [this.sellers, { troop: this.herd, at: this.cows }]) { at.forEach((q, i) => { const d = Math.hypot(q.position.x - car.x, q.position.z - car.z); if (d < 190) troop.add(q.matrix, d, i, 0); }); troop.flush(); }
  }
  _show(car) {
    for (const { meshes, list, range } of this.sets) {
      let n = 0;
      for (const [x, z, m] of list) if ((x - car.x) ** 2 + (z - car.z) ** 2 < range * range) { for (const q of meshes) q.setMatrixAt(n, m); n++; }
      for (const q of meshes) { q.count = n; q.visible = n > 0; q.instanceMatrix.needsUpdate = true; }
    }
  }

  // --- things that stand still ------------------------------------------------------------------------------------
  _wada() {
    const [x, z] = WADA, n = W.index.near(x, z), m = new THREE.Mesh(wadaGate(), vertexMat()), p = n.road.path, i = p.wrapI(n.i);
    const h = Math.atan2(p.X[i] - x, p.Z[i] - z), d = Math.hypot(p.X[i] - x, p.Z[i] - z);
    m.position.set(x, W.base(x, z) + 0.1, z); m.rotation.y = h; m.castShadow = m.receiveShadow = true;
    this.scene.add(m);
    this.world._box(x, z, 13.8, 2.2, h);
    this.busy.push([x, z, 15]);
    const k = (2.5 + (d - p.hw)) / 2;
    this.square = { x: x + Math.sin(h) * k, z: z + Math.cos(h) * k };
  }

  _stalls() {
    const at = SIGNS.map(() => []), R = this.R;
    for (const r of this.streets) {
      const p = r.path;
      for (let i = 5; i < p.n - 5; i += 3) for (const s of [1, -1]) {
        if (R() > 0.34 || r.onBridge[i]) continue;
        const l = s * (p.hw + 3.1), x = p.X[i] + p.TZ[i] * l, z = p.Z[i] - p.TX[i] * l;
        if (!this._free(x, z, 1.45, 2.2)) continue;
        at[R.int(0, 5)].push([x, this.world.height(x, z), z, Math.atan2(p.X[i] - x, p.Z[i] - z)]);
        this.busy.push([x, z, 6]);
      }
    }
    for (const { town, stalls } of this.towns) stalls.forEach((q, i) => { if (!this._free(q[0], q[2], 1.3, 2)) return; at[i % 2 ? town.sells : [0, 1, 4, 10, 2][(i >> 1) % 5]].push(q); this.busy.push([q[0], q[2], 2]); });
    this.stallCount = 0;
    const keep = [[], [], [], []];
    at.forEach((l, k) => l.forEach(([x, y, z, h], n) => keep[(k + n) % 4].push([x + Math.cos(h) * 0.35 - Math.sin(h) * 0.32, y + 0.02, z - Math.sin(h) * 0.35 - Math.cos(h) * 0.32, h])));
    [['shirt', 1], ['sari', 4], ['kurta', 3], ['shirt', 3]].forEach(([look, i], k) => this._herd((q) => person(look, i, { q }), lookMat(look), keep[k], 200, NEAR.folk));
    at.forEach((list, k) => {
      this.stallCount += list.length;
      for (const [x, , z, h] of list) this.world._box(x, z, 1.25, 0.95, h);
      const mat = new THREE.MeshLambertMaterial({ map: sign(k), emissive: '#ffffff', emissiveMap: sign(k), emissiveIntensity: 0.15 });
      this._set([[stall(k), vertexMat(), true], [new THREE.PlaneGeometry(2.1, 0.58).translate(0, 2.72, 0.98), mat]], list, 200);
    });
  }

  /** Rickshaw stands and rows of parked scooters at the edge of the pavement. */
  _parked() {
    const R = this.R, rick = [], scoot = [[], [], [], []];
    const row = (kind, at, n, gap) => {
      // at(k) gives [x, z, heading] for the kth one. All or nothing.
      const spots = Array.from({ length: n }, (_, k) => at(k * gap));
      if (spots.some(([x, z]) => !this._free(x, z, kind === 'rick' ? 0.8 : 0.45, 0.7))) return false;
      for (const [x, z, h] of spots) {
        const q = [x, this.world.height(x, z), z, h];
        if (kind === 'rick') { rick.push(q); this.world._box(x, z, 0.65, 1.25, h); } else { scoot[R.int(0, 3)].push(q); this.world._circle(x, z, 0.4); }
      }
      for (const [x, z] of spots) this.busy.push([x, z, 1.2]);
      return true;
    };
    for (const r of this.streets) {
      const p = r.path;
      for (let i = 8; i < p.n - 8; i += 6) {
        if (R() > 0.34 || r.onBridge[i] || Math.abs(p.K[i]) > 0.02) continue;
        const s = R() < 0.5 ? 1 : -1, s0 = i * p.ds, kind = R() < 0.4 ? 'rick' : 'scoot';
        if (kind === 'rick') row(kind, (d) => { const q = p.point(s0 + d, s * (p.hw + 1.45), {}); return [q.x, q.z, q.h + (s > 0 ? 0 : Math.PI)]; }, R.int(2, 4), 3);
        else row(kind, (d) => { const q = p.point(s0 + d, s * (p.hw + 1.5), {}); return [q.x, q.z, q.h - (s * Math.PI) / 2 + R.range(-0.1, 0.1)]; }, R.int(3, 7), 0.95);
      }
    }
    for (const { town: t, at } of this.towns) {
      const hw = W.ROAD[t.road].path.hw;
      row('rick', (d) => { const q = at(13 + d, t.side * (hw + 1.7)); return [q[0], q[2], q[3] - Math.PI / 2]; }, 3, 3.1);
      row('scoot', (d) => { const q = at(-24 + d, t.side * (hw + 1.7)); return [q[0], q[2], q[3] + Math.PI]; }, 7, 1);
      row('scoot', (d) => { const q = at(-12 + d, -t.side * (hw + 1.7)); return [q[0], q[2], q[3] + Math.PI]; }, 5, 1);
    }
    this._herd((q) => rickshaw(true, q), clayMat(), rick, 170);
    scoot.forEach((l, i) => this._herd((q) => scooter(i, true, q), clayMat(), l, 130));
  }

  /** Paper flags and marigold strings from one side of the road to the other. */
  _bunting() {
    const cols = ['#ff7a1a', '#ffd43b', '#e03131', '#20c997', '#4dabf7', '#f783ac'], R = this.R;
    let b = new Builder();
    this.strings = 0;
    const hang = (p, i, hw, top) => {
      const q = (l) => [p.X[i] + p.TZ[i] * l, p.Z[i] - p.TX[i] * l], ends = [q(hw + 2.2), q(-hw - 2.2)];
      if (ends.some(([x, z]) => !this._free(x, z, 0.2, 1.4))) return;
      this.strings++;
      const Y = ends.map(([x, z]) => this.world.height(x, z)), n = 18, kind = R.int(0, 2);
      ends.forEach(([x, z], k) => { b.at(0, 0, 0).beam([x, Y[k] - 0.2, z], [x, Y[k] + top + 0.2, z], 0.12, k ? '#e8590c' : '#1971c2'); this.world._circle(x, z, 0.12); });
      const P = (t) => { const u = clamp(t, 0, 1); return [lerp(ends[0][0], ends[1][0], u), lerp(Y[0], Y[1], u) + top - 0.95 * 4 * u * (1 - u), lerp(ends[0][1], ends[1][1], u)]; };
      for (let k = 0; k < n; k++) {
        const a = P(k / n), c = P((k + 1) / n), m = P((k + 0.5) / n), col = kind === 0 ? cols[k % 2] : cols[(k + i) % 6];
        b.beam(a, c, 0.025, '#5a4030');
        if (kind === 0) for (const v of [a, m]) b.blob(v[0], v[1] - 0.1, v[2], 0.14, 0.14, 0.14, v === a ? '#ff922b' : '#ffd43b', { jag: 0.08, detail: 0 });
        else { const d = [m[0], m[1] - 0.55, m[2]]; b.tri(a, d, c, col).tri(c, d, a, col); }
      }
    };
    const done = () => { if (!b.empty) this.scene.add(new THREE.Mesh(b.geometry(), vertexMat())); b = new Builder(); };
    for (const r of this.streets) for (let i = 9; i < r.path.n - 9; i += R.int(9, 16)) if (!r.onBridge[i]) hang(r.path, i, r.path.hw, 6.6);
    done();
    for (const { town: t } of this.towns) { const p = W.ROAD[t.road].path; for (const a of t.sight === 'fair' ? [-24, -14, 14, 24] : [-46, -34, -22, 20, 32, 44]) hang(p, Math.round((t.s + a) / p.ds), p.hw, 7); done(); }
  }

  _cows() {
    const R = this.R;
    this.cows = [];
    const put = (x, z) => {
      if (!this._free(x, z, 1.4, 1.8)) return;
      const m = new THREE.Object3D();
      m.position.set(x, this.world.height(x, z), z); m.rotation.y = R.range(0, 6.28); m.updateMatrix();
      this.busy.push([x, z, 2.5]); this.world._circle(x, z, 0.8); this.cows.push(m);
    };
    for (let t = 0; t < 400 && this.cows.length < 9; t++) { const r = R.pick(this.streets), p = r.path, i = R.int(6, p.n - 7), l = (R() < 0.5 ? 1 : -1) * (p.hw + 2.4); put(p.X[i] + p.TZ[i] * l, p.Z[i] - p.TX[i] * l); }
    for (const { town: t, at } of this.towns) for (const a of [-37, 29]) { const q = at(a, t.side * (W.ROAD[t.road].path.hw + 8.5)); put(q[0], q[2]); }
    this.herd = new Troop(this.scene, cow, folkMat(), this.cows.length, NEAR.folk);
  }

  /** Balloon sellers: a man and a cloud of balloons. */
  _balloons() {
    const b = new Builder(), at = [], R = this.R;
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.22 + (i / 17) * 0.55, y = 2.9 + (i % 5) * 0.26 + r * 0.25; b.beam([0.24, 1.1, 0.1], [Math.cos(a) * r, y - 0.2, Math.sin(a) * r], 0.012, '#f1efe8').blob(Math.cos(a) * r, y, Math.sin(a) * r, 0.19, 0.24, 0.19, KITES[i % 6], { jag: 0, detail: 1, shade: 0.35 }); }
    for (const p of W.parks) at.push([p.x + p.r + 3.5, p.z]);
    for (const id of ['fc', 'camp', 'station', 'koregaon', 'vimannagar']) { const s = STOP[id], c = Math.sin(s.h), k = Math.cos(s.h); at.push([s.wx + c * 9 + (s.wx - s.x) * 0.15, s.wz + k * 9 + (s.wz - s.z) * 0.15]); }
    for (const { town: t, at: q } of this.towns) { const v = q(8.5, t.side * (W.ROAD[t.road].path.hw + 2.6)); at.push([v[0], v[2]]); }
    const places = at.filter(([x, z]) => this._free(x, z, 0.5, 0.9)).map(([x, z]) => { this.busy.push([x, z, 1]); return [x, this.world.height(x, z), z, R.range(0, 6)]; });
    this._set([[b.geometry(), vertexMat(), true]], places, 190);
    this.sellers = { troop: new Troop(this.scene, (q) => person('shirt', 5, { q }), folkMat(), Math.max(1, places.length), NEAR.folk), at: places.map(([x, y, z, h]) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = h; o.updateMatrix(); return o; }) };
  }

  // --- the crowd -------------------------------------------------------------------------------------------------
  _crowd(count) {
    const per = Math.max(1, Math.round(count / CROWD.length));
    this.people = [];
    this.meshes = CROWD.map(([look, i]) => {
      const m = this._moving(look, i, per);
      for (let k = 0; k < per; k++) this.people.push({ m, k, on: false, away: 0, jump: 0, t: 0, dance: 0 });
      return m;
    });
  }
  _flock(geo, n) {
    const m = new THREE.InstancedMesh(geo, vertexMat(), n);
    m.castShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(m);
    return m;
  }
  _moving(look, i, n) {
    const make = look === 'horse' ? weddingHorse : look === 'palkhi' ? palkhi : (q) => person(look, i, { q });
    return new Troop(this.scene, make, look === 'horse' || look === 'palkhi' ? showMat() : lookMat(look), n, NEAR.folk, { now: look === 'horse' || look === 'palkhi' });
  }

  /** Stretches of pavement near the player: [road, sample], city streets and towns. */
  _near(car) {
    const l = (this.close = []), t = townNear(car.x, car.z, 230);
    if (t) { const p = W.ROAD[t.road].path, n = Math.floor(SPAN / p.ds), c = Math.round(t.s / p.ds); for (let i = c - n; i <= c + n; i++) l.push([W.ROAD[t.road], i, t]); }
    for (const r of this.streets) for (let i = 2; i < r.path.n - 2; i += 2) if (!r.onBridge[i] && Math.abs(r.path.X[i] - car.x) < 135 && Math.abs(r.path.Z[i] - car.z) < 135) l.push([r, i, null]);
  }
  _spawn(q, cx, cz, first) {
    const R = this.R, l = this.close;
    for (let t = 0; t < 4 && l.length; t++) {
      const [r, i, town] = R.pick(l), p = r.path, d = Math.hypot(p.X[i] - cx, p.Z[i] - cz);
      if (d > (town ? 215 : 130) || d < (first ? 8 : 58)) continue;
      const far = town ? SPAN - 3 : 1e9;
      Object.assign(q, { on: true, r, s: i * p.ds, s0: Math.max(6, town ? town.s - far : 6), s1: Math.min(p.length - 6, town ? town.s + far : 1e9), side: R() < 0.5 ? 1 : -1, dir: R() < 0.5 ? 1 : -1, lat: p.hw + (town ? R.range(1.2, 3.6) : R.range(1.3, 2.9)), v: R() < 0.25 ? 0 : R.range(0.8, 1.6), t: R.range(0, 9), jump: 0, away: 0, wait: 0 });
      return;
    }
  }

  /**
   * Puts one person where they belong. People step back from anything that comes near: nobody can be run over.
   * @returns how far they are from the car
   */
  _pose(q, dt, car, face) {
    const o = this.o, g = q.r.path.point(q.s, q.side * (q.lat + q.away), (this.g ||= {})), x = g.x, z = g.z;
    const dx = x - car.x, dz = z - car.z, d = Math.hypot(dx, dz);
    // A car on the pavement: jump well clear.
    const danger = d < 3.4 + car.speed * 0.22 && car.speed > 1.5;
    if (danger && q.away < 0.3 && !q.jump) { q.jump = 0.35; if (this.R() < 0.3) this.shout(this.R.pick(YELPS), x, g.y + 2.4, z, '#fff4e0'); }
    q.away = damp(q.away, danger ? 3.6 : 0, danger ? 14 : 1.2, dt);
    q.jump = Math.max(0, q.jump - dt);
    // Whatever happens, never closer than the edge of the car.
    let px = x, pz = z;
    const C = Math.cos(car.h), S = Math.sin(car.h), l = dx * C - dz * S, f = dx * S + dz * C, w = car.halfW + 0.55;
    if (Math.abs(l) < w && Math.abs(f) < car.halfL + 0.5) { const k = (l < 0 ? -1 : 1) * w - l; px += C * k; pz -= S * k; }
    // The ground is slow to look up and hardly changes in a few steps.
    if (q.away > 0.1 || !((q.wait = (q.wait || 0) - 1) > 0)) { q.y = this.world.height(px, pz); q.wait = 8 + (q.k % 5); }
    const y = q.y, walking = q.v > 0 && q.away < 0.4, b = q.dance;
    const hop = b ? Math.abs(Math.sin(this.beat * Math.PI + q.t)) * 0.24 * b : walking ? Math.abs(Math.cos(q.t * 5.5)) * 0.022 : 0;
    o.position.set(px, y + Math.sin((q.jump / 0.35) * Math.PI) * 0.5 + hop, pz);
    o.rotation.set(0, (walking || face ? g.h + (q.dir < 0 ? Math.PI : 0) : Math.atan2(-g.tz * q.side, g.tx * q.side)) + (b > 0.6 ? Math.sin(this.beat * 1.57 + q.t * 3) * 0.7 * b : 0), b ? Math.sin(this.beat * Math.PI + q.t) * 0.12 * b : walking ? Math.sin(q.t * 5.5) * 0.02 : Math.sin(q.t * 1.3) * 0.012);
    o.scale.setScalar(1); o.updateMatrix();
    // Dancers, drummers and flags keep time with the music; everyone else walks at their own pace.
    const beat = this.beat * Math.PI + (b ? q.t : 0);
    q.m.add(o.matrix, d, b || q.keeps ? beat : q.t * 5.5, b ? b : walking || q.away > 0.1 ? 1 : q.keeps ? 1 : 0);
    return d;
  }

  _people(dt, car) {
    let turn = 0;
    for (const q of this.people) {
      if (!q.on) { this._spawn(q, car.x, car.z, !this.warm); if (!q.on) continue; }
      const p = q.r.path;
      q.t += dt;
      q.s += q.dir * q.v * dt * (q.away > 0.2 ? 0 : 1) + (q.cross ? q.dir * dt * 3.5 : 0);
      if (q.s < q.s0 || q.s > q.s1) { if (p.closed) q.s = (q.s + p.length) % p.length; else { q.dir *= -1; q.s = clamp(q.s, q.s0, q.s1); } }
      const d = this._pose(q, dt, car);
      if (d > (q.r.kind === 'street' ? 150 : 235)) { q.on = false; continue; }
      // Hurry over side streets. Looking that up is slow, so everyone gets a turn every eighth frame.
      if (++turn % 8 === this.frame % 8) { const g = this.g; q.cross = q.r.kind === 'street' && d > 12 && W.index.near(g.x, g.z).edge < 0.7; }
    }
    this.warm = true;
    for (const m of this.meshes) m.flush();
  }

  // --- processions --------------------------------------------------------------------------------------------------
  _parades() {
    this.parades = Object.entries(PARADES).map(([kind, list]) => {
      const by = new Map(), p = { kind, on: false, members: [], meshes: [] };
      for (const [look, i, back, over, dance] of list) { const k = look + i; if (!by.has(k)) by.set(k, []); by.get(k).push({ back, over, dance, look, i }); }
      for (const l of by.values()) {
        const { look, i } = l[0], m = this._moving(look, i, l.length);
        p.meshes.push(m);
        l.forEach((q, k) => p.members.push({ ...q, m, k, keeps: true, v: 1, away: 0, jump: 0, t: k * 1.7 + q.back }));
      }
      return p;
    });
    // A treat now and then, not on every corner: one at a time, and a while apart.
    this.calm = this.R.range(90, 200); this.turn = this.R() < 0.5 ? 0 : 1; this.shrine = 0;
  }
  /** Is it time for a procession again? The dhol pathak and the wedding take turns; the pilgrims only walk near their shrines. */
  _festive(dt, car, guide) {
    this.calm -= dt; this.shrine -= dt;
    if (this.parades.some((p) => p.on) || (this.tried = (this.tried || 0) - dt) > 0) return;
    this.tried = 1.5;
    const [dhol, baraat, palkhi] = ['dhol', 'baraat', 'palkhi'].map((k) => this.parades.find((p) => p.kind === k));
    if (this.shrine < 0) { this._march(palkhi, car, guide); if (palkhi.on) { this.shrine = 420; return; } }
    if (this.calm > 0) return;
    const p = this.turn ? baraat : dhol;
    this._march(p, car, guide);
    if (p.on) this.turn = 1 - this.turn;
  }
  /** Finds a street for a procession, best of all one the player is about to drive down. */
  _march(p, car, guide) {
    if (p.kind === 'palkhi') {
      // The pilgrims are at Alandi, or on the way to Saswad.
      const t = townNear(car.x, car.z, 330);
      if (!t || !['alandi', 'saswad', 'jejuri'].includes(t.id)) return;
      Object.assign(p, { on: true, r: W.ROAD[t.road], s: t.s - 34, dir: 1, side: -t.side, s1: t.s + SPAN - 6 });
    } else {
      const R = this.R, pts = guide?.route.pts, spots = [];
      if (pts) for (let i = guide.i; i < pts.length; i += 3) { const d = guide.route.cum[i] - guide.at; if (d > 260) break; if (d > 95) { const n = W.index.near(pts[i][0], pts[i][2]); if (n.road?.kind === 'street') spots.push([n.road, n.i]); } }
      if (!spots.length) for (const [r, i, t] of this.close) if (!t && Math.hypot(r.path.X[i] - car.x, r.path.Z[i] - car.z) > 90) spots.push([r, i]);
      if (!spots.length) return;
      const [r, i] = R.pick(spots), q = r.path;
      if (i * q.ds < 20 || i * q.ds > q.length - 45) return;
      for (let k = i - 4; k < i + 9; k++) if (r.onBridge[q.wrapI(k)]) return;
      Object.assign(p, { on: true, r, s: i * q.ds, dir: 1, side: R() < 0.5 ? 1 : -1, s1: q.length - 8 });
    }
    for (const q of p.members) q.away = q.jump = q.wait = 0;
  }
  _paradeStep(dt, car, guide) {
    let loud = null, best = 1e9;
    this._festive(dt, car, guide);
    for (const p of this.parades) {
      if (!p.on) { for (const m of p.meshes) m.flush(); continue; }
      p.s = Math.min(p.s1, p.s + dt * 0.75);
      const c = p.r.path.at(p.s, {}), d = Math.hypot(c.x - car.x, c.z - car.z);
      p.x = c.x; p.z = c.z;
      if (d > (p.kind === 'palkhi' ? 360 : 280) || (p.s >= p.s1 && d > 90)) { p.on = false; this.calm = Math.max(this.calm, this.R.range(...PAUSE)); continue; }
      const hw = p.r.path.hw + (p.r.kind === 'street' ? 0.7 : 1.2);
      for (const q of p.members) { q.t += dt * 0.2; q.r = p.r; q.side = p.side; q.dir = p.dir; q.s = Math.max(1, p.s - q.back); q.lat = hw + q.over; q.v = p.s < p.s1 ? 1 : 0; this._pose(q, dt, car, true); }
      for (const m of p.meshes) m.flush();
      if (d < best) { best = d; loud = p; }
    }
    // The band plays in sixteenths.
    const was = Math.floor(this.beat * 4);
    this.beat += dt * 1.95;
    if (loud && best < 120) for (let i = was + 1; i <= Math.floor(this.beat * 4); i++) audio.band(loud.kind, i, clamp(1.15 - best / 105, 0, 1), this._side(loud, car));
  }
  _side(p, car) { const dx = p.x - car.x, dz = p.z - car.z; return clamp(-(dx * Math.cos(car.h) - dz * Math.sin(car.h)) / 40, -0.8, 0.8); }

  // --- animals and the sky ---------------------------------------------------------------------------------------------
  _dogs() { this.dogs = [0, 1, 2].map((i) => ({ m: new Troop(this.scene, (q) => dog(i, q), folkMat(), 1, NEAR.folk, { now: true }), on: false, run: 0, bark: 0, t: i })); }
  _dogStep(dt, car) {
    const o = this.o;
    for (const q of this.dogs) {
      if (!q.on) { this._spawn(q, car.x, car.z, false); if (!q.on) { q.m.flush(); continue; } q.lat = q.r.path.hw + 0.9; q.run = 0; q.tired = 0; }
      const g = q.r.path.point(q.s, q.side * q.lat, {}), dx = g.x - car.x, dz = g.z - car.z, d = Math.hypot(dx, dz);
      if (d > 160) { q.on = false; q.m.flush(); continue; }
      q.t += dt; q.tired -= dt;
      // Something fast went by: after it!
      if (d < 13 && car.speed > 5 && q.tired < 0 && q.run <= 0) { q.run = 4.2; q.tired = 14; q.dir = car.vx * g.tx + car.vz * g.tz > 0 ? 1 : -1; }
      q.v = damp(q.v || 0, q.run > 0 ? Math.min(9, car.speed * 0.95 + 1) : 0, 4, dt);
      if (q.run > 0) {
        q.run -= dt;
        if ((q.bark -= dt) < 0) { q.bark = 0.45 + this.R() * 0.5; audio.bark(clamp(1.1 - d / 45, 0, 1)); if (this.R() < 0.45) this.shout('Bhau!', g.x, g.y + 1.5, g.z, '#ffc83d'); }
      }
      q.s = clamp(q.s + q.dir * q.v * dt, 4, q.r.path.length - 4);
      const y = this.world.height(g.x, g.z), go = q.v > 0.4;
      o.position.set(g.x, y + (go ? Math.abs(Math.sin(q.t * 13)) * 0.16 : 0), g.z);
      o.rotation.set(go ? Math.sin(q.t * 13) * 0.1 : 0, go ? g.h + (q.dir < 0 ? Math.PI : 0) : g.h + q.side * 1.2, 0);
      o.scale.setScalar(1); o.updateMatrix(); q.m.add(o.matrix, d, q.t * 26, go ? 1 : 0); q.m.flush();
    }
  }

  /** A flock in the square in front of Shaniwar Wada, and one at the station. */
  _pigeons() {
    const b = new Builder();
    b.blob(0, 0.1, 0, 0.055, 0.06, 0.12, '#8f9aa6', { jag: 0, detail: 0 }).blob(0, 0.18, 0.1, 0.035, 0.04, 0.04, '#5c6b7a', { jag: 0, detail: 0 });
    for (const s of [-1, 1]) b.tri([0, 0.13, 0.07], [0, 0.13, -0.09], [s * 0.26, 0.17, -0.05], '#aab4be').tri([s * 0.26, 0.17, -0.05], [0, 0.13, -0.09], [0, 0.13, 0.07], '#aab4be');
    const s = STOP.station, c = Math.sin(s.h), k = Math.cos(s.h);
    this.flocks = [this.square, { x: s.wx - c * 13 + (s.wx - s.x) * 0.4, z: s.wz - k * 13 + (s.wz - s.z) * 0.4 }].map((p) => ({ ...p, up: 0, m: this._flock(b.geometry(), 30), birds: Array.from({ length: 30 }, () => ({ a: this.R.range(0, 6.28), r: this.R.range(0.4, 4.2), h: this.R.range(4, 11), w: this.R.range(0.8, 1.3), t: this.R.range(0, 6) })) }));
    for (const f of this.flocks) f.m.castShadow = false;
  }
  _flockStep(dt, car) {
    const o = this.o;
    for (const f of this.flocks) {
      const d = Math.hypot(f.x - car.x, f.z - car.z);
      f.m.visible = d < 170;
      if (d > 170) continue;
      if (f.up <= 0 && d < 17 && car.speed > 3) { f.up = 9; audio.flutter(); }
      f.up = Math.max(0, f.up - dt);
      // Up in a rush, twice round, and down again.
      const k = f.up > 0 ? Math.sin(clamp((9 - f.up) / 9, 0, 1) * Math.PI) ** 0.6 : 0;
      f.birds.forEach((q, i) => {
        q.t += dt;
        const a = q.a + (f.up > 0 ? (9 - f.up) * 1.5 * q.w : 0), r = q.r + k * (7 + q.h * 0.6), x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, y = (q.y ??= this.world.height(f.x + Math.cos(q.a) * q.r, f.z + Math.sin(q.a) * q.r)) + k * q.h;
        o.position.set(x, y + (k ? 0 : Math.max(0, Math.sin(q.t * 7)) * 0.02), z);
        o.rotation.set(k ? 0 : Math.max(0, Math.sin(q.t * 2.1 + i)) * 0.5, k ? -a : q.a * 3, k ? Math.sin(q.t * 26) * 0.7 : 0);
        o.scale.set(k ? 1.3 : 0.75, 1.3, 1.3); o.updateMatrix(); f.m.setMatrixAt(i, o.matrix);
      });
      f.m.instanceMatrix.needsUpdate = true;
    }
  }

  _kites() {
    const B = W.buildings, R = this.R, g = new THREE.BufferGeometry();
    // A diamond with a tail, seen from both sides. White, so that each copy can have its own colour.
    const v = [0, 1, 0, -0.8, 0, 0, 0, -1, 0, 0, 1, 0, 0, -1, 0, 0.8, 0, 0, -0.2, -1.5, 0, 0.2, -1.5, 0, 0, -1, 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.kiteMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 16);
    this.kiteMesh.frustumCulled = false;
    this.kites = Array.from({ length: 16 }, (_, i) => { const k = R.int(0, B.length / 7 - 1) * 7; this.kiteMesh.setColorAt(i, new THREE.Color(KITES[i % 6])); return { x: B[k], z: B[k + 1], y: W.base(B[k], B[k + 1]) + B[k + 5] + R.range(16, 34), t: R.range(0, 9) }; });
    this.scene.add(this.kiteMesh);
  }
  _kiteStep(dt) {
    const o = this.o;
    this.kites.forEach((q, i) => {
      q.t += dt;
      o.position.set(q.x + Math.sin(q.t * 0.5) * 9, q.y + Math.sin(q.t * 0.9) * 4, q.z + Math.cos(q.t * 0.37) * 9);
      o.rotation.set(0.35, q.t * 0.12, Math.sin(q.t * 1.3) * 0.5); o.scale.setScalar(1.5); o.updateMatrix(); this.kiteMesh.setMatrixAt(i, o.matrix);
    });
    this.kiteMesh.instanceMatrix.needsUpdate = true;
  }

  // --- noise ------------------------------------------------------------------------------------------------------------
  /** A word in the air over somebody. */
  shout(text, x, y, z, col = '#ffc83d') {
    const s = this.shouts.find((q) => q.t <= 0);
    if (!s) return;
    s.material.map = shoutTex(text, col); s.material.needsUpdate = true;
    s.position.set(x, y, z); s.t = 1.3; s.visible = true;
  }
  /** The player's horn: pigeons go up, and somebody answers. */
  hoot(car) { for (const f of this.flocks) if (f.up <= 0 && Math.hypot(f.x - car.x, f.z - car.z) < 32) { f.up = 9; audio.flutter(); } this.toot = Math.min(this.toot, 0.5); }

  _noise(dt, car, traffic) {
    for (const s of this.shouts) if (s.t > 0) { s.t -= dt; s.position.y += dt * 0.9; const k = Math.min(1, (1.3 - s.t) * 7) * 2.6; s.scale.set(k, k * 0.375, 1); s.material.opacity = clamp(s.t * 3, 0, 1); if (s.t <= 0) s.visible = false; }
    const city = clamp(1 - W.cityDist(car.x, car.z) / 90, 0, 1), town = townNear(car.x, car.z, 110) ? 0.8 : 0;
    if (this.frame % 10 === 0) audio.street(Math.max(city, town), 1 - city);
    if ((this.toot -= dt) > 0) return;
    this.toot = this.R.range(1.4, 4.5) * (city > 0.5 ? 1 : 2.4);
    // Somebody nearby uses the horn. Somebody always does.
    const l = (traffic?.cars || []).filter((c) => c.on && Math.abs(c.x - car.x) < 70 && Math.abs(c.z - car.z) < 70);
    if (!l.length) return;
    const c = this.R.pick(l), d = Math.hypot(c.x - car.x, c.z - car.z), big = c.halfL > 3;
    audio.toot(big ? 'big' : c.halfW < 0.5 ? 'scooter' : 'small', clamp(1.05 - d / 75, 0.1, 1), this._side(c, car));
    if (d < 45) this.shout(big ? 'Paaam!' : this.R() < 0.5 ? 'Pom pom!' : 'Peep!', c.x, c.y + (big ? 4 : 2.5), c.z);
  }

  /** @param car the player. @param guide the GPS route, so that processions turn up where they will be seen */
  update(dt, car, { guide = null, traffic = null } = {}) {
    this.frame = (this.frame || 0) + 1;
    if (this.frame % 20 === 1) { this._show(car); this._near(car); }
    this._still(car);
    this._people(dt, car);
    this._paradeStep(dt, car, guide);
    this._dogStep(dt, car); this._flockStep(dt, car); this._kiteStep(dt);
    this._noise(dt, car, traffic);
  }
}
