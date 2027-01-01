// Heads-up display: speed, money, minimap, directions, messages.
import { inland, rivers, lakes, riverWidth, roads, HALF } from './worlddef.js';
import { drawIcon } from './world.js';
import { save } from './save.js';
import { clamp } from './util.js';

export const speedOf = (ms) => (save.settings.units === 'mph' ? ms * 2.23694 : ms * 3.6);
/** A distance in metres as the player likes to read it. */
export const farOf = (m) => { const mph = save.settings.units === 'mph', d = m / (mph ? 1609.344 : 1000); return `${d.toFixed(d < 100 ? 1 : 0)} ${mph ? 'mi' : 'km'}`; };
export const speedUnit = () => (save.settings.units === 'mph' ? 'mph' : 'km/h');
export const starRow = (n, of = 3) => `<span class="stars" aria-label="${n} of ${of} stars">${'★'.repeat(n)}<i>${'★'.repeat(of - n)}</i></span>`;

const ARC = 226; // length of the visible rev arc
const TURN = '<svg viewBox="0 0 48 48"><path d="M24 44V20M24 6 11 21h26Z"/></svg>';
const BEND = '<svg viewBox="0 0 48 48"><path class="ln" d="M16 44V26q0-8 8-8h6"/><path d="M44 18 29 6v24Z"/></svg>';

export class Hud {
  constructor(root) {
    const el = (this.el = document.createElement('div'));
    el.className = 'hud world hire';
    el.innerHTML = `
      <div class="h-main"><div class="cash" data-k="cash"></div><div class="region" data-k="region"></div></div>
      <canvas class="mini" width="10" height="10"></canvas>
      <div class="gauge"><svg viewBox="0 0 120 120"><path class="g-bg" d="M22.6 97.4a53 53 0 1 1 74.8 0"/><path class="g-fg" d="M22.6 97.4a53 53 0 1 1 74.8 0"/></svg><b data-k="speed">0</b><i data-k="unit"></i><em data-k="gear">1</em></div>
      <div class="nav" hidden><span class="nav-i"></span><div><b data-k="navd"></b><i data-k="navr"></i></div></div>
      <div class="big"></div>
      <div class="toasts"></div>
      <button class="prompt tap" hidden></button>`;
    root.append(el);
    this.k = {};
    for (const n of el.querySelectorAll('[data-k]')) this.k[n.dataset.k] = n;
    this.v = {};
    this.arc = el.querySelector('.g-fg');
    this.toasts = el.querySelector('.toasts');
    this.big = el.querySelector('.big');
    this.promptEl = el.querySelector('.prompt');
    this.nav = el.querySelector('.nav');
    this.mini = el.querySelector('.mini');
    this.frame = 0;
    this.resize();
  }

  resize() {
    const r = this.mini.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    this.mw = this.mini.clientWidth || r.width || 150; this.mh = this.mini.clientHeight || this.mw;
    this.mini.width = Math.round(this.mw * d); this.mini.height = Math.round(this.mh * d);
    this.md = d;
  }

  /** Writes text only when it changed. */
  set(key, text) {
    if (this.v[key] === text || !this.k[key]) return;
    this.v[key] = text;
    this.k[key].textContent = text;
  }
  html(key, text) {
    if (this.v[key] === text || !this.k[key]) return;
    this.v[key] = text;
    this.k[key].innerHTML = text;
  }

  gauge(car) {
    this.set('speed', String(Math.round(Math.abs(speedOf(car.speed)))));
    this.set('unit', speedUnit());
    this.set('gear', car.vf < -0.6 ? 'R' : String(car.gear));
    const o = Math.round(ARC * (1 - clamp(car.rpm, 0, 1)));
    if (o !== this.v.arc) { this.v.arc = o; this.arc.style.strokeDashoffset = o; this.arc.classList.toggle('hot', car.rpm > 0.9); }
  }

