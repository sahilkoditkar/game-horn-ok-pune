// The other drivers: autos and trucks that really do the jobs the player does not have.
import * as W from './worlddef.js';
import { STOP } from './jobs.js';
import { BED, PUNE_TRAFFIC, hireTruck } from './vehicles.js';
import { cargoMesh } from './figures.js';
import { atHand } from './loads.js';
import { lerp } from './util.js';

const box = (id) => PUNE_TRAFFIC.find((k) => k.box === id), SHOW = 125, HIDE = 175; // metres
/** Empty, and with somebody in the back. */
const AUTO = [box('rickshaw0'), box('rickshaw2'), box('rickshaw1')];
const TRUCKS = ['#f2a900', '#1c7ed6', '#e03131'].map((c, i) => ({ box: 'hiretruck' + i, make: (q) => hireTruck(q, c), len: 6.1, wid: 2.1, mass: 3900, v: 0.86 }));
// Metres from the middle of a stop: clear of the player's ring, and of the camera behind it.
const SLOTS = [14, -20, 17.5, -23], away = (slot) => (slot > 0 ? -20 : 14);

export class Others {
  /**
   * @param host puts people on the pavement: stand(stop, look, i, opt, along), party(stop, job, wave, along)
   * @param size how many drive for the player's own trade, and how many for the other
   */
  constructor(scene, graph, traffic, host, size) {
    Object.assign(this, { scene, graph, traffic, host, size });
    this.cars = traffic.hire(size[0] + size[1]);
    this.jobs = []; this.gone = []; this.slow = 0;
  }

  /** A new shift: the first `count` jobs are the ones on the board, the rest only keep the streets busy. */
  start(jobs, count, player, main) {
    this.clear();
    const at = {};
    this.count = count; this.done = 0;
    this.jobs = jobs.map((job, i) => ({ job, st: 'wait', board: i < count, slot: SLOTS[(at[job.from] = (at[job.from] ?? -1) + 1) % 4], trips: 0, folk: null, rest: 0 }));
    // More of whatever the player drives.
    const a = main === 'people' ? this.size[0] : this.size[1];
    this.cars.forEach((c, i) => {
      c.does = i < a ? 'people' : 'cargo'; c.van = TRUCKS[i % 3]; c.duty = null; c.pause = 0;
      const j = i % 2 === 0 && this.jobs.find((q) => q.st === 'wait' && q.job.kind === c.does);
      // Half of them are already on their way with somebody.
      if (j && this._midway(c, j, player)) return;
      this._spot(c, player);
    });
  }
  clear() {
    for (const j of this.jobs) this._pack(j);
    for (const g of this.gone) g.m.removeFromParent();
    this.gone = []; this.jobs = [];
    for (const c of this.cars) { this._unload(c); c.duty = null; c.on = false; c.mesh.visible = false; }
  }

  _look(c, full) { return c.does === 'cargo' ? c.van : AUTO[full ? 1 + (c.duty?.j.job.looks?.length > 1 ? 1 : 0) : 0]; }
  _spot(c, player) {
    const l = this.traffic.spots;
    for (let n = 0; n < 40; n++) { const [e, s, x, z] = l[Math.floor(Math.random() * l.length)], d = Math.hypot(x - player.x, z - player.z); if (d > 70 && (d < 700 || n > 25)) { this.traffic.put(c, this._look(c, false), e, s, Math.random() < 0.5 ? 1 : -1); return; } }
  }
  /** Where a vehicle has to stop for a place; `slot` metres along from its middle. */
  _goal(id, slot) { const p = STOP[id], side = p.side ?? 1, q = this.graph.locate(W.ROAD[p.road], p.s + slot * side); return q && { ...q, side }; }
  _way(c, from, goal, h) { const r = goal && this.graph.route(from, goal, h); return r?.legs.length ? r.legs : null; }

