// Menus: main menu, how to play, results, pause and settings.
import { CAR, ROAM } from './data.js';
import { save } from './save.js';
import { VEHICLE, book, rupees } from './hire.js';
import { audio } from './audio.js';
import { TOUCH_LAYOUTS, TouchControls } from './touch.js';
import { CAMERAS } from './camera.js';

const LOTUS = `<svg viewBox="0 0 100 70" aria-hidden="true">${[-60, 60, -36, 36, -14, 14].map((a, i) => `<path transform="rotate(${a} 50 62)" d="M50 62C36 40 42 18 50 6c8 12 14 34 0 56Z" fill="${['#ff5f8f', '#ff5f8f', '#ff8fb0', '#ff8fb0', '#ffd0dc', '#ffd0dc'][i]}"/>`).join('')}<ellipse cx="50" cy="63" rx="36" ry="5" fill="#2f9a55"/></svg>`;

export class UI {
  constructor(app, root) {
    this.app = app;
    this.root = root;
    this.stack = [];
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      const top = this.top;
      if (!top || !top.el.contains(b)) return;
      const fn = top.on[b.dataset.a];
      if (fn) fn(b.dataset.v, b);
    });
    root.addEventListener('input', (e) => { const t = e.target, fn = this.top?.on[t.dataset?.i]; if (fn) fn(t.type === 'checkbox' ? t.checked : +t.value, t); });
    root.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { const b = e.target.closest('button'); if (b && !b.disabled && b !== this.hover) { this.hover = b; } } });
    addEventListener('keydown', (e) => {
      if (!this.open_) return;
      if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return; }
      const d = { ArrowUp: 'nav-up', ArrowDown: 'nav-down', ArrowLeft: 'nav-left', ArrowRight: 'nav-right' }[e.code];
      if (d && !(e.target.type === 'range' && (d === 'nav-left' || d === 'nav-right'))) { e.preventDefault(); this.nav(d); }
    });
  }

  get top() { return this.stack[this.stack.length - 1]; }
  get open_() { return this.stack.length > 0; }

  /** @param s {cls, html():string, on:{}, back?:fn, focus?:selector, enter?:fn} */
  push(s) {
    const el = (s.el = document.createElement('div'));
    el.className = `screen ${s.cls || ''}`;
    s.on ||= {};
    s.on.back ||= () => this.back();
    if (this.top) this.top.el.hidden = true;
    this.stack.push(s);
    this.root.append(el);
    el.innerHTML = s.html();
    s.enter?.(el);
    this._focus(s.focus);
    return s;
  }
  pop() {
    this.stack.pop()?.el.remove();
    if (this.top) { this.top.el.hidden = false; this.refresh(); }
  }
  clear() { while (this.stack.length) this.stack.pop().el.remove(); }

  /** Draws the top screen again, keeping focus and scroll position. */
  refresh() {
    const t = this.top;
    if (!t) return;
    const f = document.activeElement, key = f && t.el.contains(f) ? [f.dataset.a || f.dataset.i, f.dataset.v] : null;
    const sc = [...t.el.querySelectorAll('.scroll')].map((e) => [e.scrollTop, e.scrollLeft]);
    t.el.innerHTML = t.html();
    [...t.el.querySelectorAll('.scroll')].forEach((e, i) => { if (sc[i]) [e.scrollTop, e.scrollLeft] = sc[i]; });
    t.enter?.(t.el);
    const again = key && [...t.el.querySelectorAll('button,input')].find((b) => (b.dataset.a || b.dataset.i) === key[0] && b.dataset.v === key[1] && !b.disabled);
    if (again) again.focus({ preventScroll: true }); else this._focus(t.focus);
  }
  _focus(sel) {
    const el = this.top.el, b = (sel && el.querySelector(sel)) || el.querySelector('.btn.hot:not(:disabled)') || el.querySelector('button:not(:disabled)');
    b?.focus({ preventScroll: true });
  }

  back() {
    const t = this.top;
    if (!t) return;
    audio.ui('back');
    if (t.back) t.back(); else if (this.stack.length > 1) this.pop();
  }

  nav(name) {
    const t = this.top;
    if (!t) return;
    if (name === 'nav-back' || name === 'pause') { this.back(); return; }
    const f = document.activeElement, inside = f && t.el.contains(f);
    if (name === 'nav-ok') { if (inside) f.click(); else this._focus(); return; }
    if (!name.startsWith('nav-')) return;
    if (inside && f.type === 'range' && (name === 'nav-left' || name === 'nav-right')) { f.value = +f.value + (name === 'nav-right' ? 1 : -1) * (+f.step || 1); f.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const all = [...t.el.querySelectorAll('button:not(:disabled),input')].filter((b) => b.offsetParent);
    if (!inside) { all[0]?.focus(); return; }
    const a = f.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, hor = name === 'nav-left' || name === 'nav-right', sg = name === 'nav-left' || name === 'nav-up' ? -1 : 1;
    let best = null, bs = Infinity;
    for (const b of all) {
      if (b === f) continue;
      const r = b.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
      // How far past the edge it is in the chosen direction, and how far it is off to the side.
      const edge = hor ? (sg > 0 ? r.left - a.right : a.left - r.right) : sg > 0 ? r.top - a.bottom : a.top - r.bottom;
      if (edge < -4 || (hor ? dx : dy) * sg <= 0) continue;
      const side = hor ? Math.max(0, r.top - a.bottom, a.top - r.bottom, Math.abs(dy) - (a.height + r.height) / 2) : Math.max(0, r.left - a.right, a.left - r.right);
      const s = Math.max(0, edge) + side * 3 + Math.abs(hor ? dy : dx) * 0.12;
      if (s < bs) { bs = s; best = b; }
    }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); audio.ui('move'); }
  }

  /** A button wired to an action name. */
  b(a, label, { v = '', hot = false, off = false, cls = '' } = {}) { return `<button class="btn ${hot ? 'hot' : ''} ${cls}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`; }
  head(title, sub = '', side = '') { return `<header><button class="btn icon" data-a="back" aria-label="Back">‹</button><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${side}</header>`; }
  ok(fn) { return (...a) => { audio.ui('ok'); fn(...a); }; }

  // --- main menu ---------------------------------------------------------------------------------
  main() {
    this.clear();
    const show = (k) => (VEHICLE[k] ? this.app.showCar(VEHICLE[k], CAR[VEHICLE[k]].color) : this.app.showCar(book.car, book.paint[book.car] || CAR[book.car].color));
    show('people');
    const best = (k) => (k === 'roam' ? 'No jobs, no clock' : book.best[k] ? `Best shift ${rupees(book.best[k])}` : k === 'people' ? 'Pick up and drop passengers' : 'Move loads without spilling them');
    const el = this.push({
      cls: 'main hire',
      focus: '[data-a=people]',
      html: () => `<div class="title"><h1><span>Horn</span><span>OK</span><span>Pune</span></h1></div>
        <nav>${[['people', 'People OK', 'White cab'], ['cargo', 'Cargo OK', 'Painted truck'], ['roam', 'Roam OK', 'Your own car']].map(([a, n, v], i) => `<button class="sign ${a}" data-a="${a}" style="--i:${i}">${LOTUS}<span><b>${n}</b><i>${v}<s>. ${best(a)}</s></i></span></button>`).join('')}</nav>
        <footer><button class="btn sm" data-a="settings">Settings</button><button class="btn sm" data-a="how">How to play</button>${this.app.canFull ? '<button class="btn sm" data-a="full">Full screen</button>' : ''}</footer>
        ${book.cash ? `<p class="cap"><b>${rupees(book.cash)}</b> earned</p>` : ''}`,
      on: {
        roam: this.ok(() => this.garage()), people: this.ok(() => this.app.playHire('people')), cargo: this.ok(() => this.app.playHire('cargo')),
        settings: this.ok(() => this.settings()), how: this.ok(() => this.how()), full: () => this.app.fullscreen(true),
      },
      back: () => {},
    });
    // Point at a job to see what you would drive.
    for (const e of ['pointerover', 'focusin']) el.el.addEventListener(e, (q) => { const k = q.target.closest?.('.sign')?.dataset.a; if (k && this.shown !== k) { this.shown = k; show(k); } });
    this.shown = 'people';
  }

  /** Which car to roam in, and what colour. */
  garage() {
    const show = () => this.app.showCar(book.car, book.paint[book.car] || CAR[book.car].color);
    show();
    this.app.room.shiftWant = 0.2;
    this.push({
      cls: 'garage', focus: '[data-a=go]',
      html: () => { const c = CAR[book.car], p = book.paint[c.id] || c.color; return `${this.head('Roam OK', 'Drive anywhere you like. No jobs, no clock.')}
        <div class="cars">${ROAM.map((r) => `<button class="pick ${r.id === c.id ? 'on' : ''}" data-a="car" data-v="${r.id}">${r.name}</button>`).join('')}</div>
        <p class="blurb">${c.blurb}</p>
        <div class="paints">${c.paints.map((k, i) => `<button class="paint ${k === p ? 'on' : ''}" data-a="paint" data-v="${k}" style="--c:${k}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
        <div class="row">${this.b('go', 'Drive', { hot: true })}</div>`; },
      on: {
        car: (v) => { book.car = v; book.save(); audio.ui('move'); show(); this.refresh(); },
        paint: (v) => { book.paint[book.car] = v; book.save(); audio.ui('move'); show(); this.refresh(); },
        go: this.ok(() => this.app.playHire('roam')),
      },
    });
  }

  how() {
    const row = (k, v) => `<tr><td>${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}</td><td>${v}</td></tr>`;
    this.push({ cls: 'panel', html: () => `${this.head('How to play')}<div class="scroll body cols"><section><h3>The job</h3><p>Follow the arrows to a ring and stop inside it to pick up. Then drive to the red ring and stop again. Every shift has twenty jobs around the city, and four of them are yours: two in town, one out of town, and one that wants to come back from there. Autos and trucks do the others.</p><h3>People OK</h3><p>Everyone wants a different ride. The student is late, Aaji wants it gentle, Mr. Kulkarni is on a call, and Sagar is late for his own wedding. Keep their patience up for a tip. If it runs out they stay, but pay only for the way so far: at least half, and no tip. It is the same when a load is lost.</p></section>
      <section><h3>Cargo OK</h3><p>Hard braking, sharp corners, bumps and knocks all upset the load. Slow down before the corner, not in it. Be very kind to the firecrackers, and polite to the goats.</p><h3>Roam OK</h3><p>Pick one of four cars and go where you like, in the city or out to the hills. There are no jobs and no clock. Pick a place on the map and the arrows take you there.</p><h3>Horn</h3><p>Nobody follows any rules, but they brake or swerve for you when they can, and move aside when you use it. Some passengers mind the noise.</p></section>
      <section><h3>Keyboard</h3><table>${row('W A S D', 'Drive (or the arrow keys)')}${row('S', 'Brake. Keep holding to reverse')}${row('H', 'Horn')}${row('Space', 'Handbrake: press in a bend to drift')}${row('M', 'Map')}${row('C', 'Change camera')}${row('R', 'Back on the road')}${row('Esc', 'Pause')}</table><h3>Phone</h3><p>Steer on the left; brake, drift and horn are on the right. Keep holding the brake to reverse. Slide the speed lever on the far right: the car holds the speed you set, and slows down for the ring. A yellow mark on the lever shows the fastest this customer likes.</p></section></div>`, on: {} });
  }

  /** @param o {title, sub, rows:[{pos,name,color,time,me,extra}], money:[[label,text]], buttons:[[label, fn, hot]], cls} */
  results(o) {
    const on = {};
    o.buttons.forEach(([, fn], i) => { on['b' + i] = this.ok(fn); });
    this.clear();
    this.push({
      cls: `card-screen results ${o.cls || ''}`, back: o.buttons[o.buttons.length - 1][1],
      html: () => `<div class="card wide"><div class="txt"><h2>${o.title}</h2>${o.sub ? `<p>${o.sub}</p>` : ''}<div class="res"><ol class="scroll">${o.rows.map((r) => `<li class="${r.me ? 'me' : ''}"><i>${r.pos}</i><span style="--c:${r.color || '#999'}"></span><b>${r.name}</b><em>${r.time}</em>${r.extra ? `<u>${r.extra}</u>` : ''}</li>`).join('')}</ol>
        ${o.money?.length ? `<dl>${o.money.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}</div>
        <div class="row">${o.buttons.map(([l, , hot], i) => this.b('b' + i, l, { hot })).join('')}</div></div></div>`,
      on,
    });
  }

  // --- pause and settings --------------------------------------------------------------------------------
  pause(o) {
    this.push({
      cls: 'pausem', back: o.resume,
      html: () => `<div class="pcol"><h2>Paused</h2>${this.b('resume', 'Resume', { hot: true })}${o.restart ? this.b('restart', o.restartLabel || 'Restart') : ''}${o.map ? this.b('map', 'Map') : ''}${this.b('settings', 'Settings')}${this.b('quit', o.quitLabel)}</div>`,
      on: { resume: this.ok(o.resume), restart: this.ok(() => o.restart()), map: this.ok(() => o.map()), settings: this.ok(() => this.settings()), quit: this.ok(o.quit) },
    });
  }

  settings() {
    const s = save.settings, touch = this.app.touchy;
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-a="${k}" data-v="${v}" class="${String(s[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const tog = (k, l, v = s[k]) => `<div class="opt"><label>${l}</label><div class="seg"><button data-a="${k}" data-v="true" class="${v ? 'on' : ''}">On</button><button data-a="${k}" data-v="false" class="${v ? '' : 'on'}">Off</button></div></div>`;
    const vol = (k, l) => `<div class="opt"><label>${l}</label><input type="range" min="0" max="1" step="0.05" value="${s[k]}" data-i="${k}" aria-label="${l}"></div>`;
    const put = (k, cast = (v) => v, after) => (v) => { s[k] = cast(v); save.commitSettings(); audio.ui('move'); after?.(); this.refresh(); };
    const bool = (v) => v === 'true';
    let ask = false;
    const drawT = `<section><h3>Touch controls</h3><div class="layouts">${Object.entries(TOUCH_LAYOUTS).map(([k, [n, d]]) => `<button data-a="touch" data-v="${k}" class="$ON_${k}"><b>${n}</b><i>${d}</i></button>`).join('')}</div></section>`;
    this.push({
      cls: 'panel',
      html: () => `${this.head('Settings')}<div class="scroll body cols">
        ${touch ? drawT.replace(/\$ON_(\w+)/g, (_, k) => (k === s.touch ? 'on' : '')) : ''}
        <section><h3>Driving</h3>${touch ? tog('autoGas', 'Accelerate automatically') : ''}${touch && s.touch === 'tilt' ? `<div class="opt"><label>Tilt sensitivity</label><input type="range" min="0.5" max="2" step="0.1" value="${s.tiltSens}" data-i="tiltSens" aria-label="Tilt sensitivity"></div>` : ''}${tog('mind', 'Brake for traffic automatically')}${tog('assist', 'Brake for corners automatically', s.assist ?? touch)}${tog('routeLine', 'Route arrows on the road')}
        <div class="opt"><label>Camera</label>${seg('camera', CAMERAS.map((c, i) => [i, c]))}</div><div class="opt"><label>Speed in</label>${seg('units', [['kmh', 'km/h'], ['mph', 'mph']])}</div></section>
        <section><h3>Picture</h3><div class="opt"><label>Quality</label>${seg('quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']])}</div><p class="dim">Auto picks a level for this device and lowers the resolution when things get busy. Scenery changes the next time the game is loaded.</p></section>
        <section><h3>Sound</h3>${vol('master', 'Overall')}${vol('sfx', 'Effects')}${vol('music', 'Music')}</section>
        <section><h3>Progress</h3>${ask ? `<p>This deletes your earnings and best shifts.</p><div class="row">${this.b('wipe', 'Delete progress', { cls: 'danger' })}${this.b('keep', 'Keep it')}</div>` : this.b('ask', 'Reset earnings', { cls: 'sm', off: !!this.app.mode })}</section></div>`,
      on: {
        touch: async (v) => { if (v === 'tilt' && !(await TouchControls.askTilt())) { audio.ui('no'); this.app.note('Tilt needs permission to use motion sensors.'); return; } put('touch')(v); },
        autoGas: put('autoGas', bool), mind: put('mind', bool), assist: put('assist', bool), routeLine: put('routeLine', bool), camera: put('camera', Number, () => this.app.syncCamera()), units: put('units'), quality: put('quality', undefined, () => this.app.setQuality()),
        master: (v) => { s.master = v; audio.volumes(); save.commitSettings(); }, sfx: (v) => { s.sfx = v; audio.volumes(); save.commitSettings(); }, music: (v) => { s.music = v; audio.volumes(); save.commitSettings(); }, tiltSens: (v) => { s.tiltSens = v; save.commitSettings(); },
        ask: () => { ask = true; this.refresh(); }, keep: () => { ask = false; this.refresh(); }, wipe: () => { book.reset(); ask = false; audio.ui('ok'); this.refresh(); },
      },
    });
  }
}
