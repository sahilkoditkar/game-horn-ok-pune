// Horn OK Pune: driving a taxi or a truck for hire, on the streets of Pune and out into the country.
import * as THREE from 'three';
import { World, MARK, pinTexture } from './world.js';
import * as W from './worlddef.js';
import { RoadGraph, RouteGuide } from './nav.js';
import { Traffic } from './traffic.js';
import { Others } from './others.js';
import { PlayerView } from './player.js';
import { Particles, Skids, Debris } from './fx.js';
import { speedOf, speedUnit, farOf, Hud } from './hud.js';
import { Car, STEP } from './car.js';
import { CAR, carSpec, REGIONS } from './data.js';
import { Stands, SWAP } from './roam.js';
import { CityLife } from './citylife.js';
import { personMesh, cargoMesh } from './figures.js';
import { setDetail } from './clay.js';
import { lookFrom } from './troop.js';
import { buildNext, letGo } from './shapes.js';
import { townNear } from './towns.js';
import { PUNE_TRAFFIC, BED } from './vehicles.js';
import { STOPS, STOP, TOWNS, BOARD, MINE, newShift, others, Trip, fareFor, twistOf, jobTitle, jobColor, jobWants, needs } from './jobs.js';
import { beamTexture } from './textures.js';
import { audio } from './audio.js';
import { save, store } from './save.js';
import { clamp, clamp01, smoothstep, wrapAngle } from './util.js';

const KEY = 'hornokpune.v1';
export const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const VEHICLE = { people: 'taxi', cargo: 'truck' };
const TALL = { cake: 3, speakers: 1.8, balloons: 2.4, house: 1.5 }; // how much more they lean
const BUSY = new Set(['farmer', 'dhol', 'tasha', 'band', 'warkari', 'dancer', 'office']); // their hands are full
/** How to drive for somebody, in two words, and what to do when it is going wrong. */
const PACE = { fast: 'Go fast', steady: 'No rush', slow: 'Go slow' };
const FIX = { time: 'Faster!', hard: 'Too rough!', fast: 'Slow down!', bumps: 'Mind the bumps!', hit: 'No knocks!', horn: 'No horn!' };
const round5 = (kmh, up) => Math[up ? 'ceil' : 'floor'](speedOf(kmh / 3.6) / 5) * 5;
function needsCard(n, alert = null) {
  const speed = n.max ? `up to ${round5(n.max)} ${speedUnit()}` : n.min ? `${round5(n.min, true)} ${speedUnit()} or more` : n.pace === 'steady' ? 'smooth beats quick' : '';
  return `<div class="need ${alert ? 'bad' : n.pace}"><b>${alert ? FIX[alert] : PACE[n.pace]}</b><em>${speed}</em></div>${n.rules.length ? `<ul class="rules">${n.rules.map(([id, t]) => `<li class="${alert && id === alert ? 'bad' : ''}">${t}</li>`).join('')}</ul>` : ''}`;
}
const ROCKETS = ['#ff4b2b', '#ffc83d', '#4dabf7', '#69db7c', '#f783ac', '#fff4e0'];

/** Money and best shifts. */
export const book = (() => {
  const fresh = { car: 'zippy', paint: {}, cash: 0, shifts: 0, recent: { people: [], cargo: [] }, best: { people: 0, cargo: 0 }, stars: { people: 0, cargo: 0 } };
  let d = null;
  try { d = JSON.parse(store.get(KEY)); } catch { /* damaged: start again */ }
  if (!CAR[d?.car]?.own) d = { ...d, car: fresh.car };
  return { ...fresh, ...d, recent: { ...structuredClone(fresh.recent), ...d?.recent }, best: { ...fresh.best, ...d?.best }, stars: { ...fresh.stars, ...d?.stars }, save() { store.set(KEY, JSON.stringify({ car: this.car, paint: this.paint, cash: this.cash, shifts: this.shifts, recent: this.recent, best: this.best, stars: this.stars })); }, reset() { const { car, paint } = this; Object.assign(this, structuredClone(fresh), { car, paint }); this.save(); } };
})();

/** A ring on the road with a column of light and a pin over it. */
class Ring {
  constructor(scene, place, type, color, height) {
    this.p = place;
    const g = (this.g = new THREE.Group()), r = place.r;
    this.mat = new THREE.MeshBasicMaterial({ color, map: beamTexture(), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 4, 36, 1, true).translate(0, 2, 0), this.mat), uv = cyl.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.6, r, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -30 }));
    ring.position.y = 0.16;
    this.pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTexture(type, color), transparent: true, depthWrite: false, depthTest: false }));
    this.pin.renderOrder = 6;
    g.add(cyl, ring, this.pin);
    g.position.set(place.x, height, place.z);
    scene.add(g);
  }
  update(t, cam) {
    const d = Math.hypot(this.p.x - cam.x, this.p.z - cam.z);
    this.pin.position.y = 7.4 + d * 0.012 + Math.sin(t * 2.4) * 0.3;
    this.pin.scale.set(3.8, 4.75, 1).multiplyScalar(clamp(d / 75, 0.8, 5));
    this.mat.opacity = 0.36 + 0.16 * Math.sin(t * 3);
  }
  remove() { this.g.removeFromParent(); this.g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
}

/** Arrows painted along the GPS route ahead of the car. */
class RouteLine {
  constructor(scene, max = 46) {
    this.max = max;
    const g = (this.g = new THREE.BufferGeometry());
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 18), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(max * 24), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -30 }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.c = new THREE.Color('#ff4b2b');
  }
  update(guide) {
    this.mesh.visible = !!guide && save.settings.routeLine;
    if (!this.mesh.visible) return;
    const { pts, cum, length } = guide.route, P = this.pos.array, C = this.col.array, gap = 6, w = 1.25;
    // Arrows sit at fixed distances along the route, so they do not swim as you drive.
    let n = 0, i = guide.i;
    for (let s = Math.ceil((guide.at + 7) / gap) * gap; n < this.max && s < length - 1; s += gap) {
      while (i < cum.length - 2 && cum[i + 1] < s) i++;
      const t = clamp((s - cum[i]) / Math.max(0.01, cum[i + 1] - cum[i]), 0, 1), a = pts[i], b = pts[i + 1] || a;
      const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
      let fx = b[0] - a[0], fz = b[2] - a[2];
      const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L;
      const y = (q, r) => W.base(q, r) + 0.12, v = (f, l) => { const X = x + fx * f + fz * l, Z = z + fz * f - fx * l; return [X, y(X, Z), Z]; };
      const tip = v(1.5, 0), notch = v(0.35, 0), l0 = v(-0.4, w), l1 = v(-1.55, w), r0 = v(-0.4, -w), r1 = v(-1.55, -w);
      P.set([...tip, ...l0, ...l1, ...tip, ...l1, ...notch], n * 18);
      const al = 0.85 * clamp((s - guide.at - 5) / 12, 0, 1) * clamp((this.max - n) / 14, 0, 1);
      for (let k = 0; k < 6; k++) C.set([this.c.r, this.c.g, this.c.b, al], n * 24 + k * 4);
      n++;
      if (n >= this.max) break;
      P.set([...tip, ...r1, ...r0, ...tip, ...notch, ...r1], n * 18);
      for (let k = 0; k < 6; k++) C.set([this.c.r, this.c.g, this.c.b, al], n * 24 + k * 4);
      n++;
    }
    this.g.setDrawRange(0, n * 6);
    this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}

