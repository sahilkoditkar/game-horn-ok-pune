// The test page: one Pune, three sets of cars. Each version has its own player car, traffic and camera in the same streets.
import * as THREE from 'three';
import { Engine, isTouch } from '../src/engine.js';
import { Input } from '../src/input.js';
import { audio } from '../src/audio.js';
import { save } from '../src/save.js';
import { World } from '../src/world.js';
import * as W from '../src/worlddef.js';
import { RoadGraph } from '../src/nav.js';
import { Traffic } from '../src/traffic.js';
import { PUNE_TRAFFIC } from '../src/vehicles.js';
import { CarModel, setClearcoat } from '../src/carmodel.js';
import { CameraRig } from '../src/camera.js';
import { Particles, Skids, carEffects } from '../src/fx.js';
import { Car, STEP, hands } from '../src/car.js';
import { CAR, HIRE, ROAM, carSpec } from '../src/data.js';
import { setDetail } from '../src/clay.js';
import { buildNext } from '../src/shapes.js';
import { clamp, clamp01, damp, rng, smoothstep, wrapAngle } from '../src/util.js';
import { FlowCar, GLIDE, SWING, ease } from './flow-car.js';
import { FlowTraffic, GLIDE_TRAFFIC, SWING_TRAFFIC } from './flow-traffic.js';

const $ = (id) => document.getElementById(id), touchy = isTouch();
const VERSIONS = [
  { name: 'Now', line: 'The game as it is today', c: '#ffc83d' },
  { name: 'Glide', line: 'Round bends, soft pedals, calm traffic', c: '#2fd0bd', car: GLIDE, traffic: GLIDE_TRAFFIC },
  { name: 'Swing', line: 'The tail sways, and traffic opens up for you', c: '#ff7355', car: SWING, traffic: SWING_TRAFFIC },
];
// Where to drive, and how fast the computer takes it.
const PLACES = {
  city: { name: 'City streets', road: 'st0', s: 640, dir: 1, v: 13 },
  ghat: { name: 'Winding hill road', road: 'horn', s: 60, dir: 1, v: 17 },
  fast: { name: 'Highway', road: 'ring', s: 4100, dir: 1, v: 29 },
};
const state = { view: 0, car: 'taxi', place: 'city' };

/** Fills the stage instead of the window. */
class Stage extends Engine {
  resize() {
    const r = $('stage').getBoundingClientRect();
    this.w = Math.max(1, Math.round(r.width)); this.h = Math.max(1, Math.round(r.height));
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.pr) * this.scale);
    this.renderer.setSize(this.w, this.h, false);
  }
}

/** The game's chase camera, turning on a spring so that it never starts or stops with a jolt. */
class FlowRig extends CameraRig {
  get h() { return this.yaw ? this.yaw.x : null; }
  set h(v) { if (v == null) this.yaw = null; else this.yaw ||= { x: v, v: 0 }; }
  update(car, pose, dt, o) {
    const travel = car.speed > 4 && car.vf > 0 ? Math.atan2(car.vx, car.vz) : pose.h, aim = pose.h + clamp(wrapAngle(travel - pose.h), -0.9, 0.9) * 0.75;
    if (this.yaw) { const s = this.yaw, e = { x: wrapAngle(s.x - aim), v: s.v }; for (let i = 0; i < 2; i++) ease(e, 0, 7.5, dt / 2); s.v = e.v; s.x = aim + e.x; }
    return super.update(car, pose, dt, o);
  }
}

