// On-screen controls for phones. Four layouts: slide, wheel, tilt and buttons.
import { clamp } from './util.js';
import { save } from './save.js';
import { speedOf, speedUnit } from './hud.js';

export const TOUCH_LAYOUTS = {
  slide: ['Slide', 'Drag anywhere on the left to steer'],
  wheel: ['Wheel', 'Turn a steering wheel with your thumb'],
  tilt: ['Tilt', 'Tilt the phone like a steering wheel'],
  buttons: ['Buttons', 'Left and right arrows under your left thumb'],
};

const ICON = {
  pause: '<path d="M8 5v14M16 5v14"/>', map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.4"/>', reset: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>',
};
export const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

export class TouchControls {
  constructor(root, input) {
    this.root = root;
    this.input = input;
    input.touch = this;
    this.active = false;
    this.state = { steer: 0, throttle: 0, brake: 0, hand: false, back: false };
    this.tilt = 0; this.tiltZero = null;
    this.top = 110; this.cruise = 45; // km/h on the speed lever; at the top there is no limit
    this._onTilt = (e) => this._orient(e);
    // Stops iOS from zooming, scrolling or showing the callout while playing.
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('touchstart', (e) => { if (e.cancelable && !e.target.closest('button.tap')) e.preventDefault(); }, { passive: false });
    root.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }

  show() {
    this.active = true;
    this.root.hidden = false;
    document.body.classList.add('touch-on');
    this.layout = save.settings.touch;
    this._build();
  }
  hide() {
    this.active = false;
    this.root.hidden = true;
    document.body.classList.remove('touch-on');
    this.release();
    removeEventListener('deviceorientation', this._onTilt);
  }
  release() {
    Object.assign(this.state, { steer: 0, throttle: 0, brake: 0, hand: false, back: false });
    this.tiltZero = null;
  }

  _build() {
    const L = this.layout, auto = save.settings.autoGas;
    removeEventListener('deviceorientation', this._onTilt);
    this.release();
    const gas = auto ? '<div class="lever" role="slider" aria-label="Speed"><i class="fill"></i><i class="limit" hidden></i><span class="ticks"></span><div class="knob"><b></b><em></em></div></div>' : '<div class="pedal gas" data-hold="throttle"><i></i><b>GAS</b></div>';
    const left = {
      slide: '<div class="slide-zone"><div class="slide-track"><div class="slide-knob"></div></div></div>',
      wheel: '<div class="wheel-zone"><div class="wheel"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/><path d="M50 50 12 44M50 50l38-6M50 50v40"/><circle class="hub" cx="50" cy="50" r="12"/><path class="mark" d="M50 3v11"/></svg></div></div>',
      tilt: '<div class="tilt-bar"><i></i></div>',
      buttons: '<div class="arrows"><div class="arrow" data-hold="left"><svg viewBox="0 0 24 24"><path d="M15 5 7 12l8 7Z"/></svg></div><div class="arrow" data-hold="right"><svg viewBox="0 0 24 24"><path d="m9 5 8 7-8 7Z"/></svg></div></div>',
    }[L];
    this.root.className = `touch t-${L}${auto ? ' auto' : ''}`;
    this.root.innerHTML = `${left}
      <div class="pedals"><button class="pedal horn tap" data-act="horn"><b>HORN</b></button><div class="pedal drift" data-hold="hand"><b>DRIFT</b></div><div class="pedal brake" data-hold="brake"><i></i><b>BRAKE</b></div>${gas}</div>
      <div class="touch-top"><button class="tap" data-act="pause" aria-label="Pause">${icon('pause')}</button><button class="tap" data-act="map" aria-label="Map">${icon('map')}</button><button class="tap" data-act="camera" aria-label="Camera">${icon('camera')}</button><button class="tap" data-act="reset" aria-label="Reset car">${icon('reset')}</button></div>`;
    this.hold = { left: 0, right: 0 };
    for (const el of this.root.querySelectorAll('[data-hold]')) this._hold(el, el.dataset.hold);
    for (const el of this.root.querySelectorAll('[data-act]')) el.addEventListener('click', () => this.input.emit(el.dataset.act));
    if (L === 'slide') this._slide(this.root.querySelector('.slide-zone'));
    if (L === 'wheel') this._wheel(this.root.querySelector('.wheel-zone'));
    if (L === 'tilt') addEventListener('deviceorientation', this._onTilt);
    this.state.throttle = auto ? 1 : 0;
    if (auto) this._lever(this.root.querySelector('.lever'));
    this.input.lastDevice = 'touch';
  }

  _hold(el, key) {
    const ids = new Set();
    const set = (on) => {
      el.classList.toggle('on', on);
      const s = this.state;
      if (key === 'left' || key === 'right') { this.hold[key] = on ? 1 : 0; s.steer = this.hold.right - this.hold.left; } else if (key === 'hand') s.hand = on;
      else if (key === 'brake') { this._press(on); if (save.settings.autoGas) s.throttle = on ? 0 : 1; } else s[key] = on ? 1 : 0;
    };
    el.addEventListener('pointerdown', (e) => { ids.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ } set(true); });
    const up = (e) => { ids.delete(e.pointerId); if (!ids.size) set(false); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }

  /** The brake bites harder the longer it is held, so a tap only slows down. */
  _press(on) {
    cancelAnimationFrame(this.pressing);
    if (!on) { this.state.brake = 0; return; }
    const t0 = performance.now(), step = () => { this.state.brake = Math.min(1, 0.35 + (performance.now() - t0) / 650); if (this.state.brake < 1) this.pressing = requestAnimationFrame(step); };
    step();
  }