  _midway(c, j, player) {
    const a = this._goal(j.job.from, j.slot), b = this._goal(j.job.to, away(j.slot)), legs = a && this._way(c, a, b, null);
    if (!legs) return false;
    let left = legs.reduce((n, g) => n + Math.abs(g.b - g.a), 0) * (0.1 + Math.random() * 0.5), i = 0;
    while (i < legs.length - 1 && left > Math.abs(legs[i].b - legs[i].a)) left -= Math.abs(legs[i].b - legs[i].a), i++;
    const g = legs[i], s = g.a + g.dir * Math.min(left, Math.abs(g.b - g.a)), p = g.edge.road.path.at(s, {});
    if (Math.hypot(p.x - player.x, p.z - player.z) < 45) return false;
    c.duty = { j, full: true, plan: legs.slice(i + 1), goal: b };
    this.traffic.put(c, this._look(c, true), g.edge, s, g.dir);
    j.st = 'ride';
    return true;
  }

  /** Off to a customer, or with them to where they want to be. */
  _send(c, j, full) {
    const goal = this._goal(full ? j.job.to : j.job.from, full ? away(j.slot) : j.slot), legs = this._way(c, { edge: c.edge, s: Math.min(c.edge.s1, Math.max(c.edge.s0, c.s)) }, goal, c.h);
    if (!legs) return false;
    c.duty = { j, full, plan: legs.slice(1), goal }; c.next = null;
    if (legs[0].edge === c.edge) c.dir = legs[0].dir;
    j.st = full ? 'ride' : 'called';
    return true;
  }
  _next(c) {
    let b = null, bd = Infinity;
    for (const j of this.jobs) {
      if (j.st !== 'wait' || j.job.kind !== c.does) continue;
      const p = STOP[j.job.from], d = Math.hypot(p.x - c.x, p.z - c.z) + (j.trips ? 900 : 0) + Math.random() * 260;
      if (d < bd) { bd = d; b = j; }
    }
    if (b && this._send(c, b, false)) return;
    c.pause = 2 + Math.random() * 3;
  }

  // --- what can be seen ---------------------------------------------------------------------------------------
  /** Puts the customer or the goods on the pavement. */
  _unpack(j) {
    const stop = STOP[j.job.from], h = this.host;
    if (j.job.person) { j.folk = h.party(stop, j.job, true, j.slot); return; }
    j.folk = [h.stand(stop, j.job.giver[1], j.job.giver[2], { wave: true }, j.slot - 1), this._heap(j.job.cargo, stop, j.slot + 1.4)];
  }
  _heap(kind, stop, along) {
    const m = cargoMesh(kind), s = Math.sin(stop.h), k = Math.cos(stop.h), out = 0.8, x = stop.wx + s * along + k * out, z = stop.wz + k * along - s * out;
    m.scale.setScalar(0.62); m.position.set(x, this.host.height(x, z), z); m.rotation.y = stop.h + Math.PI / 2;
    this.scene.add(m); return m;
  }
  /** Makes the goods the player is likely to see next, nearest first, for up to ms: for while the screen is dark or the player stands still. */
  prepare(player, ms = 0) {
    const t = performance.now(), l = [], put = (kind, x, z) => { const d = Math.hypot(x - player.x, z - player.z); if (kind && d < 600 && !atHand(kind)) l.push([d, kind]); };
    for (const j of this.jobs) if (!j.job.person && (j.st === 'wait' || j.st === 'called')) put(j.job.cargo, STOP[j.job.from].x, STOP[j.job.from].z);
    for (const c of this.cars) if (c.on && c.duty?.full) put(c.duty.j.job.cargo, c.x, c.z);
    for (const [, kind] of l.sort((a, b) => a[0] - b[0])) { if (!atHand(kind)) cargoMesh(kind); if (performance.now() - t > ms) return; }
  }
  _pack(j) { j.folk?.forEach((m) => m.removeFromParent()); j.folk = null; }
  _load(c) { const m = (c.goods = cargoMesh(c.duty.j.job.cargo)); m.position.set(0, BED.y, BED.z); c.mesh.add(m); }
  _unload(c) { c.goods?.removeFromParent(); c.goods = null; }