class Cell {
  constructor(lab, i) {
    const V = VERSIONS[i];
    Object.assign(this, { lab, V, i, pose: {}, acc: 0, held: 0, o: {}, f: new THREE.Vector3(), p: new THREE.Vector3() });
    this.group = new THREE.Group(); lab.world.scene.add(this.group);
    this.car = V.car ? new FlowCar(carSpec(state.car), V.car) : new Car(carSpec(state.car));
    this.rig = V.car ? new FlowRig(0) : new CameraRig(0);
    const n = touchy ? 20 : 34;
    this.traffic = V.traffic ? new FlowTraffic(this.group, lab.graph, n, PUNE_TRAFFIC, V.traffic) : new Traffic(this.group, lab.graph, n, PUNE_TRAFFIC);
    this.fx = { particles: new Particles(this.group, touchy ? 120 : 260), skids: new Skids(this.group, touchy ? 400 : 1000) };
    this.dress();
  }
  dress() { this.model?.dispose(); this.car.setSpec(carSpec(state.car)); this.model = new CarModel(CAR[state.car], CAR[state.car].color); this.group.add(this.model.root); }

  /** At the start of the chosen road, with as much traffic in every version. */
  lineUp() {
    const P = PLACES[state.place], path = W.ROAD[P.road].path, q = path.point(P.s, P.dir * path.hw * 0.45, {});
    this.put(q.x, q.z, P.dir > 0 ? q.h : wrapAngle(q.h + Math.PI), 0);
    this.hint = -1;
    this.traffic.hide(); this.traffic.R = rng(11); this.traffic.look = 0; this.traffic.moving = this.lab.ready; this.traffic.clock = 0;
    for (const c of this.traffic.cars) c.wait = 0;
    this.traffic.update(0, this.car, true); this.traffic.moving = true;
    this.clear(q.x, q.z, 55);
  }
  /** An open road to begin with, so that no version starts behind a bus. */
  clear(x, z, r) { for (const c of this.traffic.cars) if (c.on && Math.hypot(c.x - x, c.z - z) < r) { c.on = false; c.wait = 2; c.mesh.visible = false; } }
  put(x, z, h, v) { this.car.place(x, this.lab.world.height(x, z), z, h, v); this.car.road = {}; this.rig.snap(); this.lost = 0; }
  /** Back on the nearest bit of road. */
  rescue() {
    const P = PLACES[state.place], path = W.ROAD[P.road].path, n = path.project(this.car.x, this.car.z, -1, {}), q = path.point(n.s, P.dir * path.hw * 0.45, {});
    this.put(q.x, q.z, P.dir > 0 ? q.h : wrapAngle(q.h + Math.PI), 4); this.hint = n.i;
    this.clear(q.x, q.z, 12);
  }

  /** The computer at the wheel: the same driver for every version. */
  pilot(c) {
    const { car } = this, P = PLACES[state.place], path = W.ROAD[P.road].path, n = path.project(car.x, car.z, this.hint ?? -1, this.o);
    this.hint = n.i;
    if (!path.closed && (P.dir > 0 ? path.length - n.s : n.s) < 40) { this.lab.lineUp(); return; }
    if (n.dist > path.hw + 7) { if ((this.lost += this.lab.dt) > 2.5) this.rescue(); } else if (car.speed < 0.4) { if ((this.lost += this.lab.dt) > 9) this.rescue(); } else this.lost = 0;
    const s = n.s, look = 6 + Math.abs(car.vf) * 0.62, q = path.point(s + P.dir * look, P.dir * path.hw * 0.45, {});
    let v = P.v;
    for (let d = 4; d < 60; d += 6) { const k = Math.abs(path.K[path.wrapI(Math.round((s + P.dir * d) / path.ds))]); if (k > 0.004) v = Math.min(v, Math.sqrt(5.5 / k + 5 * Math.max(0, d - 6))); }
    c.steer = clamp(-wrapAngle(Math.atan2(q.x - car.x, q.z - car.z) - car.h) * 2.3, -1, 1);
    c.throttle = clamp((v - car.vf) * 0.35 + 0.12, 0, 1); c.brake = clamp((car.vf - v - 1) * 0.3, 0, 0.8); c.handbrake = false;
  }