export class HireMode {
  constructor(app) {
    this.app = app;
    this.job = 'people';
    // With automatic acceleration, a touch on the controls sets off again after stopping in a ring.
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('button')) this.parked = false; });
    this.offers = []; this.leaving = []; this.rockets = [];
  }

  *load() {
    const { app } = this, q = app.engine.q, lv = app.engine.level;
    setDetail(lv);
    this.world = new World(app.engine);
    for (const s of this.world.build()) yield s;
    this.scene = this.world.scene;
    yield ['Waking up the city', 0.97];
    this.stands = new Stands(this.world);
    this.city = new CityLife(this.world, { count: lv === 'low' ? 48 : lv === 'medium' ? 96 : 156 });
    this.fx = { particles: new Particles(this.scene, Math.max(q.particles, 260)), skids: new Skids(this.scene, app.touchy ? 700 : 1400) };
    this.debris = new Debris(this.scene);
    this.graph = new RoadGraph(W.roads);
    this.graph.uturn = 260;
    this.world._junctions(this.graph);
    this.traffic = new Traffic(this.scene, this.graph, lv === 'low' ? 20 : lv === 'medium' ? 36 : 54, PUNE_TRAFFIC);
    // Whoever drives the jobs that are not the player's.
    this.others = new Others(this.scene, this.graph, this.traffic, {
      height: (x, z) => this.world.height(x, z), stand: (...a) => this._stand(...a), party: (stop, j, wave, along) => this._party(stop, j, wave, along),
    }, lv === 'low' ? [7, 3] : lv === 'medium' ? [9, 4] : [10, 6]);
    this.line = new RouteLine(this.scene);
    this.car = new Car(carSpec(this.ride));
    this.view = new PlayerView(app, this.scene, this.car, { color: this.color });
    this.acc = 0; this.t = 0;
    this.region = '';
    this._newShift();
    this.traffic.update(0, this.car, true); this.traffic.moving = true;
    this.city.update(0, this.car);
    // What stands close by is ready before the curtain goes up.
    const eye = new THREE.Object3D(); eye.zoom = 1; eye.position.set(this.car.x, this.car.y, this.car.z); eye.updateMatrixWorld();
    this.scene.updateMatrixWorld();
    this.scene.traverse((o) => { if (o.isLOD) o.update(eye); });
    buildNext(true);
  }

  // --- a shift -------------------------------------------------------------------------------------------
  /** What the player drives, and its colour: their own car when roaming. */
  get ride() { return VEHICLE[this.job] || book.car; }
  get color() { const id = this.ride; return (CAR[id].own && book.paint[id]) || CAR[id].color; }

  /** Picks what to do next time the mode starts: people, cargo or roam. at: where, if not at a corner of its own choosing */
  choose(kind, at = null) { this.job = kind; if (this.world) this._newShift(at); }

  /** Into the vehicle the player has stopped beside. */
  swap(v) {
    audio.ui('buy');
    if (v.own) this.toOwn(); else {
      this.stands.leave(this.ride, this.color, v);
      this.stands.take(v);
      this.choose(v.kind, v);
    }
    this.view.sound(true); this._hello(); this.app.fade();
  }
  /** Out of the taxi or the truck, and back to roaming. */
  toOwn() { const o = this.stands.own; this.stands.fetch(); this.stands.take(null); this.choose('roam', o); }

  _newShift(at = null) {
    const id = this.ride, roam = this.job === 'roam';
    this._clear(); this.others.clear(); letGo(this.scene);
    if (!at) { this.stands?.fetch(); this.stands?.take(null); }
    if (this.car.spec.car.id !== id) { this.car.setSpec(carSpec(id)); this.view.sound(false); this.view.dress(this.color); }
    else this.view.model.setColor(this.color);
    if (roam) { this._roam(at); return; }
    this.graph.uturn = this.job === 'cargo' ? 280 : 150; // the truck cannot turn round in a street
    // Drawn from what has not been seen lately. Remembered at once, so that starting again brings new faces too.
    this.recent = [...book.recent[this.job]];
    const board = newShift(this.job, this.recent), trade = this.job === 'people' ? 'cargo' : 'people';
    this.todo = board.mine;
    this.done = []; this.earned = 0;
    this.phase = 'look'; this.fresh = true;
    this.st = this.br = this.th = 0;
    // Set off a little way before the first customer, on the left-hand side.
    const s = STOP[this.todo[0].from], p = W.ROAD[s.road].path, q = p.point(clamp(s.s - 62, 4, p.length - 4), p.hw * 0.42, {});
    if (at) this._stay(at); else {
      this.traffic?.hide();
      this._place(q.x, q.z, q.h);
      this.safe = { road: W.ROAD[s.road], s: clamp(s.s - 62, 4, p.length - 4), h: q.h };
    }
    this._offer(!!at);
    this.others.start([...board.rest, ...others(trade, 9)], board.rest.length, this.car, this.job);
    this.others.prepare(this.car, 250);
  }

  /** At the wheel where the vehicle stands. */
  _stay(at) { this._place(at.x, at.z, at.h); const n = this._nearestRoad(at.x, at.z); this.safe = { ...n, h: at.h }; }
  /** Nobody to pick up and no clock: the whole city to drive about in. */
  _roam(at) {
    this.graph.uturn = 150; this.driven = 0;
    this.todo = []; this.done = []; this.earned = 0; this.phase = 'free'; this.fresh = true; this.recent = null;
    this.st = this.br = this.th = 0;
    if (at) this._stay(at); else {
      // Somewhere with a free taxi or truck up the road.
      const far = this.stands.list.filter((q) => q.s > 62), l = far.length ? far : this.stands.list, v = l[Math.floor(Math.random() * l.length)], road = W.ROAD[v.road], p = road.path, s = clamp(v.s - 55, 4, p.length - 4), q = p.point(s, p.hw * 0.42, {});
      this.traffic.hide(); this._place(q.x, q.z, q.h); this.safe = { road, s, h: q.h };
    }
    this.others.start([...others('people', 14), ...others('cargo', 10)], 24, this.car, 'people');
    this.others.prepare(this.car, 250);
  }

  /** Takes everybody and everything off the street. */
  _clear() {
    for (const o of this.offers) { o.ring.remove(); for (const m of o.folk) m.removeFromParent(); }
    for (const l of this.leaving) l.m.removeFromParent();
    this.offers = []; this.leaving = []; this.rockets = [];
    this.drop?.ring.remove(); this.drop = null;
    this.load_?.removeFromParent(); this.load_ = null;
    if (this.view) this.view.rig.orbit = null;
    this.trip = null; this.guide = null; this.goal = null;
  }

  /** Puts a figure on the pavement by a stop. */
  _stand(stop, look, i = 0, opt = {}, along = 0) {
    const c = Math.sin(stop.h), s = Math.cos(stop.h);
    // Not inside a tree or a lamp post.
    for (let k = 0, base = along; k < 12 && (this.world.col.at(stop.wx + c * along, stop.wz + s * along) || []).some((q) => !q.box && !q.gone && Math.hypot(q.x - stop.wx - c * along, q.z - stop.wz - s * along) < q.r + 0.9); k++) along = base + (k % 2 ? -1 : 1) * (1 + (k >> 1)) * 0.9;
    const m = personMesh(look, i, opt), x = stop.wx + c * along, z = stop.wz + s * along;
    m.position.set(x, this.world.height(x, z), z);
    m.rotation.y = Math.atan2(stop.x - x, stop.z - z);
    this.scene.add(m);
    return m;
  }

  /** Everybody travelling on a job, on the pavement by a stop. */
  _party(stop, j, wave, at = 0) { return j.looks.map(([look, i, along]) => this._stand(stop, look, i, { wave: wave && !BUSY.has(look) }, at + along)); }

  /** Metres by road between two stops. */
  _far(a, b) {
    const at = (s) => this.graph.locate(W.ROAD[s.road], s.s), r = this.graph.route(at(a), at(b));
    return r?.pts.length ? r.length : Math.hypot(a.x - b.x, a.z - b.z) * 1.4;
  }

  _offer(nearest = false) {
    this.offers = this.todo.map((j) => {
      const stop = STOP[j.from], color = jobColor(j), folk = [];
      if (j.person) folk.push(...this._party(stop, j, true));
      if (j.cargo) folk.push(j.person ? this._stand(stop, 'aaji', 1, { load: 'pot' }, 1.1) : this._stand(stop, j.giver[1], j.giver[2], { wave: !BUSY.has(j.giver[1]) }));
      if (j.cargo && !j.person) { const c = cargoMesh(j.cargo); c.scale.setScalar(0.62); c.position.set(stop.wx + Math.sin(stop.h) * 1.9, this.world.height(stop.wx, stop.wz), stop.wz + Math.cos(stop.h) * 1.9); c.rotation.y = stop.h + Math.PI / 2; this.scene.add(c); folk.push(c); }
      const to = STOP[j.to]; j.fare ??= fareFor(j, this._far(stop, to));
      return { ...stop, id: 'job-' + j.id, stop, job: j, name: jobTitle(j), sub: `${rupees(j.fare)} to ${to.name} · <b>${PACE[needs(j).pace]}</b> · ${twistOf(j)?.text || jobWants(j)}`, info: j.hail, type: j.cargo && !j.person ? 'crate' : 'job', label: true, color, folk, ring: new Ring(this.scene, stop, j.cargo && !j.person ? 'crate' : 'job', color, this.world.height(stop.x, stop.z)) };
    });
    this.phase = 'look';
    // The nearest one first.
    this.offers.sort((a, b) => Math.hypot(a.x - this.car.x, a.z - this.car.z) - Math.hypot(b.x - this.car.x, b.z - this.car.z));
    this.setRoute((!nearest && !this.done.length && this.offers.find((o) => o.job === this.todo[0])) || this.offers[0]);
  }

  _pickUp(o) {
    const j = o.job, to = STOP[j.to], from = o.stop;
    this.offers.forEach((q) => { q.ring.remove(); q.folk.forEach((m) => m.removeFromParent()); });
    this.offers = [];
    this.todo = this.todo.filter((q) => q !== j);
    if (j.cargo && !j.person) {
      this.load_ = cargoMesh(j.cargo);
      this.load_.position.set(0, BED.y, BED.z);
      this.view.model.body.add(this.load_);
    }
    this.drop = { ...to, id: 'drop', stop: to, name: to.name, sub: 'Drop off here', type: 'drop', label: true, color: MARK.drop, ring: new Ring(this.scene, to, 'drop', MARK.drop, this.world.height(to.x, to.z)) };
    this.phase = 'ride';
    this.setRoute(this.drop);
    this.trip = new Trip(j, this.guide?.route.length ?? Math.hypot(to.x - from.x, to.z - from.z) * 1.4);
    audio.ui('buy');
    this.warn = null;
    this.hud.banner(`${PACE[this.trip.needs.pace]}!`, jobWants(j).replace(/^(No rush: |Fast! |Slowly: )/, '').replace(/^./, (q) => q.toUpperCase()), 3600, 'good');
  }

  /** The trip is over, well or badly. */
  _finish(at) {
    const { trip } = this, j = trip.job, pay = trip.pay(), stars = trip.stars;
    if (!trip.over) trip.farewell();
    this._speak();
    book.cash += pay.total; book.save();
    this.earned += pay.total;
    this.done.push({ job: j, title: jobTitle(j), color: jobColor(j), to: this.drop.name, stars, over: trip.over, cut: trip.cut, blame: trip.blame, ...pay });
    // Everyone gets out and goes on their way.
    if (at) {
      if (j.person) for (const m of this._party(at, j, stars > 1)) this.leaving.push({ m, t: 9 });
      if (j.person && j.cargo) this.leaving.push({ m: this._stand(at, 'aaji', 1, { load: 'pot' }, 1.1), t: 9 });
      if (!j.person && stars > 1) this.leaving.push({ m: this._stand(at, 'kurta', 1, { wave: true }), t: 9 });
    }
    this.load_?.removeFromParent(); this.load_ = null;
    this.drop.ring.remove(); this.drop = null;
    this.trip = null; this.setRoute(null);
    const c = this.car;
    if (trip.cut) { audio.chime(false); this.hud.banner(rupees(pay.total), `${Math.round(trip.cut * 100)}% of the fare, no tip${trip.blame ? ': ' + trip.blame : ''}`, 3400); }
    else if (stars) {
      if (stars > 1) this.fx.particles.confetti(c.x, c.y + 1, c.z, stars * 22);
      audio.chime(stars === 3);
      const extra = [pay.tip && `tip ${rupees(pay.tip)}`, pay.quick && `quick ${rupees(pay.quick)}`, pay.style && `style ${rupees(pay.style)}`].filter(Boolean).join(' + ');
      this.hud.banner(rupees(pay.total), `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} ${trip.blame || (extra ? 'with ' + extra : 'no tip')}`, 3200, 'good');
    } else { audio.ui('no'); this.hud.banner('BOOM!', 'No fare for this one', 3000); }
    this.phase = 'pause'; this.wait = 3.4;
  }

  _endShift() {
    const best = book.best[this.job], stars = this.done.reduce((a, d) => a + d.stars, 0), record = this.earned > best;
    book.shifts++;
    book.best[this.job] = Math.max(best, this.earned); book.stars[this.job] = Math.max(book.stars[this.job], stars);
    book.save();
    this.phase = 'over';
    this.app.endShift({ own: !!this.stands.own, kind: this.job, rows: this.done, total: this.earned, stars, of: this.done.length * 3, others: [this.others.done, this.others.count], record: record && best > 0, best: Math.max(best, this.earned) });
  }

  _boom() {
    this.phase = 'boom'; this.wait = 5.2; this.boomT = 0;
    const c = this.car;
    audio.boom();
    c.vy = 5.5; c.vx *= 0.25; c.vz *= 0.25;
    this.view.model.setColor('#2b2522');
    this.load_?.removeFromParent(); this.load_ = null;
    this.view.rig.orbit = { a: Math.PI * 0.82, r: 17, y: 2.6, look: 4.4, fov: 66 };
    this.view.rig.kick(1);
    this.debris.burst(c.x, c.y + 1.4, c.z, 0, 0, 40, ROCKETS, 0.5);
    const P = this.fx.particles;
    for (let i = 0; i < 46; i++) P.add(c.x + (Math.random() - 0.5) * 3, c.y + 1 + Math.random() * 2, c.z + (Math.random() - 0.5) * 3, { vx: (Math.random() - 0.5) * 9, vy: 2 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, size: 1.4, grow: 3, life: 1.1 + Math.random(), a: 0.75, drag: 1.6, c: i % 3 ? '#6a625c' : '#ff9a3a' });
    this.hud.banner('BOOM!', 'Savkash, I said. Savkash!', 4200);
  }
  _fireworks(dt) {
    const c = this.car, P = this.fx.particles;
    this.boomT += dt;
    if (this.view.rig.orbit) this.view.rig.orbit.a += dt * 0.22;
    if (this.boomT < 3.8 && Math.random() < dt * 7) this.rockets.push({ x: c.x, y: c.y + 2, z: c.z, vx: (Math.random() - 0.5) * 11, vy: 9 + Math.random() * 6, vz: (Math.random() - 0.5) * 11, t: 0.65 + Math.random() * 0.4, col: ROCKETS[Math.floor(Math.random() * ROCKETS.length)] });
    for (const r of this.rockets) {
      r.t -= dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.vy -= 9 * dt;
      P.add(r.x, r.y, r.z, { size: 0.6, grow: -0.6, life: 0.4, a: 0.9, c: '#ffe9a8' });
      if (r.t > 0) continue;
      audio.pop();
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.2832, u = Math.random() * 2 - 1, k = Math.sqrt(1 - u * u) * 8; P.add(r.x, r.y, r.z, { vx: Math.cos(a) * k, vy: u * 8, vz: Math.sin(a) * k, g: 5, size: 0.8, grow: -0.2, life: 1.1 + Math.random() * 0.5, a: 1, drag: 1.1, c: i % 4 ? r.col : '#fff4e0' }); }
    }
    this.rockets = this.rockets.filter((r) => r.t > 0);
  }

  _place(x, z, h) {
    this.car.place(x, this.world.height(x, z), z, h, 0);
    this.car.road = {};
    this.view.rig.snap();
  }
  /** Back on the road, on the left. */
  reset() {
    const s = this.safe, path = s.road.path, fwd = Math.cos(wrapAngle(s.h - path.at(s.s, {}).h)) >= 0, p = path.point(s.s, (fwd ? 1 : -1) * path.hw * 0.42, {});
    this._place(p.x, p.z, fwd ? p.h : wrapAngle(p.h + Math.PI));
  }

  // --- lifecycle --------------------------------------------------------------------------------------------
  start() {
    this.asleep = false;
    this.world.sky.apply();
    this.scene.visible = true;
    this.hud?.remove();
    this.hud = new Hud(this.app.hudRoot);
    this.panel = document.createElement('div');
    this.panel.className = 'trip'; this.panel.hidden = true; this.ph = '';
    this.bubble = document.createElement('div');
    this.bubble.className = 'bubble';
    this.bubble.hidden = true;
    const side = document.createElement('div');
    side.className = 'side';
    side.append(this.panel, this.bubble);
    this.hud.el.append(side);
    this.view.sound(true);
    audio.music('hire');
    this.app.showControls(true);
    this.view.rig.snap();
    this._hello();
  }
  /** The first words of a shift, or of a drive. */
  _hello() {
    this.parked = true; this.ph = null; this.marks = null;
    if (this.fresh && this.job === 'roam') {
      const t = this.app.touch;
      this.fresh = false; this.hint = 0;
      this.hud.banner('Roam OK', 'No jobs, no clock. The city is yours', 4000, 'title');
      t.top = 150; t.setCruise(45);
      this.tip = null; this.tipT = 0; this.told = this.t + 20;
      this.hint = 6;
    } else if (this.fresh) {
      this.fresh = false;
      book.recent[this.job] = this.recent; book.save();
      this.hud.banner(this.job === 'people' ? 'People OK' : 'Cargo OK', `${BOARD} jobs today, ${MINE} are yours`, 4000, 'title');
      this.app.touch.top = this.job === 'cargo' ? 90 : 120; this.app.touch.setCruise(this.job === 'cargo' ? 35 : 45);
      this.tip = this.app.touchy ? null : this.job === 'people' ? 'Stop inside the ring to pick someone up. H is the horn.' : 'Tap the keys instead of holding them: smooth driving keeps the load safe.';
      this.tipT = 15;
      if (this.app.touchy && save.settings.autoGas) this.hint = 5;
    }
  }
  /** Off screen while a menu has taken over. */
  sleep() {
    this.asleep = true;
    this.hud?.remove(); this.hud = this.panel = this.bubble = null;
    this.view.sound(false);
  }
  resize() { this.hud?.resize(); }
  paused(on) { if (on) audio.quiet(); }
  resume() { this.world.sky.apply(); this.view.sound(true); }

  // --- map ---------------------------------------------------------------------------------------------------
  /** What the map and the minimap show. */
  get places() {
    const live = this.drop ? [this.drop] : this.offers, ids = new Set(live.map((p) => p.stop.id));
    const roam = this.job === 'roam', free = roam ? this.stands.places : this.stands.own ? [this.stands.place(this.stands.own)] : [];
    if (roam) for (const f of free) ids.add(f.stop.id);
    return [...free, ...[...STOPS, ...TOWNS].filter((s) => !ids.has(s.id)).map((s) => ({ ...s, sub: s.town ? 'Out of town' : 'Stop', color: MARK.stop, label: true, plain: true })), ...live.map((p) => ({ ...p, stop: p.stop, label: true, live: p }))];
  }
  get mapStats() { return this.job === 'roam' ? (SWAP ? 'Stop beside a <b>free taxi</b> or a <b>free truck</b> to start work with it' : 'Pick any place and the arrows take you there') : `<b>${rupees(book.cash)}</b> earned in all <b>${this.done.length}</b>/${MINE} trips this shift <b>${this.others.done}</b>/${this.others.count} done by other drivers`; }
  /** A plain stop on the map works like a pin: once there, the arrows go back to the job. */
  setRoute(target) {
    this.guide = null;
    this.goal = target?.live || (target?.plain || target?.free ? { ...target, pin: true } : target);
    return !!this.goal && this._route();
  }
  _route() {
    const { car, goal } = this, a = W.index.near(car.x, car.z), here = a.road ? a : this._nearestRoad(car.x, car.z);
    let to;
    if (goal.road) to = this.graph.locate(W.ROAD[goal.road], goal.s);
    else { const b = this._nearestRoad(goal.x, goal.z); to = b && this.graph.locate(b.road, b.s); }
    const from = here && this.graph.locate(here.road, here.s);
    const r = from && to && this.graph.route(from, to, car.h);
    if (!r) { this.goal = null; return false; }
    // Already at the right bit of road: straight across to it.
    if (!r.pts.length) { const d = Math.hypot(goal.x - car.x, goal.z - car.z); Object.assign(r, { pts: [[car.x, car.y, car.z], [goal.x, this.world.height(goal.x, goal.z), goal.z]], cum: [0, d], length: d }); }
    this.guide = new RouteGuide(r);
    this.guide.name = goal.name; this.guide.place = goal;
    this.guide.update(car.x, car.z);
    this.offT = 0;
    return true;
  }
  _nearestRoad(x, z) {
    let b = null, bd = Infinity;
    for (const road of W.roads) for (let i = 0; i < road.path.n; i += 2) { const d = (road.path.X[i] - x) ** 2 + (road.path.Z[i] - z) ** 2; if (d < bd) { bd = d; b = { road, s: i * road.path.ds }; } }
    return b;
  }

  // --- controls ------------------------------------------------------------------------------------------------
  action(name) {
    if (name === 'horn') {
      audio.honk(this.job === 'cargo');
      this.city.hoot(this.car);
      this.traffic.hoot(this.car); this.trip?.horn();
      return true;
    }
    if (name === 'enter') {
      if (this.beside) { const v = this.beside; this.beside = null; this.hud.prompt(null); this.swap(v); return true; }
      if (this.phase !== 'look' || this.offers.length < 2) return false;
      const i = this.offers.findIndex((o) => o === this.goal);
      this.setRoute(this.offers[(i + 1) % this.offers.length]);
      audio.ui('move');
      return true;
    }
    if (name === 'camera') this.view.nextCamera(this.hud);
    else if (name === 'reset') { this.reset(); this.hud.toast('Back on the road'); } else if (name === 'map') this.app.openMap();
    else if (name === 'pause') this.app.pause();
    else return false;
    return true;
  }

  // --- frame ----------------------------------------------------------------------------------------------------
  update(dt) {
    const { car, world, hud, view, fx } = this;
    this.t += dt;
    const nr = car.road, path = nr?.road && nr.edge < 3 ? nr.road.path : null, along = nr?.road ? (Math.cos(wrapAngle(car.h - nr.road.path.at(nr.s, (this.o ||= {})).h)) >= 0 ? 1 : -1) : 1;
    view.control(path, nr?.s, along);
    // With the wheel let go the car lines up with the road and takes gentle bends with it.
    if (path && nr.edge < 0.5) { const q = path.at(nr.s, this.o); car.lead = { off: wrapAngle(q.h + (along < 0 ? Math.PI : 0) - car.h), k: q.k * along }; } else car.lead = null;
    const i = car.input, limit = this.trip?.limit || 0;
    if (this.app.touch.active) this.app.touch.mark(limit);
    if (this.parked && this.app.touch.active && save.settings.autoGas && !this.app.input.keys.size) { i.throttle = 0; i.brake = car.vf > 0.6 ? 0.55 : 0; }
    this._pullUp(i); this._mind(i, dt);
    if (this.phase === 'boom') { i.throttle = i.steer = 0; i.brake = car.vf > 0.5 ? 0.8 : 0; }
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) { this.acc -= STEP; car.step(STEP, world); this.driven += car.speed * STEP; this.trip?.update(STEP, car); }
    if (nr?.road && nr.edge < -0.5 && car.speed > 3) this.safe = { road: nr.road, s: nr.s, h: car.h };
    if (world.drowned(car)) { audio.burst(0.6, 900, { vol: 0.5, to: 200 }); this.reset(); this.trip?.hit(0.6); hud.toast('Pulled out of the water'); this.app.fade(); }

    const news = this.others.update(dt, car);
    if (news && (this.told || 0) < this.t) { this.told = this.t + 25; hud.toast(`${news.person ? 'An auto' : 'Another truck'} took <b>${jobTitle(news)}</b> to ${STOP[news.to].name}`, 'small'); }
    for (const h of this.traffic.update(dt, car)) {
      const p = clamp01(h.power);
      audio.crash(p); view.rig.kick(p); this.app.input.rumble(p, 160);
      fx.particles.sparks(h.x, car.y, h.z, Math.round(4 + p * 12), car.vx, car.vz);
      // Somebody else driving into the car is not the driver's fault.
      if (!h.theirs && (car.speed > 2 || p > 0.3)) this.trip?.hit(p);
    }
    for (const h of car.hits || []) { if (h.type === 'wall') this.trip?.hit(h.power); else if (h.type === 'land') this.trip?.hit(h.power * 0.5); }
    this._nearMiss();
    for (const s of world.smashed.splice(0)) { this.debris.burst(s.x, s.y, s.z, car.vx, car.vz, 9, s.colors, 0.45); audio.smash(); view.rig.kick(0.25); this.trip?.hit(0.12); }
    this._job(dt);
    if (!this.hud) return; // the shift ended and a menu took over
    this._loadLook(dt);
    if (this.eased !== this.app.engine.scale) { this.eased = this.app.engine.scale; setDetail(this.app.engine.level, this.eased); }
    lookFrom(view.rig.cam);
    this.city.update(dt, car, { guide: this.guide, traffic: this.traffic });
    buildNext();
    if (car.speed < 0.5 && (this.quiet = (this.quiet || 0) - dt) < 0) { this.quiet = 0.3; this.others.prepare(car); }
    view.events(fx);
    view.draw(this.acc / STEP, dt, fx, { heightAt: (x, z) => world.height(x, z) });
    this.debris.update(dt);
    fx.particles.update(dt, this.app.engine.h);

    if (this.guide) {
      this.guide.update(car.x, car.z);
      if (this.guide.off > 26) { if ((this.offT += dt) > 0.7) this._route(); } else this.offT = 0;
      if (this.goal?.pin) {
        const g = this.goal, d = Math.hypot(g.x - car.x, g.z - car.z);
        if (g.free ? d < 9 && car.speed < 4 : d < 22) { if (g.free) this.parked = true; else if (this.job === 'roam') hud.toast(`This is <b>${g.stop?.name || g.name}</b>`); this.setRoute(this.drop || this.offers[0]); }
      }
    } else if (this.goal && (this.offT = (this.offT || 0) + dt) > 1) { this.offT = 0; const g = this.goal; if (!this._route()) this.goal = g; }
    hud.frame++;
    if (hud.frame % 6 === 0) { this.line.update(this.guide); hud.turn(this.guide); this._panel(); hud.set('cash', this.job === 'roam' ? farOf(this.driven) : rupees(book.cash)); hud.set('region', this._area()); }
    hud.gauge(car);
    if (hud.frame % 2 === 0) hud.worldMap(car, view.pose.h, this.guide, this.traffic.cars, this.marks ||= this.places);
    if (hud.frame % 20 === 0) this.marks = null;
    if (this.tip && (this.tipT -= dt) < 0) this.tip = null;
    if (this.hint > 0 && (this.hint -= dt) <= 0) hud.toast(this.job === 'roam' ? (SWAP ? 'Want to work? Stop beside a <b>free taxi</b> or a <b>free truck</b>' : 'Pick any place on the <b>map</b> and the arrows take you there') : 'Slide the <b>speed lever</b>: the car holds the speed you set');
    this._speak(dt);
  }

  /** With automatic acceleration, ease off for the stop, so nobody has to fight the car into the ring. */
  _pullUp(i) {
    if (!this.app.touch.active || !save.settings.autoGas || this.app.input.keys.size || this.parked) return;
    const { car, goal, guide } = this;
    if (!goal || (goal.pin && !goal.free) || !guide || guide.left > 90) return;
    const d = Math.hypot(goal.x - car.x, goal.z - car.z), over = car.vf - Math.sqrt(2 * 3.2 * Math.max(0, d - 4)) - 1.5;
    if (over > 0) { i.throttle = 0; i.brake = Math.max(i.brake, clamp(over / 5, 0, 0.6)); }
  }

  /** Brakes for whoever is in front, unless the driver steers round them or has other plans. */
  _mind(i, dt) {
    const { car } = this, slow = car.vf < 2;
    if (save.settings.mind === false || i.handbrake || car.vf < -0.1 || (i.brake > 0.1 && slow) || (slow && Math.abs(i.steer) > 0.35)) { this.held = 0; return; }
    const room = this.traffic.ahead(car, car.spec.brake * 5.6), over = car.vf - room;
    if (slow) {
      // Bumper to bumper: wait a moment, then let them push on if they insist.
      if (room > 1.2 || i.throttle < 0.02) { this.held = 0; return; }
      if ((this.held = (this.held || 0) + dt) > 2.5) return;
      i.throttle = 0; i.brake = car.vf > 0.3 ? 0.5 : 0;
      return;
    }
    // Settles in behind whoever is in the same lane long before there is anything to brake for.
    const l = this.traffic.leader(car, car.road), v = car.vf, near = l ? Math.max(0, 1.6 + v * 0.7 + (v * (v - l.v)) / 6.2) / Math.max(0.4, l.gap) : 0;
    i.throttle *= 1 - smoothstep(0.7, 1.05, near); i.brake = Math.max(i.brake, clamp((near * near - 1.05) * 0.24, 0, 1));
    if (over < 0.3) return;
    i.throttle = Math.min(i.throttle, over < 1 ? 0.25 : 0); i.brake = Math.max(i.brake, clamp((over - 0.6) / 3.2, 0, 1));
  }

  _area() {
    const { car } = this;
    let b = null, bd = 130;
    for (const s of STOPS) { const d = Math.hypot(s.x - car.x, s.z - car.z); if (d < bd) { bd = d; b = s; } }
    const r = W.regionAt(car.x, car.z), t = townNear(car.x, car.z, 120);
    return t ? t.name : b ? b.name : r === 'city' ? 'Pune' : REGIONS[r].name;
  }

  _job(dt) {
    if (this.phase === 'free') { if (!this._swap()) this.hud.prompt(null); this._goodbye(dt); return; }
    const { car } = this, inside = (p) => Math.hypot(p.x - car.x, p.z - car.z) < p.r + 1;
    if (this.phase === 'look' || this.phase === 'ride') {
      if (this.trip?.over) { this._boom(); return; }
      if (this.trip) {
        const t = this.trip;
        if (this.guide && this.goal === this.drop) t.way = clamp01(1 - this.guide.left / Math.max(1, t.dist));
        if (t.cut && !t.told) { t.told = true; audio.ui('no'); this.hud.banner(t.c && t.load <= 0 ? 'Ruined!' : 'Fed up!', `${t.p ? 'Drop them' : 'Deliver it'} for ${rupees(t.pay().total)}, no tip`, 3600); }
      }
      if (this.phase === 'look' && this._swap()) return;
      const at = this.phase === 'ride' ? (inside(this.drop) ? this.drop : null) : this.offers.find(inside);
      if (at && at !== this.ringed && car.speed < 26) this.parked = true;
      this.ringed = at;
      this.still_ = at && car.speed < 1.8 ? (this.still_ || 0) + dt : 0;
      this.hud.prompt(at ? '<kbd>↓</kbd><span><b>Thamba!</b><i>Stop here</i></span>' : this.phase === 'look' && this.offers.length > 1 ? `<kbd>${this.app.input.lastDevice === 'gamepad' ? 'X' : this.app.touch.active ? 'Tap' : 'Enter'}</kbd><span><b>Another customer</b><i>${this.offers.length} waiting</i></span>` : null, () => this.action('enter'));
      if (this.still_ > 0.3) { this.still_ = 0; this.marks = null; this.hud.prompt(null); if (this.phase === 'ride') this._finish(at.stop); else this._pickUp(at); }
    } else if (this.phase === 'boom' || this.phase === 'pause') {
      if (this.phase === 'boom') this._fireworks(dt);
      this.wait -= dt;
      if (this.wait > 0) return;
      this.marks = null;
      if (this.phase === 'boom') { this.view.rig.orbit = null; this.view.rig.snap(); this.view.model.setColor(this.color); this._finish(null); this.wait = 1.6; return; }
      if (this.todo.length) { this._offer(); if (this.goal?.job?.back && Math.hypot(this.goal.x - this.car.x, this.goal.z - this.car.z) < 60) this.hud.toast(`<b>${this.goal.name}</b> wants to go back with you`); } else this._endShift();
    }
    for (const o of this.offers) { const near = Math.hypot(o.x - car.x, o.z - car.z) < 170; for (const m of o.folk) m.visible = near; }
    for (const o of this.offers) for (const m of o.folk) if (m.isMesh) m.rotation.z = Math.sin(this.t * 5 + m.position.x) * 0.07;
    this._goodbye(dt);
  }
  _goodbye(dt) {
    for (const l of this.leaving) { l.t -= dt; if (l.t <= 0) l.m.removeFromParent(); }
    this.leaving = this.leaving.filter((l) => l.t > 0);
  }
  /** Offers the vehicle the player is passing. */
  _swap() {
    const n = this.stands.near(this.car, this.job === 'roam'), { input, touch } = this.app;
    this.beside = null;
    if (!n || this.offers.some((o) => Math.hypot(o.x - this.car.x, o.z - this.car.z) < o.r + 2)) return false;
    const { v, d } = n, here = d < 11 && this.car.speed < 5;
    if (!here && this.phase === 'look') return false;
    if (here) this.beside = v;
    this.hud.prompt(here ? `<kbd>${input.lastDevice === 'gamepad' ? 'X' : touch.active ? 'Tap' : 'Enter'}</kbd><span><b>${v.get}</b><i>${v.own ? 'Ends this shift' : `Starts ${v.mode}`}</i></span>` : `<kbd>↓</kbd><span><b>${v.name}</b><i>Stop beside it</i></span>`, () => this.action('enter'));
    return true;
  }

  /** The load moves, spills and smokes. */
  _loadLook(dt) {
    const t = this.trip, L = this.load_, c = this.car, P = this.fx.particles;
    if (!t?.c || !L) return;
    const s = Math.sin(c.h), k = Math.cos(c.h), at = (l, f) => [c.x + k * l + s * f, c.z - s * l + k * f];
    if (t.spilling && Math.random() < dt * 60) { const [x, z] = at((Math.random() - 0.5) * 1.6, BED.z + 0.3); P.add(x, c.y + 1.9, z, { vx: c.vx * 0.7 + (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 2, vz: c.vz * 0.7 + (Math.random() - 0.5) * 4, g: 12, size: 0.3, grow: 0.1, life: 0.8, a: 0.95, drag: 0.4, c: t.job.cargo === 'misal' ? '#e8590c' : '#fffaf0' }); }
    // A heap gets smaller; balloons go one at a time.
    if (L.balloons) { const g = L.pile.geometry, n = g.index.count / 74; g.setDrawRange(0, Math.ceil((74 * t.load) / 100) * n); } else if (L.pile) L.pile.scale.y = 0.3 + (0.7 * t.load) / 100;
    if (L.surface) {
      L.surface.rotation.set(clamp(-t.sz * 0.9, -0.4, 0.4), 0, clamp(t.sx * 0.9, -0.4, 0.4));
      L.surface.position.y = 0.42 + (t.load / 100) * 0.27;
    } else {
      const k2 = TALL[t.job.cargo] || 1; L.rotation.z = clamp(c.ay * 0.008 * k2, -0.07 * k2, 0.07 * k2); L.rotation.x = clamp(-c.ax * 0.006 * k2, -0.05 * k2, 0.05 * k2);
      const F = Math.max(0, (t.force || 0) - t.c.sway) + (t.shaking || 0) * 3, puff = (n, o) => { if (F > 0.3 && Math.random() < dt * n) { const [x, z] = at((Math.random() - 0.5) * 1.5, BED.z + (Math.random() - 0.5) * 2.6); P.add(x, c.y + 1.9, z, { vx: c.vx * 0.7 + (Math.random() - 0.5) * 3, vy: 1.6 + Math.random() * 2, vz: c.vz * 0.7 + (Math.random() - 0.5) * 3, a: 0.95, ...o }); } };
      this.rattle = (this.rattle || 0) - dt;
      if (L.goats) {
        // They stand about, and jump when they are upset.
        L.goats.forEach((m, i) => { m.position.y = 0.08 + Math.abs(Math.sin(this.t * (5 + i) + i)) * Math.min(0.5, F * 0.12); m.rotation.z = clamp(-c.ay * 0.03, -0.25, 0.25); });
        if (this.rattle < 0 && (F > 0.4 || Math.random() < dt * 0.2)) { this.rattle = 0.9; audio.bleat(); }
      } else if (t.job.cargo === 'pots') { puff(9, { g: 12, size: 0.24, life: 0.7, c: '#b65a30' }); if (this.rattle < 0 && F > 0.3) { this.rattle = 0.22; audio.clink(); } }
      else if (t.job.cargo === 'haldi') puff(44, { size: 0.9, grow: 2.6, life: 1.5, a: 0.55, drag: 1.4, c: '#ffcf1f' });
      else if (t.job.cargo === 'fruit') puff(8, { g: 12, size: 0.34, life: 0.9, c: '#a6cf6e' });
      else if (t.job.cargo === 'onions') puff(12, { g: 12, size: 0.3, life: 1, c: '#a61e4d' });
      else if (t.job.cargo === 'ice') { if (Math.random() < dt * 9) { const [x, z] = at((Math.random() - 0.5) * 1.6, BED.z - 1.8); P.add(x, c.y + 0.95, z, { vx: c.vx * 0.5, vy: 0, vz: c.vz * 0.5, g: 12, size: 0.16, life: 0.6, a: 0.8, c: '#d9f1fb' }); } L.scale.y = 0.55 + 0.0045 * t.load; }
      else if (t.job.cargo === 'sugarcane') puff(8, { g: 12, size: 0.3, life: 1, c: '#a3c24a' });
      else if (t.job.cargo === 'books') puff(16, { g: 3, size: 0.36, life: 1.5, drag: 1.2, c: '#f3ead2' });
      else if (t.job.cargo === 'cycles') { if (this.rattle < 0 && F > 0.3) { this.rattle = 0.6; audio.bell(); } }
      else if (t.job.cargo === 'cake') puff(8, { g: 12, size: 0.3, life: 0.8, c: '#ffd6e5' });
      else if (t.job.cargo === 'bangles' || t.job.cargo === 'chikki') { if (this.rattle < 0 && F > 0.3) { this.rattle = 0.16; audio.clink(); } } else if (t.job.cargo === 'hens') {
        puff(20, { size: 0.3, life: 1.8, drag: 1.8, g: 1, c: '#fffdf6' });
        if (this.rattle < 0 && (F > 0.4 || Math.random() < dt * 0.3)) { this.rattle = 0.7; audio.cluck(F > 0.4 ? 1 : 0.5); }
      }
      if (t.blowing && Math.random() < dt * (L.balloons ? 5 : 40)) { const [x, z] = at((Math.random() - 0.5) * 1.5, BED.z - 1); if (L.balloons) { audio.pop(); P.add(x, c.y + 3, z, { vx: c.vx * 0.3, vy: 5, vz: c.vz * 0.3, size: 0.9, life: 2.4, a: 1, drag: 0.4, c: ROCKETS[Math.floor(Math.random() * 5)] }); } else P.add(x, c.y + 2.2, z, { vx: c.vx * 0.3 + (Math.random() - 0.5) * 3, vy: 1 + Math.random() * 2, vz: c.vz * 0.3 + (Math.random() - 0.5) * 3, g: 3, size: 0.32, life: 1.6, a: 1, drag: 0.8, c: Math.random() < 0.5 ? '#ff922b' : '#ffc21a' }); }
      if (t.c.boom) {
        const heat = 1 - t.load / 100, [x, z] = at((Math.random() - 0.5) * 1.4, BED.z + (Math.random() - 0.5) * 2.4);
        if (heat > 0.2 && Math.random() < dt * heat * 34) P.smoke(x, c.y + 1.7, z, c.vx * 5, c.vz * 5, 0.6 + heat, '#8d8781');
        if (heat > 0.45 && Math.random() < dt * heat * 26) P.sparks(x, c.y + 1.4, z, 3, c.vx, c.vz);
        L.position.x = heat > 0.6 ? Math.sin(this.t * 60) * 0.02 * heat : 0;
        if (heat > 0.5 && (this.hiss = (this.hiss || 0) - dt) < 0) { this.hiss = 0.5 - heat * 0.35; audio.fuse(heat); }
      }
    }
  }

  _nearMiss() {
    const { car } = this, s = Math.sin(car.h), c = Math.cos(car.h);
    if (car.speed < 10 || this.phase !== 'ride') return;
    for (const o of this.traffic.cars) {
      if (!o.on || o.near) continue;
      const dx = o.x - car.x, dz = o.z - car.z;
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14) { o.f = null; continue; }
      const f = dx * s + dz * c, l = Math.abs(dx * c - dz * s), was = o.f;
      o.f = f;
      if (was == null || was < 0 || f > 0) continue;
      const rel = Math.hypot(car.vx - o.vx, car.vz - o.vz), gap = l - car.halfW - o.halfW;
      if (gap > 1.3 || gap < -0.3 || rel < 8) continue;
      o.near = true;
      setTimeout(() => { o.near = false; }, 4000);
      audio.whoosh();
      const won = this.trip?.nearMiss();
      if (won) this.hud.toast(`So close! <b>+${rupees(won)}</b>`, 'small');
    }
  }

  // --- words -----------------------------------------------------------------------------------------------------
  _speak(dt = 0) {
    if (!this.bubble) return;
    const l = this.trip?.lines.pop();
    if (l) { this.trip.lines.length = 0; this.bubble.innerHTML = `<b>${l.who}</b><span>${l.text}</span>`; this.bubble.hidden = false; this.bubbleT = 3.8; this.bubble.style.animation = 'none'; void this.bubble.offsetWidth; this.bubble.style.animation = ''; audio.chirp(); } else if ((this.bubbleT -= dt) < 0) this.bubble.hidden = true;
  }
  /** What is upsetting the customer right now. It stays up for a moment, so that it can be read. */
  _warn() {
    const t = this.trip, now = t.alert || (t.t - (t.knock ?? -9) < 1.5 && t.lost.hit ? 'hit' : t.t - (t.hooted ?? -9) < 1.5 ? 'horn' : null);
    if (now) this.warn = { now, until: t.t + 1.2 };
    return this.warn && t.t < this.warn.until ? this.warn.now : null;
  }
  _panel() {
    const t = this.trip;
    let h = '';
    if (t) {
      const bar = (name, v, note = '') => `<div class="tm ${v < 28 ? 'bad' : v < 60 ? 'mid' : ''}"><label>${name}</label><em>${note || Math.round(v) + '%'}</em><div class="bar"><i style="width:${Math.round(v)}%"></i></div></div>`;
      const less = t.cut ? `Pays ${rupees(t.pay().total)}` : '';
      h = `<h4 style="--c:${jobColor(t.job)}">${jobTitle(t.job)}</h4>${needsCard(t.needs, this._warn())}${t.p ? bar('Patience', t.patience, t.patience <= 0 ? less : '') : ''}${t.c ? bar(t.c.meter, t.load, t.load <= 0 ? less : '') : ''}${t.c && !t.p && !t.cut ? bar('Quick bonus', t.prompt * 100, rupees(t.pay().quick)) : ''}`;
    } else if (this.phase === 'look' && this.goal?.job) {
      const j = this.goal.job;
      h = `<h4 style="--c:${jobColor(j)}">${jobTitle(j)}</h4><p class="fare"><b>${rupees(j.fare)}</b> to ${STOP[j.to].name}</p><p class="say">“${j.hail}”</p>${needsCard(needs(j))}<p class="w">${jobWants(j)}</p>${twistOf(j) ? `<p class="tw">${twistOf(j).text}</p>` : ''}`;
    }
    if (this.tip && this.phase === 'look') h += `<p class="tip">${this.tip}</p>`;
    if (h !== this.ph) { this.ph = h; this.panel.innerHTML = h; this.panel.hidden = !h; }
  }

  views(t) {
    const cam = this.view.rig.cam;
    return [{ scene: this.scene, camera: cam, before: () => {
      this.world.update(this.app.frameDt, t, cam.position); this.world.sky.follow(this.view.p, this.view.f);
      for (const o of this.offers) o.ring.update(t, cam.position);
      this.drop?.ring.update(t, cam.position);
      this.stands.update(t, cam.position, this.job === 'roam');
    } }];
  }
}