  /** @returns news worth telling: {job, full} when a customer near the player got in */
  update(dt, player) {
    let news = null;
    for (const c of this.cars) {
      const d = c.duty, near = c.on ? Math.hypot(c.x - player.x, c.z - player.z) : Infinity;
      if (!d) { if ((c.pause -= dt) < 0) { if (!c.on) this._spot(c, player); this._next(c); } continue; }
      const { j } = d;
      if (c.does === 'cargo' && d.full && !d.t) { if (!c.goods && near < SHOW) this._load(c); else if (c.goods && near > HIDE) this._unload(c); }
      if (!d.at) continue;
      const T = c.does === 'cargo' ? 3.6 : 2.6;
      if (!d.t) {
        d.t = 0;
        if (d.full) this._arrive(c, j, near);
        else j.folk?.forEach((m) => { m.from = m.position.clone(); });
      }
      d.t += dt;
      if (!d.full && j.folk) {
        // In they get, one behind the other; goods go up and over the side.
        j.folk.forEach((m, i) => {
          const goods = c.does === 'cargo' && i === 1, u = Math.min(1, Math.max(0, (d.t - 0.4 - (goods ? 0.4 : i * 0.35)) / 1.5)), stay = c.does === 'cargo' && !goods, s = Math.sin(c.h), k = Math.cos(c.h), b = goods ? BED.z : -0.6;
          if (stay || !m.from) return;
          m.position.set(lerp(m.from.x, c.x + s * b, u), lerp(m.from.y, c.y + (goods ? BED.y : 0.15), u) + (goods ? Math.sin(u * 3.14) * 1.5 : Math.abs(Math.sin(u * 14)) * 0.05), lerp(m.from.z, c.z + k * b, u));
          if (goods) { m.scale.setScalar(0.62 + 0.38 * u); m.rotation.y = lerp(m.rotation.y, c.h, u > 0 ? 0.06 : 0); } else if (u > 0) m.rotation.y = Math.atan2(c.x - m.from.x, c.z - m.from.z);
          m.visible = u < 1;
        });
      }
      if (d.t < T) continue;
      if (!d.full) {
        this._pack(j);
        if (near < 45) news = j.job;
        c.duty.full = true; this.traffic.dress(c, this._look(c, true));
        if (near < SHOW && c.does === 'cargo') this._load(c);
        if (!this._send(c, j, true)) { c.duty = null; j.st = 'wait'; }
      } else {
        if (j.board && !j.trips) this.done++;
        // Later on they will want to go home again.
        j.trips++; j.rest = 25 + Math.random() * 40; j.st = 'done';
        j.job = { ...j.job, from: j.job.to, to: j.job.from };
        c.duty = null; c.pause = 0.5;
      }
    }
    for (const g of this.gone) { g.t -= dt; if (g.t < 0) g.m.removeFromParent(); }
    this.gone = this.gone.filter((g) => g.t >= 0);
    // One thing at a time is made or put away, so nobody feels it.
    if ((this.slow -= dt) > 0) return news;
    this.slow = 0.12;
    let made = false;
    for (const j of this.jobs) {
      if (j.st === 'done' && (j.rest -= 0.12) < 0) j.st = 'wait';
      if (j.st !== 'wait' && j.st !== 'called') continue;
      const p = STOP[j.job.from], d = Math.hypot(p.x - player.x, p.z - player.z);
      if (j.folk && d > HIDE) this._pack(j); else if (!j.folk && d < SHOW && !made) { this._unpack(j); made = true; }
    }
    return news;
  }

  /** Out they get, and stand about for a moment. */
  _arrive(c, j, near) {
    this._unload(c);
    this.traffic.dress(c, this._look(c, false));
    if (near > SHOW) return;
    const stop = STOP[j.job.to], h = this.host, at = away(j.slot), l = j.job.person ? h.party(stop, j.job, true, at) : [h.stand(stop, 'kurta', 1, { wave: true }, at - 1), this._heap(j.job.cargo, stop, at + 1.4)];
    for (const m of l) this.gone.push({ m, t: 14 });
  }
}