  /** Brakes for whoever is in front. As the game does it today, or easing off early. */
  mind(i, dt) {
    const { car, V } = this, slow = car.vf < 2;
    if (i.handbrake || car.vf < -0.1 || (i.brake > 0.1 && slow) || (slow && Math.abs(i.steer) > 0.35)) { this.held = 0; return; }
    const hard = car.spec.brake * 5.6, room = this.traffic.ahead(car, hard), over = car.vf - room;
    if (slow) {
      if (room > 1.2 || i.throttle < 0.02) { this.held = 0; return; }
      if ((this.held += dt) > 2.5) return;
      i.throttle = 0; i.brake = car.vf > 0.3 ? 0.5 : 0; return;
    }
    if (V.car) {
      // Settles in behind whoever is in the same lane long before there is anything to brake for.
      const l = this.traffic.leader(car, car.road), v = car.vf, near = l ? Math.max(0, 1.6 + v * 0.7 + (v * (v - l.v)) / 6.2) / Math.max(0.4, l.gap) : 0;
      i.throttle *= 1 - smoothstep(0.7, 1.05, near); i.brake = Math.max(i.brake, clamp((near * near - 1.05) * 0.24, 0, 1));
    }
    if (over < 0.3) return;
    i.throttle = Math.min(i.throttle, over < 1 ? 0.25 : 0); i.brake = Math.max(i.brake, clamp((over - 0.6) / 3.2, 0, 1));
  }

  update(dt, inp) {
    const { car, V, lab } = this, { world } = lab, c = car.input;
    if (inp) Object.assign(c, { steer: inp.steer, throttle: inp.throttle, brake: inp.brake, handbrake: inp.handbrake }); else this.pilot(c);
    const nr = car.road, path = nr?.road && nr.edge < 0.5 ? nr.road.path : null, at = path && path.at(nr.s, this.o), along = path && Math.cos(wrapAngle(car.h - at.h)) < 0 ? -1 : 1, off = path ? wrapAngle(at.h + (along < 0 ? Math.PI : 0) - car.h) : null;
    if (V.car) car.road_ = path && { off, k: at.k * along }; else hands(car, dt, off);
    this.mind(c, dt);
    this.acc += dt;
    while (this.acc >= STEP) { this.acc -= STEP; car.step(STEP, world); }
    if (world.drowned(car)) this.rescue();
    for (const h of this.traffic.update(dt, car)) { const p = clamp01(h.power); this.rig.kick(p); this.fx.particles.sparks(h.x, car.y, h.z, Math.round(4 + p * 12), car.vx, car.vz); if (this.heard) audio.crash(p); }
    for (const h of car.hits || []) if (h.type === 'wall') { this.rig.kick(h.power); if (this.heard) audio.crash(h.power); } else if (h.type === 'land') this.rig.kick(h.power * 0.6);
    car.hits = null;
    world.smashed.length = 0;
  }
  draw(dt, view) {
    const { car } = this;
    car.pose(this.acc / STEP, this.pose);
    this.model.set(car, this.pose);
    carEffects(car, this.model, this.pose, this.fx, 'p', dt);
    this.fx.particles.update(dt, this.lab.engine.h * view.h);
    this.rig.update(car, this.pose, dt, { heightAt: (x, z) => this.lab.world.height(x, z) });
    this.p.set(this.pose.x, this.pose.y, this.pose.z); this.f.set(Math.sin(this.rig.h ?? 0), 0, Math.cos(this.rig.h ?? 0));
    this.engine?.update(car);
  }
  sound(on) { this.heard = on; if (on && !this.engine && audio.ctx) this.engine = audio.engine(car_voice(), true); else if (!on) { this.engine?.stop(); this.engine = null; } }
}
const car_voice = () => CAR[state.car].voice;

class Lab {
  constructor() {
    save.settings.music = 0;
    this.engine = new Stage($('gl'), 'auto');
    const q = this.engine.q; this.engine.q = { ...q, shadow: 1024, veg: Math.min(q.veg, 620), density: 0.7, pr: Math.min(q.pr, 1.6), far: 3200 };
    setClearcoat(!touchy); setDetail('medium');
    this.input = new Input(); this.input.enabled = true;
    this.input.touch = { active: false, state: { steer: 0, throttle: 0, brake: 0, hand: false } };
    this.input.on((a) => { if (a === 'reset') this.lineUp(); else if (a === 'horn') { audio.honk(state.car === 'truck'); for (const c of this.live) c.traffic.hoot(c.car); } else if (a === 'camera') for (const c of this.cells) { c.rig.mode = (c.rig.mode + 1) % 3; c.rig.snap(); } });
    this.out = {}; this.idle = 1e9; this.t = 0;
    this.ui();
    this.load();
  }

