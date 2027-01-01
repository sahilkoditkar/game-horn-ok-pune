// The vehicle the player is driving: model, camera, sound, effects.
import * as THREE from 'three';
import { CarModel } from './carmodel.js';
import { CameraRig, CAMERAS } from './camera.js';
import { carEffects } from './fx.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { G } from './car.js';
import { clamp } from './util.js';

/** Sideways on purpose: no help then, it would only end the fun. */
const drifting = (car) => car.slide > 0.5 && Math.abs(car.slip) > 0.2;

/**
 * Brake assist: looks along the road and lifts or brakes in time for the next bend.
 * dir is +1 or -1, whichever way the car follows the road.
 */
function brakeAssist(car, inp, path, s, dir = 1) {
  const v = car.vf;
  if (v < 12 || inp.handbrake || drifting(car)) return;
  const a = car.spec.brake * G * 0.62;
  let over = 0;
  for (let d = 4; d < Math.min(260, v * 3.4); d += 8) {
    const t = s + dir * d;
    if (!path.closed && (t < 0 || t > path.length)) break;
    const k = Math.abs(path.K[path.wrapI(Math.round(t / path.ds))]);
    if (k < 0.0012) continue;
    const vc = Math.sqrt(car.latLimit(v) / k) * 0.97;
    over = Math.max(over, v - Math.sqrt(vc * vc + 2 * a * Math.max(0, d - 6)));
  }
  if (over > 0) { inp.throttle = Math.min(inp.throttle, over > 1.2 ? 0 : 0.35); inp.brake = Math.max(inp.brake, clamp((over - 0.8) / 4.5, 0, 0.95)); }
}

const ROUGH = { cobble: 0.16, dirt: 0.12, hardsand: 0.1, grass: 0.18, sand: 0.18 };

export class PlayerView {
  constructor(app, scene, car, { color }) {
    this.app = app; this.car = car; this.scene = scene;
    this.dress(color);
    this.rig = new CameraRig(save.settings.camera);
    this.pose = {};
    this.input = {};
    this.f = new THREE.Vector3(); this.p = new THREE.Vector3();
    car.pose(1, this.pose);
  }

  dress(color) {
    this.model?.dispose();
    this.model = new CarModel(this.car.spec.car, color);
    this.scene.add(this.model.root);
  }

  sound(on) {
    if (on && !this.engine) this.engine = audio.engine(this.car.spec.car.voice, true);
    else if (!on) { this.engine?.stop(); this.engine = null; }
  }

  nextCamera(hud) {
    this.rig.mode = (this.rig.mode + 1) % 3;
    this.rig.snap();
    save.settings.camera = this.rig.mode;
    save.commitSettings();
    hud?.toast(CAMERAS[this.rig.mode] + ' camera');
  }

  /** Copies the controls into the car. */
  control(path, s, dir) {
    const i = this.app.input.read(this.input), c = this.car.input;
    c.steer = i.steer; c.throttle = i.throttle; c.brake = i.brake; c.handbrake = i.handbrake;
    this._cruise(c);
    const on = save.settings.assist ?? this.app.touchy;
    if (on && path) brakeAssist(this.car, c, path, s, dir);
    this._unstick(c);
  }

  /** Automatic acceleration holds the speed set on the lever, and gets there gently. */
  _cruise(c) {
    const { car } = this, t = this.app.touch;
    if (!t?.active || !save.settings.autoGas || this.app.input.keys.size || c.brake > 0.05) return;
    const want = t.cruise / 3.6, err = want - car.vf;
    if (want < 0.5) { c.throttle = 0; c.brake = car.vf > 0.4 ? 0.4 : 0; return; }
    if (t.cruise >= t.top) return; // all the way up: everything it has
    c.throttle = clamp(0.16 + err * 0.3, 0, (car.spec.car.id === 'truck' ? 0.5 : 0.26) + want / 42);
    if (c.handbrake || drifting(car)) { c.throttle = Math.max(c.throttle, 0.7); c.brake = 0; return; }
    c.brake = err < -1.2 ? clamp((-err - 1.2) * 0.07, 0, 0.42) : 0;
  }

  /** With automatic throttle nobody lets go of the gas, so back out of whatever the nose is stuck in. */
  _unstick(c) {
    const { car } = this;
    if (!this.app.touchy || !save.settings.autoGas) return;
    if (!this.backing && car.blocked > 0.6) this.backing = 95;
    if (!this.backing) return;
    this.backing--;
    c.throttle = 0; c.brake = 1; c.handbrake = false; c.steer = -c.steer;
  }

  /** Handles bumps, landings and gear changes since the last frame. */
  events(fx) {
    const { car } = this;
    this._feel();
    if (!car.hits) return;
    for (const h of car.hits) {
      if (h.type === 'wall') { audio.crash(h.power); this.rig.kick(h.power); this.app.input.rumble(h.power, 160); fx.particles.sparks(h.x, car.y, h.z, Math.round(4 + h.power * 14), car.vx, car.vz); } else if (h.type === 'land') { audio.land(h.power); this.rig.kick(h.power * 0.6); this.app.input.rumble(h.power * 0.7, 120); } else if (h.type === 'shift' && this.engine) { audio.shift(clamp(car.input.throttle, 0, 1)); this.app.input.rumble(0.12, 40); }
    }
    car.hits = null;
  }

  /** What the road is doing, through the pad: kerbs, setts, loose ground and sliding tyres. */
  _feel() {
    const { car } = this, now = performance.now();
    if (now < (this.nextFeel || 0) || car.gap > 0 || car.speed < 5) return;
    const slide = clamp((Math.abs(car.slip) - 0.14) * 0.9, 0, 0.3), f = clamp(car.speed / 30, 0.3, 1);
    const p = Math.max(slide, car.surface === 'kerb' ? 0.4 : ROUGH[car.surface] ? ROUGH[car.surface] * f : 0);
    if (p < 0.05 || (this.app.touch.active && p < 0.2)) return;
    this.nextFeel = now + 110;
    this.app.input.rumble(p, 100);
  }

  draw(alpha, dt, fx, opts) {
    const { car } = this;
    car.pose(alpha, this.pose);
    this.model.set(car, this.pose);
    carEffects(car, this.model, this.pose, fx, 'p', dt);
    this.model.body.visible = this.rig.mode !== 2 || !!this.rig.orbit;
    this.rig.update(car, this.pose, dt, { back: this.input.back, ...opts });
    this.engine?.update(car);
    this.p.set(this.pose.x, this.pose.y, this.pose.z);
    this.f.set(Math.sin(this.rig.h ?? this.pose.h), 0, Math.cos(this.rig.h ?? this.pose.h));
  }
}
