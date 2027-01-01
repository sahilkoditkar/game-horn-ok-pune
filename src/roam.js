// Roam OK: taxis and trucks standing by the road, free for the player to take, and the player's own car.
import * as THREE from 'three';
import * as W from './worlddef.js';
import { STOPS } from './jobs.js';
import { CAR } from './data.js';
import { pinTexture } from './world.js';
import { CarModel, bakedCar } from './carmodel.js';
import { hireTruck } from './vehicles.js';
import { clayMat, LEVELS, NEAR } from './clay.js';

/** May the player change over to one of them, and so start a shift in the middle of a drive? Off: the three ways to play stay apart, and these only belong to the street. */
export const SWAP = false;

/** What stands there, what it is for, and what it takes to get in. */
export const FREE = {
  people: { car: 'taxi', icon: 'taxi', color: '#f6f7f8', name: 'Free taxi', get: 'Drive this taxi', mode: 'People OK' },
  cargo: { car: 'truck', icon: 'truck', color: '#ff922b', name: 'Free truck', get: 'Drive this truck', mode: 'Cargo OK' },
};
const TRY = [34, -38, 42, -46, 28, -30, 52, -56, 62, -66]; // metres along the road from a stop

/** A spot for `car` half on the kerb, clear of everything, at one of the distances in `tries` from { road, s }. Or null. */
function spot(world, stop, car, tries = TRY) {
  const road = W.ROAD[stop.road], p = road.path, half = car.len / 2;
  for (const d of tries) {
    const s = stop.s + d;
    if (s < half + 8 || s > p.length - half - 8 || Math.abs(p.K[p.wrapI(Math.round(s / p.ds))]) > 0.012) continue;
    const q = p.point(s, p.hw + 0.35, {}), S = Math.sin(q.h), C = Math.cos(q.h);
    const clear = [-half, -half / 2, 0, half / 2, half].every((f) => {
      const x = q.x + S * f, z = q.z + C * f, n = W.index.near(x, z);
      if (n.road && n.road !== road) return false;
      if (W.waterAt(x, z, {}).edge < 6) return false;
      return !(world.col.at(x, z) || []).some((c) => {
        if (c.gone) return false;
        if (!c.box) return Math.hypot(c.x - x, c.z - z) < c.r + car.wid / 2 + 0.3;
        const b = c.box, dx = x - b.x, dz = z - b.z, k = Math.cos(b.h), t = Math.sin(b.h);
        return Math.abs(dx * k - dz * t) < b.hx + car.wid / 2 + 0.2 && Math.abs(dx * t + dz * k) < b.hz + car.wid / 2 + 0.2;
      });
    });
    // Nor in the mouth of a side street.
    if (!clear || W.roads.some((r) => r !== road && r.path.X.some((X, i) => Math.hypot(X - q.x, r.path.Z[i] - q.z) < r.path.hw + half + 5))) continue;
    return { x: q.x, z: q.z, h: q.h, road: stop.road, s };
  }
  return null;
}

const shapes = {};
/** A whole vehicle for looking at, in three levels of detail. */
function parked(kind) {
  const l = new THREE.LOD(), car = CAR[FREE[kind].car];
  const geo = (shapes[kind] ||= LEVELS.map((q) => (kind === 'cargo' ? hireTruck(q, car.color) : bakedCar(car, car.color, q))));
  geo.forEach((g, k) => { const m = new THREE.Mesh(g, clayMat()); m.castShadow = k < 2; l.addLevel(m, k ? NEAR.cars[k - 1] : 0); });
  return l;
}

export class Stands {
  constructor(world) {
    this.world = world;
    this.list = []; this.own = null;
    STOPS.forEach((stop, i) => {
      // Taxis and trucks take turns, so there is always one of each not far away.
      const kind = i % 2 ? 'cargo' : 'people', f = FREE[kind], at = spot(world, stop, CAR[f.car]);
      if (!at) return;
      const v = { ...at, ...f, kind, stop, id: 'free-' + stop.id, pin: this._pin(f.icon, f.color, at), m: parked(kind) };
      v.m.position.set(at.x, world.height(at.x, at.z), at.z); v.m.rotation.y = at.h;
      world.scene.add(v.m);
      v.col = this._block(at, CAR[f.car]);
      this.list.push(v);
    });
  }
  _block(at, car) { const c = { x: at.x, z: at.z, box: { x: at.x, z: at.z, hx: car.wid / 2, hz: car.len / 2, h: at.h } }; this.world.col.add(c, car.len); return c; }
  _pin(icon, color, at) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTexture(icon, color), transparent: true, depthWrite: false }));
    s.position.set(at.x, this.world.height(at.x, at.z) + 4, at.z); s.visible = false; s.renderOrder = 5;
    this.world.scene.add(s); return s;
  }

  /** Somebody drives this one away; the others are all back where they belong. */
  take(v) { for (const q of this.list) { q.out = q === v; q.m.visible = !q.out; q.col.gone = q.out; } }

  /** Leaves the player's own car at the kerb near v: further on, out of the traffic and out of the camera. */
  leave(id, color, v) {
    this.fetch();
    const at = spot(this.world, v, CAR[id], [14, 17, 21, 26, 32, -17, -22, -28, -36, 40, 50]) || { x: v.x + Math.sin(v.h) * 12, z: v.z + Math.cos(v.h) * 12, h: v.h };
    const m = new CarModel(CAR[id], color), y = this.world.height(at.x, at.z);
    m.root.position.set(at.x, y, at.z); m.tilt.rotation.y = at.h;
    this.world.scene.add(m.root);
    this.own = { x: at.x, z: at.z, h: at.h, id: 'own', own: true, icon: 'car', color: '#4dd4ac', name: 'My car', get: 'Back to my car', mode: 'Roam OK', model: m, pin: this._pin('car', '#4dd4ac', at), col: this._block(at, CAR[id]) };
    return this.own;
  }
  /** Gets back into it. */
  fetch() {
    const o = this.own; if (!o) return;
    o.model.dispose(); o.pin.removeFromParent(); o.pin.material.dispose(); o.col.gone = true;
    this.own = null;
  }

  /** What the player could get into from here. roam: free vehicles too, not only their own. */
  near(car, roam, r = 30) {
    if (!SWAP) return null;
    let b = null, bd = r;
    for (const v of roam ? this.list : this.own ? [this.own] : []) { const d = Math.hypot(v.x - car.x, v.z - car.z); if (!v.out && d < bd) { bd = d; b = v; } }
    return b && { v: b, d: bd };
  }
  /** Pins show what can be taken, from a good way off. */
  update(t, cam, roam) {
    for (const v of [...this.list, ...(this.own ? [this.own] : [])]) {
      const d = Math.hypot(v.x - cam.x, v.z - cam.z), on = SWAP && (v.own || (roam && !v.out)) && d < 260;
      v.pin.visible = on;
      if (!on) continue;
      v.pin.position.y = this.world.height(v.x, v.z) + (v.kind === 'cargo' ? 5 : 3.6) + d * 0.01 + Math.sin(t * 2.4) * 0.12;
      v.pin.scale.set(1.9, 2.4, 1).multiplyScalar(Math.min(4, Math.max(1, d / 28)));
    }
  }
  get places() { return (SWAP ? this.list : []).filter((v) => !v.out).map((v) => this.place(v)); }
  place(v) { return { ...v, type: v.icon, name: v.own ? v.name : `${v.name}, ${v.stop.name}`, sub: v.own ? 'Stop beside it to get back in' : `Stop beside it to start ${v.mode}`, label: true, free: v, pin: undefined }; }
}