  ui() {
    $('views').innerHTML = ['All three', ...VERSIONS.map((v, i) => `${i + 1} ${v.name}`)].map((t, i) => `<button type="button" data-v="${i}">${t}</button>`).join('');
    $('views').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.show(+b.dataset.v); b.blur(); } };
    $('car').innerHTML = [...HIRE, ...ROAM].map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    $('place').innerHTML = Object.entries(PLACES).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('');
    $('car').value = state.car; $('place').value = state.place;
    $('car').onchange = (e) => { state.car = e.target.value; e.target.blur(); for (const c of this.cells) { c.dress(); c.sound(false); } this.lineUp(); };
    $('place').onchange = (e) => { state.place = e.target.value; e.target.blur(); this.lineUp(); };
    $('again').onclick = (e) => { e.target.blur(); this.lineUp(); };
    $('info').onclick = (e) => { e.target.blur(); this.info($('diff').hidden); };
    $('panes').innerHTML = VERSIONS.map((v, i) => `<div class="pane" style="--c:${v.c}"><div class="tag"><b>${i + 1}</b><strong>${v.name}</strong><small>${v.line}</small></div><div class="kmh"><span>0</span><i>km/h</i></div></div>`).join('');
    this.panes = [...document.querySelectorAll('.pane')]; this.kmh = this.panes.map((p) => p.querySelector('span'));
    addEventListener('keydown', (e) => { if (e.target.matches?.('select')) return; const n = { Digit0: 0, Digit1: 1, Digit2: 2, Digit3: 3, Numpad0: 0, Numpad1: 1, Numpad2: 2, Numpad3: 3 }[e.code]; if (n != null) this.show(n); if (e.code === 'Escape') this.info(false); });
    for (const n of ['pointerup', 'keydown']) addEventListener(n, () => { audio.unlock(); this.hear(); });
    document.addEventListener('visibilitychange', () => { audio.mute(document.hidden); this.last = performance.now(); });
    for (const n of ['focus', 'blur']) addEventListener(n, () => { if (this.ready) this.tell(); });
    $('gl').onpointerdown = () => window.focus();
    new ResizeObserver(() => this.layout()).observe($('stage'));
    this.touch(); this.diff();
  }

  touch() {
    const t = this.input.touch.state, on = () => { this.input.touch.active = true; if ($('touch').hidden) { $('touch').hidden = false; document.body.classList.add('has-touch'); this.layout(); } };
    if (touchy) on();
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') on(); });
    for (const b of document.querySelectorAll('.pedals button')) {
      const k = b.dataset.k, set = (v) => { b.classList.toggle('on', v); t[k] = k === 'hand' ? v : v ? 1 : 0; };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic */ } set(true); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => set(false));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    const z = $('slide'), knob = z.querySelector('i'); let id = null, x0 = 0;
    const span = () => clamp(innerWidth * 0.14, 46, 100);
    z.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; x0 = e.clientX; try { z.setPointerCapture(id); } catch { /* synthetic */ } const r = z.getBoundingClientRect(); knob.style.top = `${e.clientY - r.top}px`; knob.style.left = `${e.clientX - r.left}px`; z.classList.add('on'); });
    z.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const s = span(); let d = e.clientX - x0;
      if (Math.abs(d) > s) { x0 = e.clientX - Math.sign(d) * s; d = Math.sign(d) * s; }
      const u = d / s, a = Math.abs(u); t.steer = a < 0.05 ? 0 : Math.sign(u) * Math.pow((a - 0.05) / 0.95, 1.25);
      knob.style.left = `${e.clientX - z.getBoundingClientRect().left}px`;
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; t.steer = 0; z.classList.remove('on'); } });
  }

  diff() {
    const bars = (l, unit, max) => `<div class="bars">${l.map((n, i) => `<span>${i + 1} ${VERSIONS[i].name}</span><u style="width:${Math.max(1, (n / max) * 100)}%;--c:${VERSIONS[i].c}"></u><em>${n} ${unit}</em>`).join('')}</div>`;
    $('diff').innerHTML = `<h2>What is different</h2>
      <h3 style="--c:${VERSIONS[0].c}"><i>1</i>Now</h3><p>Your car switches between gripping and drifting, and the pull drops out for a moment at every gear change. Traffic drives at full speed until it has to brake hard, and turns corners by cutting across.</p>
      <h3 style="--c:${VERSIONS[1].c}"><i>2</i>Glide</h3><p>Steering, gas and brake each ease in and out. The car follows a round curve, keeps its speed when you let go, and takes gentle bends with the road. Other drivers run on one unbroken line through each junction, slow down early and lean as they turn.</p>
      <h3 style="--c:${VERSIONS[2].c}"><i>3</i>Swing</h3><p>Everything in Glide, with weight. The tail sways out in a bend under gas and swings back by itself, one bend leads into the next, and you get a push as it straightens. Traffic moves over to let you through.</p>
      <h2 style="margin-top:28px">Measured</h2>
      <p>Seconds of hard braking by each traffic vehicle, per minute of driving</p>${bars(MEASURED.brake, 's', Math.max(...MEASURED.brake))}
      <p>The sharpest jolt your taxi gives in a left, right, left bend at 50 km/h and up</p>${bars(MEASURED.jolt, 'm/s³', Math.max(...MEASURED.jolt))}
      <p class="note">Traffic: 54 vehicles in the city for 30 seconds, two runs each. Lower is smoother. The price of softer brakes: from 50 km/h your taxi needs ${MEASURED.stop[1]} m to stop in 2 and ${MEASURED.stop[2]} m in 3, against ${MEASURED.stop[0]} m now. Left out on this page: people in the street, jobs and money. A mix is possible too, such as your car from 3 with the traffic from 2.</p>
      <button type="button">Back to driving</button>`;
    $('diff').querySelector('button').onclick = () => this.info(false);
  }
  info(on) { $('diff').hidden = !on; $('info').setAttribute('aria-expanded', on); }

  async load() {
    const bar = document.querySelector('#load i'), txt = document.querySelector('#load p'), rest = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); });
    await rest();
    this.world = new World(this.engine);
    for (const [label, f] of this.world.build()) { txt.textContent = label; bar.style.width = `${f * 85}%`; await rest(); }
    this.world.sky.apply();
    this.graph = new RoadGraph(W.roads); this.graph.uturn = 150; this.world._junctions(this.graph);
    this.cells = [];
    for (let i = 0; i < 3; i++) { txt.textContent = 'Sending out the traffic'; bar.style.width = `${88 + i * 4}%`; await rest(); this.cells.push(new Cell(this, i)); }
    this.lineUp(); buildNext(true);
    this.ready = true;
    $('load').remove();
    window.focus(); this.show(state.view);
    this.last = performance.now();
    requestAnimationFrame((n) => this.frame(n));
  }

  get live() { return state.view ? [this.cells[state.view - 1]] : this.cells; }
  lineUp() { for (const c of this.cells) c.lineUp(); }
  hear() { if (this.cells) this.cells.forEach((c, i) => c.sound(state.view === i + 1)); }

  /** 0 shows all three, 1 to 3 only that one. Changing over in the middle of a drive keeps place and speed. */
  show(v) {
    if (!this.cells) { state.view = v; return; }
    const was = state.view; state.view = v;
    if (was && v && was !== v) {
      const a = this.cells[was - 1].car, b = this.cells[v - 1];
      b.put(a.x, a.z, a.h, Math.max(0, a.vf)); b.hint = -1; b.traffic.hide(); b.traffic.look = 0; for (const c of b.traffic.cars) c.wait = 0;
      b.traffic.update(0, b.car, true);
    } else if (was && !v) this.lineUp();
    for (const b of $('views').children) b.setAttribute('aria-pressed', +b.dataset.v === v);
    this.layout(); this.hear(); this.tell();
  }
  tell() {
    const say = $('say'), auto = this.idle > 3.5, key = document.hasFocus() ? 'Press an arrow key' : 'Click here, then press an arrow key';
    say.innerHTML = !auto ? '' : this.input.touch.active ? (state.view ? 'Hold Gas to take the wheel' : 'Computer is driving. Hold Gas to take over') : state.view ? `${key} to take the wheel. <kbd>Space</kbd> drifts, <kbd>H</kbd> is the horn` : `The computer is driving. ${key} to drive all three, or <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> for one at a time`;
    say.classList.toggle('off', !auto);
  }

  /** Columns on a wide screen, rows on a tall one. */
  layout() {
    this.engine.resize();
    const { w, h } = this.engine, solo = state.view - 1, wide = w > h * 1.05, strip = solo < 0 && !wide && !$('touch').hidden ? 96 : 0, f = 1 - strip / h;
    $('stage').classList.toggle('strip', strip > 0); $('stage').style.setProperty('--strip', `${strip}px`);
    this.rects = VERSIONS.map((_, i) => (solo >= 0 ? (i === solo ? { x: 0, y: 0, w: 1, h: 1 } : null) : wide ? { x: i / 3, y: 0, w: 1 / 3, h: 1 } : { x: 0, y: (i / 3) * f, w: 1, h: f / 3 }));
    this.panes?.forEach((p, i) => { const r = this.rects[i]; p.hidden = !r; if (r) Object.assign(p.style, { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`, borderRightWidth: solo < 0 && wide && i < 2 ? '3px' : 0, borderBottomWidth: solo < 0 && !wide && i < 2 ? '3px' : 0 }); });
  }

  frame(now) {
    requestAnimationFrame((n) => this.frame(n));
    const ms = now - this.last, dt = (this.dt = clamp(ms / 1000, 0, 0.05)); this.last = now;
    if (document.hidden || !dt) return;
    this.t += dt;
    this.input.poll();
    const i = this.input.read(this.out), busy = i.steer || i.throttle || i.brake || i.handbrake, was = this.idle > 3.5;
    // After a few quiet seconds the computer takes over again. Alone in a car, it waits until the car has stopped.
    this.idle = busy ? 0 : state.view && this.idle < 1e8 && this.live[0].car.speed > 0.5 ? Math.min(this.idle, 3) : this.idle + dt;
    if (was !== this.idle > 3.5) this.tell();
    for (const c of this.live) c.update(dt, this.idle > 3.5 ? null : i);
    buildNext();
    const views = this.live.map((c) => {
      const r = this.rects[c.i]; c.draw(dt, r);
      return { scene: this.world.scene, camera: c.rig.cam, ...r, before: () => { for (const q of this.cells) q.group.visible = q === c; this.world.update(c === this.live[0] ? dt : 0, this.t, c.rig.cam.position); this.world.sky.follow(c.p, c.f); } };
    });
    this.engine.render(views);
    this.engine.adapt(ms);
    if ((this.n = (this.n || 0) + 1) % 5 === 0) for (const c of this.live) this.kmh[c.i].textContent = Math.round(c.car.speed * 3.6);
  }
}

// From lab/measure.mjs. Traffic: the mean of seeds 5 and 8.
const MEASURED = { brake: [1.9, 0.25, 0.25], jolt: [410, 78, 114], stop: [7.3, 9.2, 9.3] };
// A new version of the page opens on the same car, road and view.
const hot = window.claude?.hot, start = (d) => { if (CAR[d?.car] && PLACES[d.place]) Object.assign(state, { view: clamp(d.view | 0, 0, 3), car: d.car, place: d.place }); window.lab = new Lab(); };
hot?.snapshot?.(() => state);
if (hot?.ready) hot.ready(start); else start(hot?.data);
