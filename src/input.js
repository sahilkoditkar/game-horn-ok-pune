// Keyboard, gamepad and touch, merged into one set of car controls.
import { clamp } from './util.js';

const KEYS = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], hand: ['Space'], back: ['KeyB'] };
const ACTIONS = { Escape: 'pause', KeyP: 'pause', KeyM: 'map', KeyC: 'camera', KeyR: 'reset', Enter: 'enter', KeyH: 'horn', KeyN: 'music' };
const PAD_ACTIONS = { 9: 'pause', 8: 'map', 3: 'camera', 2: 'enter', 1: 'reset', 10: 'horn' };

export class Input {
  constructor() {
    this.keys = new Set();
    this.handlers = [];
    this.touch = null; // set by TouchControls
    this.pads = [];
    this.padPrev = [];
    this.lastDevice = 'keyboard';
    this.enabled = false; // true while driving
    addEventListener('keydown', (e) => {
      if (e.target?.matches?.('input, select, textarea') && e.code !== 'Escape') return;
      this.lastDevice = 'keyboard';
      if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        const a = ACTIONS[e.code];
        if (a) this.emit(a);
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  on(fn) { this.handlers.push(fn); return () => { this.handlers = this.handlers.filter((h) => h !== fn); }; }
  emit(name) { for (const h of this.handlers.slice()) if (h(name) === true) break; }

  /** Polls gamepads. Call once per frame. */
  poll() {
    const list = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
    this.pads = list;
    list.forEach((p) => {
      const prev = (this.padPrev[p.index] ||= []);
      const now = p.buttons.map((b) => b.pressed);
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      now[100] = ay < -0.6; now[101] = ay > 0.6; now[102] = ax < -0.6; now[103] = ax > 0.6;
      if (now.some((v) => v)) this.lastDevice = 'gamepad';
      const hit = (b) => now[b] && !prev[b];
      for (const [b, a] of Object.entries(PAD_ACTIONS)) if (hit(b)) this.emit(a);
      if (hit(12) || hit(100)) this.emit('nav-up');
      if (hit(13) || hit(101)) this.emit('nav-down');
      if (hit(14) || hit(102)) this.emit('nav-left');
      if (hit(15) || hit(103)) this.emit('nav-right');
      if (hit(0)) this.emit('nav-ok');
      if (hit(1)) this.emit('nav-back');
      this.padPrev[p.index] = now;
    });
  }

  _down(codes) { return codes.some((c) => this.keys.has(c)); }

  /** Fills `out` with the controls. */
  read(out) {
    const map = KEYS;
    let steer = (this._down(map.right) ? 1 : 0) - (this._down(map.left) ? 1 : 0);
    let throttle = this._down(map.up) ? 1 : 0, brake = this._down(map.down) ? 1 : 0, hand = this._down(map.hand), back = this._down(map.back);
    const pad = this.pads[0];
    if (pad) {
      const x = pad.axes[0] || 0, a = Math.abs(x), dz = 0.12;
      if (a > dz) steer = Math.sign(x) * Math.pow((a - dz) / (1 - dz), 1.5);
      throttle = Math.max(throttle, pad.buttons[7]?.value || 0);
      brake = Math.max(brake, pad.buttons[6]?.value || 0);
      hand ||= !!(pad.buttons[0]?.pressed || pad.buttons[5]?.pressed);
      back ||= !!pad.buttons[4]?.pressed;
    }
    if (this.touch?.active) {
      const t = this.touch.state;
      if (t.steer) steer = t.steer;
      throttle = Math.max(throttle, t.throttle);
      brake = Math.max(brake, t.brake);
      hand ||= t.hand;
      back ||= !!t.back;
    }
    out.steer = clamp(steer, -1, 1);
    out.throttle = throttle; out.brake = brake; out.handbrake = hand; out.back = back;
    return out;
  }

  rumble(strong, ms) {
    if (this.lastDevice === 'gamepad') {
      const p = this.pads[0];
      p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(strong * 0.7, 0, 1) }).catch(() => {});
    } else if (this.touch?.active && navigator.vibrate) {
      try { navigator.vibrate(Math.min(80, ms * strong)); } catch { /* not allowed */ }
    }
  }
}