  /** The speed lever: slide it anywhere, and the car keeps to it. */
  _lever(el) {
    let id = null, y0 = 0, c0 = 0, moved = false;
    const pad = 26, room = () => el.clientHeight - pad * 2, at = (y) => (1 - clamp((y - el.getBoundingClientRect().top - pad) / room(), 0, 1)) * this.top;
    el.querySelector('.ticks').innerHTML = [0, 0.25, 0.5, 0.75, 1].map((t) => `<u style="bottom:calc(${pad}px + (100% - ${pad * 2}px) * ${t})"></u>`).join('');
    el.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; y0 = e.clientY; c0 = this.cruise; moved = false; try { el.setPointerCapture(id); } catch { /* synthetic */ } el.classList.add('on'); });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || (!moved && Math.abs(e.clientY - y0) < 5)) return;
      moved = true; this.setCruise(c0 - ((e.clientY - y0) / room()) * this.top, true);
    });
    // Without a slide, a tap sets the speed where the thumb is.
    const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('on'); if (!moved && e.type === 'pointerup') this.setCruise(at(e.clientY), true); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up);
    this.setCruise(this.cruise); this.mark(this.limit, true);
  }
  /** Sets the speed to hold, km/h, in steps of five. */
  setCruise(v, feel = false) {
    const was = this.cruise; this.cruise = clamp(Math.round(v / 5) * 5, 0, this.top);
    if (feel && was !== this.cruise && navigator.vibrate) try { navigator.vibrate(6); } catch { /* not allowed */ }
    const el = this.root.querySelector('.lever'); if (!el) return;
    const t = this.cruise / this.top; el.style.setProperty('--v', t);
    el.querySelector('b').textContent = t === 1 ? 'MAX' : t ? Math.round(speedOf(this.cruise / 3.6)) : 'STOP'; el.querySelector('em').textContent = t && t < 1 ? speedUnit() : '';
    el.classList.toggle('over', !!this.limit && this.cruise > this.limit); el.setAttribute('aria-valuenow', this.cruise);
  }
  /** Shows on the lever how fast this customer can stand; 0 for no limit. */
  mark(kmh, force = false) {
    if (kmh === this.limit && !force) return;
    this.limit = kmh; const m = this.root.querySelector('.limit'); if (!m) return;
    m.hidden = !kmh; m.style.setProperty('--at', Math.min(1, (kmh || 0) / this.top)); this.setCruise(this.cruise);
  }

  _slide(zone) {
    const track = zone.querySelector('.slide-track'), knob = zone.querySelector('.slide-knob');
    let id = null, x0 = 0;
    const span = () => clamp(innerWidth * 0.11, 58, 110);
    zone.addEventListener('pointerdown', (e) => {
      if (id != null) return;
      id = e.pointerId; x0 = e.clientX;
      try { zone.setPointerCapture(id); } catch { /* synthetic */ }
      const r = zone.getBoundingClientRect();
      track.style.left = `${e.clientX - r.left}px`; track.style.top = `${e.clientY - r.top}px`;
      zone.classList.add('on');
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const s = span();
      let d = e.clientX - x0;
      // The centre follows a thumb that slides past the end, so turning back is instant.
      if (Math.abs(d) > s) { x0 = e.clientX - Math.sign(d) * s; d = Math.sign(d) * s; const r = zone.getBoundingClientRect(); track.style.left = `${x0 - r.left}px`; }
      const t = d / s, a = Math.abs(t);
      this.state.steer = a < 0.05 ? 0 : Math.sign(t) * Math.pow((a - 0.05) / 0.95, 1.25);
      knob.style.transform = `translate(-50%,-50%) translateX(${d}px)`;
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; this.state.steer = 0; zone.classList.remove('on'); knob.style.transform = 'translate(-50%,-50%)'; };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, up);
  }

  _wheel(zone) {
    const w = zone.querySelector('.wheel');
    let id = null, last = 0, ang = 0;
    const at = (e) => { const r = w.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    const show = () => { w.style.transform = `rotate(${ang}rad)`; const t = clamp(ang / 1.9, -1, 1); this.state.steer = Math.abs(t) < 0.03 ? 0 : t; };
    zone.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; last = at(e); w.classList.remove('free'); try { zone.setPointerCapture(id); } catch { /* synthetic */ } });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const a = at(e);
      let d = a - last;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      last = a;
      ang = clamp(ang + d, -2.1, 2.1);
      show();
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; ang = 0; w.classList.add('free'); show(); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, up);
  }

  /** iOS asks before giving out motion data, and only right after a tap. */
  static async askTilt() {
    const D = window.DeviceOrientationEvent;
    if (!D) return false;
    if (typeof D.requestPermission === 'function') {
      try { return (await D.requestPermission()) === 'granted'; } catch { return false; }
    }
    return true;
  }

  _orient(e) {
    if (e.beta == null) return;
    const a = screen.orientation?.angle ?? window.orientation ?? 0;
    // Roll of the phone in landscape, whichever way up it is held.
    const roll = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : a === 180 ? -e.gamma : e.gamma;
    if (this.tiltZero == null) this.tiltZero = clamp(roll, -12, 12);
    const v = clamp((roll - this.tiltZero) / (24 / save.settings.tiltSens), -1, 1), k = Math.abs(v);
    this.state.steer = k < 0.07 ? 0 : Math.sign(v) * Math.pow((k - 0.07) / 0.93, 1.2);
    const bar = this.root.querySelector('.tilt-bar i');
    if (bar) bar.style.transform = `translateX(${v * 44}%)`;
  }
}