  toast(html, kind = '') {
    const d = document.createElement('div');
    d.className = `toast ${kind}`;
    d.innerHTML = html;
    this.toasts.append(d);
    while (this.toasts.children.length > 3) this.toasts.firstChild.remove();
    setTimeout(() => d.classList.add('bye'), 2600);
    setTimeout(() => d.remove(), 3000);
  }
  banner(text, sub = '', ms = 1400, kind = '') {
    this.big.className = `big ${kind}`;
    this.big.innerHTML = `<b>${text}</b>${sub ? `<i>${sub}</i>` : ''}`;
    // Restart the entry animation.
    void this.big.offsetWidth;
    this.big.classList.add('show');
    clearTimeout(this.bt);
    if (ms) this.bt = setTimeout(() => this.big.classList.remove('show'), ms);
  }
  prompt(html, fn = null) {
    if (this.v.prompt === html) return;
    this.v.prompt = html;
    this.promptEl.hidden = !html;
    if (html) this.promptEl.innerHTML = html;
    this.promptEl.onclick = fn;
  }
  /** @param marks places to show: {x, z, type, color} */
  worldMap(car, h, route, traffic, marks) {
    const m = this.mini, g = (this.g ||= m.getContext('2d')), w = m.width, H = m.height, s = (w / 2) / 230;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, H);
    g.save();
    g.beginPath(); g.arc(w / 2, H / 2, w / 2 - this.md, 0, 7); g.clip();
    g.fillStyle = 'rgba(28,38,42,.78)'; g.fillRect(0, 0, w, H);
    // Heading up. Screen up is the car's forward direction.
    const cx = w / 2, cy = H * 0.62, a = Math.PI + h;
    g.translate(cx, cy); g.rotate(a); g.scale(s, s);
    g.drawImage(roadMap(), -HALF - car.x, -HALF - car.z, HALF * 2, HALF * 2);
    if (route) {
      g.beginPath();
      const { pts } = route.route;
      for (let i = Math.max(0, route.i - 2); i < Math.min(pts.length, route.i + 90); i++) g.lineTo(pts[i][0] - car.x, pts[i][2] - car.z);
      g.lineWidth = 13; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#ff4b2b'; g.stroke();
    }
    // Autos and trucks at work are a little brighter than the rest.
    for (const c of traffic) if (c.on) { g.fillStyle = !c.duty ? '#c9ced1' : c.does === 'cargo' ? '#ff922b' : '#ffd43b'; g.beginPath(); g.arc(c.x - car.x, c.z - car.z, c.duty ? 6.5 : 5, 0, 7); g.fill(); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const co = Math.cos(a), si = Math.sin(a), R = w / 2 - 12 * this.md;
    for (const p of marks) {
      const dx = (p.x - car.x) * s, dz = (p.z - car.z) * s, goal = route?.place === p;
      let x = cx + dx * co - dz * si, y = cy + dx * si + dz * co;
      const ex = x - w / 2, ey = y - H / 2, d = Math.hypot(ex, ey);
      if (d > R) { if (!goal) continue; x = w / 2 + (ex / d) * R; y = H / 2 + (ey / d) * R; }
      drawIcon(g, p.type, x, y, 8 * this.md, p.color);
    }
    g.translate(cx, cy);
    g.beginPath(); g.moveTo(0, -9 * this.md); g.lineTo(7 * this.md, 8 * this.md); g.lineTo(0, 4 * this.md); g.lineTo(-7 * this.md, 8 * this.md); g.closePath();
    g.fillStyle = '#fff4e0'; g.fill(); g.lineWidth = 2 * this.md; g.strokeStyle = '#17191f'; g.stroke();
    g.restore();
  }

  turn(guide) {
    if (!guide) { if (!this.nav.hidden) this.nav.hidden = true; return; }
    this.nav.hidden = false;
    const n = guide.next, far = n ? n.at - guide.at : guide.left;
    const imp = save.settings.units === 'mph', m = imp ? far * 1.09361 : far;
    const long = imp ? `${(far / 1609.34).toFixed(1)} mi` : `${(far / 1000).toFixed(1)} km`;
    this.set('navd', (imp ? m >= 800 : m >= 1000) ? long : `${Math.max(0, Math.round(m / 10) * 10)} ${imp ? 'yd' : 'm'}`);
    this.set('navr', n ? `${n.dir ? (n.dir > 0 ? 'Left' : 'Right') + ' onto' : 'Continue on'} ${n.road}` : `Arrive at ${guide.name}`);
    const key = !n ? 'x' : n.dir > 0 ? 'l' : n.dir < 0 ? 'r' : 'x';
    if (this.v.nk !== key) { this.v.nk = key; const i = this.nav.querySelector('.nav-i'); i.innerHTML = key === 'x' ? TURN : BEND; i.style.transform = key === 'l' ? 'scaleX(-1)' : ''; }
  }

  remove() { clearTimeout(this.bt); this.el.remove(); }
}

/** All roads painted once; the minimap rotates and crops this picture. */
let rm = null;
function roadMap() {
  if (rm) return rm;
  const n = 1900, k = n / (HALF * 2);
  rm = document.createElement('canvas');
  rm.width = rm.height = n;
  const g = rm.getContext('2d');
  g.scale(k, k); g.translate(HALF, HALF);
  g.lineJoin = g.lineCap = 'round';
  strokeWater(g, '#3f8fa8');
  strokeRoads(g, (r) => r.path.width + 9, () => 'rgba(16,20,24,.9)');
  strokeRoads(g, (r) => r.path.width + 2, (r) => ({ highway: '#ffd98a', coast: '#fff4e0', dirt: '#b79468', sand: '#e8c07a', cobble: '#d9b8a0' })[r.top] || '#e6e4dc');
  return rm;
}
/** Rivers and lakes, in world coordinates. `min` is the least width to draw. */
export function strokeWater(g, color, min = 0) {
  g.fillStyle = g.strokeStyle = color; g.lineJoin = g.lineCap = 'round';
  for (const l of lakes) { g.beginPath(); for (const p of l.pts) g.lineTo(p[0], p[1]); g.fill(); }
  for (const r of rivers) for (let a = 0; a < r.path.n - 1; a += 12) {
    const p = r.path, b = Math.min(p.n - 1, a + 12);
    if (inland(p.X[a], p.Z[a]) < 0) break; // out at sea
    g.beginPath();
    for (let i = a; i <= b; i++) g.lineTo(p.X[i], p.Z[i]);
    g.lineWidth = Math.max(min, riverWidth(r, a) * 2); g.stroke();
  }
}
export function strokeRoads(g, width, color) {
  for (const kind of ['dirt', 'street', 'lane', 'coast', 'highway']) for (const r of roads) {
    if (r.kind !== kind) continue;
    const p = r.path;
    g.beginPath();
    for (let i = 0; i < p.n; i += 2) g.lineTo(p.X[i], p.Z[i]);
    if (p.closed) g.closePath(); else g.lineTo(p.X[p.n - 1], p.Z[p.n - 1]);
    g.lineWidth = width(r); g.strokeStyle = color(r); g.stroke();
  }
}
