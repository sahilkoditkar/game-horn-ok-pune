// Ties everything together: the frame loop, and moving between menus and the streets.
import { Engine, isTouch } from './engine.js';
import { Input } from './input.js';
import { TouchControls } from './touch.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { UI } from './ui.js';
import { Showroom } from './showroom.js';
import { HireMode, rupees } from './hire.js';
import { MapScreen } from './map.js';
import { starRow } from './hud.js';
import { setClearcoat } from './carmodel.js';

const $ = (id) => document.getElementById(id);
const nextFrame = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); });

class App {
  constructor() {
    this.touchy = isTouch();
    this.canFull = !!document.documentElement.requestFullscreen && !navigator.standalone;
    this.audio = audio;
    this.engine = new Engine($('gl'), save.settings.quality);
    setClearcoat(this.engine.level !== 'low');
    this.input = new Input();
    this.hudRoot = $('hud');
    this.touch = new TouchControls($('touch'), this.input);
    this.ui = new UI(this, $('ui'));
    this.room = new Showroom(this.engine);
    this.mode = null; this.world = null; this.map = null;
    this.isPaused = false; this.showRoom = true; this.busy = false;
    this.frameDt = 0; this.t = 0; this.last = performance.now();
    document.body.classList.toggle('is-touch', this.touchy);

    this.input.on((name) => this._action(name));
    addEventListener('resize', () => this._resize());
    addEventListener('orientationchange', () => setTimeout(() => this._resize(), 250));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.driving) this.pause(); audio.mute(true); } else { audio.mute(false); audio.unlock(); this.last = performance.now(); } });
    const wake = () => {
      audio.unlock();
      if (!this.woke) {
        this.woke = true;
        if (this.touchy) { this.fullscreen(false); if (save.settings.touch === 'tilt') TouchControls.askTilt(); }
      }
    };
    for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, wake);
    this._resize();
    audio.music('menu');
    this.ui.main();
    requestAnimationFrame((n) => this._frame(n));
  }

  get driving() { return !!this.mode && !this.isPaused && !this.busy && !this.ui.open_ && !this.map; }

  // --- frame loop ------------------------------------------------------------------------------------
  _frame(now) {
    requestAnimationFrame((n) => this._frame(n));
    const ms = now - this.last, dt = Math.min(0.1, Math.max(0, ms / 1000));
    this.last = now;
    if (this.busy || document.hidden) return;
    this.t += dt;
    this.frameDt = dt;
    this.input.poll();
    this.input.enabled = this.driving;
    if (this.showRoom) {
      this.room.update(dt, this.t);
      this.engine.render(this.room.views());
      return;
    }
    if (this.map) { this.map.draw(); return; }
    if (!this.mode) return;
    if (this.driving && !this.upright) {
      this.mode.update(dt);
      if (this.showRoom || this.busy || !this.mode) return;
      this.engine.adapt(ms);
      this.dirty = 2;
    }
    // A paused picture only needs drawing once.
    if (this.dirty > 0) { this.dirty--; this.engine.render(this.mode.views(this.t)); }
  }

  _resize() {
    this.engine.resize();
    // On a phone, driving needs landscape.
    this.upright = this.touchy && innerHeight > innerWidth;
    document.body.classList.toggle('upright', this.upright);
    if (this.upright) { audio.quiet(); this.touch.active && this.touch.release(); } else if (this.touch.active) this.touch.show();
    this.mode?.resize?.();
    this.map?.resize();
    this.dirty = 2;
  }

  _action(name) {
    if (this.busy || this.upright) return;
    if (this.map) { this.map.nav(name); return; }
    if (this.ui.open_) { if (name.startsWith('nav-') || name === 'pause') this.ui.nav(name); return; }
    if (name === 'music') { const s = save.settings; s.music = s.music ? 0 : 0.45; save.commitSettings(); audio.volumes(); return; }
    this.mode?.action(name);
  }

  // --- small helpers -----------------------------------------------------------------------------------
  showCar(id, color) { this.room.show(id, color); this.room.shiftWant = innerWidth > innerHeight ? 0.17 : 0; }
  dim(on) { document.body.classList.toggle('dim', on); }
  setQuality() { this.engine.setQuality(save.settings.quality); this.engine.scale = 1; setClearcoat(this.engine.level !== 'low'); this._resize(); }
  syncCamera() { const r = this.mode?.view.rig; if (r) { r.mode = save.settings.camera; r.snap(); } }
  note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); clearTimeout(this.nt); this.nt = setTimeout(() => n.classList.remove('show'), 3200); }
  fade() { const f = $('fade'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  async fullscreen(toggle) {
    try {
      if (document.fullscreenElement) { if (toggle) await document.exitFullscreen(); return; }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } catch { /* not supported here */ }
  }
  showControls(on) {
    if (this.touchy && on) this.touch.show(); else this.touch.hide();
    try { if (on) navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* not supported */ }
  }

  // --- loading ---------------------------------------------------------------------------------------------
  async _load(mode, title) {
    const el = $('load'), bar = el.querySelector('i'), txt = el.querySelector('p');
    this.busy = true;
    audio.quiet();
    el.querySelector('b').textContent = title;
    txt.textContent = ''; bar.style.transform = 'scaleX(0)';
    el.classList.add('show');
    await nextFrame();
    for (const [label, f] of mode.load()) { txt.textContent = label; bar.style.transform = `scaleX(${f})`; await nextFrame(); }
    this.showRoom = false;
    this.dim(false);
    this.ui.clear();
    this.isPaused = false;
    this.mode = mode;
    this.busy = false;
    this.last = performance.now();
    this.dirty = 2;
    mode.start();
    el.classList.remove('show');
  }

  toMenu() {
    if (this.world && !this.world.asleep) this.world.sleep();
    this.mode = null;
    this.touch.hide();
    this.isPaused = false;
    this.dim(false);
    this.showRoom = true;
    this.room.sky.apply();
    audio.quiet();
    audio.music('menu');
    this.ui.main();
  }
  /** Starts a shift, or a drive. kind: people, cargo or roam; at: where, if not at a fresh corner */
  playHire(kind, at = null) {
    if (this.world) { this.world.choose(kind, at); return this._backToWorld(); }
    this.world = new HireMode(this);
    this.world.choose(kind);
    return this._load(this.world, 'Horn OK Pune');
  }
  /** Back into the player's own car, where they left it. */
  toOwn() { this.world.toOwn(); this._backToWorld(); }
  endShift(o) {
    this.world.sleep();
    this.touch.hide();
    audio.quiet();
    this.dirty = 2;
    const c = this.world.car, here = o.own ? { x: c.x, z: c.z, h: c.h } : null, other = o.kind === 'people' ? 'cargo' : 'people', clean = o.stars === o.of;
    this.ui.results({
      title: clean ? 'Ek number!' : o.stars >= o.of * 0.6 ? 'Good shift' : o.stars ? 'Long day' : 'Savkash next time',
      sub: `${o.kind === 'people' ? 'People OK' : 'Cargo OK'} · ${o.stars} of ${o.of} stars${o.record ? ' · your best shift yet' : ''}`,
      rows: o.rows.map((r, i) => ({ pos: i + 1, color: r.color, name: `${r.title} → ${r.to}`, time: rupees(r.total), extra: r.over === 'boom' ? 'Boom!' : starRow(r.stars) + (r.cut || r.blame ? `<small>${[r.cut && `${Math.round(r.cut * 100)}% fare`, r.blame].filter(Boolean).join(', ')}</small>` : '') })),
      money: [['Fares', rupees(o.rows.reduce((a, r) => a + r.fare, 0))], ['Tips and extras', rupees(o.rows.reduce((a, r) => a + r.total - r.fare, 0))], ['Total', rupees(o.total)], ['Best shift', rupees(o.best)], ['Done by other drivers', `${o.others[0]} of ${o.others[1]}`]],
      buttons: [['Another shift', () => this.playHire(o.kind, here), true], o.own ? ['Back to my car', () => this.toOwn()] : [other === 'cargo' ? 'Try cargo' : 'Try people', () => this.playHire(other)], ['Main menu', () => this.toMenu()]],
      cls: clean ? 'gold' : '',
    });
    audio.chime(o.stars > 0);
  }

  _backToWorld() {
    this.ui.clear();
    this.dim(false);
    this.showRoom = false;
    this.isPaused = false;
    this.mode = this.world;
    this.world.start();
    this.fade();
    this.dirty = 2;
  }

  /** Opens a menu on top of the paused world. */
  _overWorld() { audio.quiet(); this.touch.hide(); this.world.hud.el.hidden = true; this.dirty = 2; }
  _closeOver() {
    this.ui.clear();
    this.showRoom = false;
    const w = this.world;
    w.hud.el.hidden = false;
    this.last = performance.now();
    w.resume();
    this.showControls(true);
    this.dirty = 2;
  }
  openMap() { this._overWorld(); this.map = new MapScreen(this, this.world); }
  closeMap() { this.map?.close(); this.map = null; audio.ui('back'); this._closeOver(); }

  // --- pause ----------------------------------------------------------------------------------------------------
  pause() {
    if (!this.driving) return;
    this.isPaused = true;
    this.mode.paused(true);
    this.touch.hide();
    this.dirty = 2;
    const w = this.world, roam = w.job === 'roam', own = !!w.stands.own;
    this.ui.pause({ resume: () => this.resume(), restart: roam ? null : own ? () => this.toOwn() : () => this.playHire(w.job), restartLabel: own ? 'Back to my car' : 'Start the shift again', map: () => { this.resume(); this.openMap(); }, quit: () => this.toMenu(), quitLabel: 'Quit to menu' });
  }
  resume() {
    this.ui.clear();
    this.isPaused = false;
    this.last = performance.now();
    this.showControls(true);
  }
}

try {
  window.game = new App();
  $('load').classList.remove('show');
} catch (e) {
  console.error(e);
  const n = $('fatal');
  n.hidden = false;
  n.querySelector('p').textContent = /webgl/i.test(String(e)) ? 'This browser has 3D graphics (WebGL) turned off. Turn on hardware acceleration, or try another browser.' : 'Something went wrong while starting. Reload the page to try again.';
}
