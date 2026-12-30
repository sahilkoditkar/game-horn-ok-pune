// Every texture in the game is painted here on a canvas.
import * as THREE from 'three';
import { rng } from './util.js';

const cache = new Map();
let anisotropy = 8;
export const setAnisotropy = (n) => { anisotropy = n; };

export function canvasTex(key, w, h, draw, { srgb = true, repeat = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  cache.set(key, t);
  return t;
}

function speckle(g, w, h, seed, n, lo, hi, size = 2, alpha = 0.5) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const v = Math.round(R.range(lo, hi)), s = R.range(0.5, size);
    g.fillStyle = `rgba(${v},${v},${v},${alpha * R.range(0.3, 1)})`;
    const x = R() * w, y = R() * h;
    g.fillRect(x, y, s, s);
    // Wrap at the edges so the tile has no seam.
    if (x + s > w) g.fillRect(x - w, y, s, s);
    if (y + s > h) g.fillRect(x, y - h, s, s);
  }
}

/** Neutral noise that multiplies vertex colours on terrain. */
export const groundDetail = () => canvasTex('ground', 256, 256, (g, w, h) => {
  g.fillStyle = '#e4e4e4';
  g.fillRect(0, 0, w, h);
  const R = rng(5);
  for (let i = 0; i < 70; i++) {
    const x = R() * w, y = R() * h, r = R.range(14, 46), v = R() < 0.5 ? 205 : 250;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      k.addColorStop(0, `rgba(${v},${v},${v},.4)`);
      k.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = k;
      g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  speckle(g, w, h, 9, 9000, 150, 255, 2.4, 0.5);
});

/*
 * Roads. The texture spans the full width (u) and repeats every 24 m along the road (v).
 */
const ROAD = {
  highway: { base: '#5a5b5f', edge: '#f1efe8', edgeW: 0.012, lanes: [[0.25, 'dash'], [0.49, 'line', '#e8b93a'], [0.51, 'line', '#e8b93a'], [0.75, 'dash']] },
  coast: { base: '#5e5d5c', edge: '#f1efe8', edgeW: 0.014, lanes: [[0.5, 'dash', '#e8b93a']] },
  lane: { base: '#66625c', edge: '#d8d2c2', edgeW: 0, lanes: [[0.5, 'dash']], worn: true },
  street: { base: '#4f5157', edge: '#d8d8d4', edgeW: 0, lanes: [[0.49, 'line', '#e8b93a'], [0.51, 'line', '#e8b93a']] },
  dirt: { dirt: true, base: '#a2805a' },
  sand: { dirt: true, base: '#dcb87c', rut: '120,82,40', chips: ['rgba(140,98,52,.3)', 'rgba(255,232,186,.5)'] },
  cobble: { cobble: true, base: '#5d5650' },
  plain: { base: '#57585c', edgeW: 0 },
};
export const ROAD_U0 = 0.1, ROAD_U1 = 0.9; // the margins outside are plain, for verges in the same mesh
export const roadTexture = (kind) => canvasTex('road-' + kind, 640, 1024, (g, W, h) => {
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 0, W, h);
  speckle(g, W, h, 33, 5000, 150, 255, 2.5, 0.45);
  g.save();
  g.translate(W * ROAD_U0 - 3, 0);
  g.beginPath();
  g.rect(0, 0, W * (ROAD_U1 - ROAD_U0) + 6, h);
  g.clip();
  paintRoad(g, W * (ROAD_U1 - ROAD_U0) + 6, h, ROAD[kind]);
  g.restore();
});
function paintRoad(g, w, h, o) {
  g.fillStyle = o.base;
  g.fillRect(0, 0, w, h);
  if (o.cobble) {
    // Rows of setts, each its own shade, with a smoother gutter down both sides.
    const R = rng(5), rows = 86, rh = h / rows, cols = 44, cw = w / cols;
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const v = R.range(-16, 16), edge = i < 2 || i > cols - 4;
      g.fillStyle = edge ? `rgb(${120 + v},${114 + v},${106 + v})` : `rgb(${143 + v},${130 + v},${116 + v * 0.8})`;
      g.beginPath();
      g.roundRect((i + (j % 2) / 2) * cw + 0.8, j * rh + 0.8, cw - 1.6 - R(), rh - 1.6, 3);
      g.fill();
    }
    speckle(g, w, h, 17, 9000, 40, 220, 2, 0.14);
    return;
  }
  if (o.dirt) {
    const R = rng(3), rut = o.rut || '70,48,28', chips = o.chips || ['rgba(60,42,26,.35)', 'rgba(224,200,160,.4)'];
    speckle(g, w, h, 11, 16000, 60, 235, 4, 0.16);
    for (const x of [0.27, 0.73]) {
      const k = g.createLinearGradient((x - 0.13) * w, 0, (x + 0.13) * w, 0);
      k.addColorStop(0, `rgba(${rut},0)`); k.addColorStop(0.5, `rgba(${rut},.42)`); k.addColorStop(1, `rgba(${rut},0)`);
      g.fillStyle = k;
      g.fillRect((x - 0.13) * w, 0, 0.26 * w, h);
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = R() < 0.5 ? chips[0] : chips[1];
      g.beginPath();
      g.ellipse(R() * w, R() * h, R.range(1, 5), R.range(1, 4), 0, 0, 7);
      g.fill();
    }
    return;
  }
  speckle(g, w, h, 21, 26000, 30, 190, 2.2, 0.28);
  if (o.rubber) {
    const k = g.createLinearGradient(0, 0, w, 0);
    k.addColorStop(0.1, 'rgba(20,20,24,0)'); k.addColorStop(0.36, 'rgba(20,20,24,.22)'); k.addColorStop(0.5, 'rgba(20,20,24,.12)');
    k.addColorStop(0.64, 'rgba(20,20,24,.22)'); k.addColorStop(0.9, 'rgba(20,20,24,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, w, h);
  }
  if (o.worn) {
    const R = rng(8);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '40,38,36' : '130,124,114'},.07)`;
      g.fillRect(R() * w, R() * h, R.range(30, 150), R.range(40, 200));
    }
  }
  if (o.edgeW) {
    g.fillStyle = o.edge;
    g.fillRect(w * 0.028, 0, w * o.edgeW * 1.4, h);
    g.fillRect(w * (0.972 - o.edgeW * 1.4), 0, w * o.edgeW * 1.4, h);
  }
  for (const [x, type, col = '#eeeae0'] of o.lanes || []) {
    g.fillStyle = col;
    if (type === 'line') g.fillRect(w * x - 3, 0, 6, h);
    else for (let i = 0; i < 3; i++) g.fillRect(w * x - 4, (i / 3) * h, 8, h / 7);
  }
}

/** Building fronts: 8 x 8 windows per tile.  */
const FACADES = [
  { wall: '#cfc4b2', win: '#46606f', w: 0.5, h: 0.6 },
  { wall: '#a9584a', win: '#38474f', w: 0.42, h: 0.58 },
  { wall: '#8b98a5', win: '#355067', w: 0.86, h: 0.7 },
  { wall: '#5d6f80', win: '#8fb6c9', w: 0.94, h: 0.88 },
  { wall: '#e6dccb', win: '#54707a', w: 0.6, h: 0.5 },
];
export const FACADE_COUNT = FACADES.length;
export const facade = (i) => canvasTex('fac' + i, 256, 256, (g, w, h) => {
  const f = FACADES[i], R = rng(40 + i), c = w / 8;
  g.fillStyle = f.wall; g.fillRect(0, 0, w, h);
  speckle(g, w, h, i + 60, 2500, 90, 255, 2, 0.14);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const ww = c * f.w, wh = c * f.h, px = x * c + (c - ww) / 2, py = y * c + (c - wh) / 2;
    g.fillStyle = f.win; g.fillRect(px, py, ww, wh);
    g.fillStyle = `rgba(255,255,255,${R.range(0.02, 0.28)})`; g.fillRect(px, py, ww, wh * R.range(0.3, 1));
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(px, py, ww, 2);
  }
});


const BRANDS = [
  ['KAKU MISAL', '#19c2b0', '#0f2a33'], ['SAHYADRI CHAI', '#ffc83d', '#17191f'], ['Deccan Queen', '#f4f1e8', '#3a56c5'], ['TAMBE TYRES', '#17191f', '#f4f1e8'],
  ['KOKUM COLA', '#d8372a', '#fff4e0'], ['Bhau Tools', '#ff7a1a', '#17191f'], ['HORN OK PUNE', '#17191f', '#ffc83d'], ['Mango Bank', '#2f7f86', '#fff4e0'],
];
export const brandTexture = (i) => canvasTex('brand' + i, 512, 128, (g, w, h) => {
  const [t, bg, fg] = BRANDS[i % BRANDS.length];
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.fillRect(0, h - 12, w, 5);
  g.font = 'italic 900 74px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(t, w / 2, h / 2 - 2, w - 40);
});

/** Sixteen painted shop boards on one sheet, two across and eight down. */
const SHOPS = [
  ['कटिंग चहा', 'CUTTING CHAI', '#c2255c', '#ffe066'], ['साडी सेंटर', 'SAREE CENTRE', '#862e9c', '#ffd43b'], ['मोबाईल', 'MOBILE REPAIR', '#1864ab', '#ffffff'], ['औषधे', 'MEDICAL', '#f1f3f5', '#2b8a3e'],
  ['मिठाई', 'SWEET MART', '#e8590c', '#fff4e0'], ['पुस्तके', 'BOOK DEPOT', '#2b8a3e', '#ffe066'], ['टेलर', 'STAR TAILORS', '#212529', '#ffd43b'], ['सायकल', 'CYCLE MART', '#ffd43b', '#c92a2a'],
  ['हार्डवेअर', 'HARDWARE', '#5c677d', '#ffffff'], ['बेकरी', 'BAKERY', '#7a3b22', '#ffe8cc'], ['रसवंती', 'JUICE CENTRE', '#ff922b', '#17191f'], ['चप्पल', 'FOOTWEAR', '#c92a2a', '#ffffff'],
  ['फोटो', 'PHOTO STUDIO', '#0b7285', '#ffe066'], ['केशकर्तन', 'HAIR SALON', '#e64980', '#ffffff'], ['किराणा', 'KIRANA STORE', '#087f5b', '#ffd43b'], ['अमृततुल्य', 'AMRUTTULYA', '#fff3bf', '#a61e4d'],
];
export const shopBoards = () => canvasTex('shops', 1024, 1024, (g) => {
  SHOPS.forEach(([m, e, bg, fg], i) => {
    const x = (i % 2) * 512, y = (i >> 1) * 128;
    g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 7, y + 7, 498, 114);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 58px "Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", FreeSans, sans-serif'; g.fillText(m, x + 256, y + 44, 460);
    g.font = 'italic 900 38px "Arial Narrow", Arial, sans-serif'; g.fillText(e, x + 256, y + 94, 460);
  });
}, { repeat: false });

export const puff = () => canvasTex('puff', 64, 64, (g, w) => {
  const k = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.4, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, w, w);
}, { repeat: false });

export const blobShadow = () => canvasTex('blob', 128, 128, (g, w) => {
  // Soft under the body, dark under the sills, darkest where the tyres touch.
  for (let i = 0; i < 22; i++) { const m = w * (0.02 + i * 0.0085); g.fillStyle = 'rgba(0,0,0,.062)'; g.beginPath(); g.roundRect(m, m, w - 2 * m, w - 2 * m, w * 0.2); g.fill(); }
  for (const x of [0.2, 0.8]) for (const y of [0.235, 0.765]) {
    const k = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    k.addColorStop(0, 'rgba(0,0,0,.85)'); k.addColorStop(0.5, 'rgba(0,0,0,.5)'); k.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(x * w, y * w); g.scale(w * 0.11, w * 0.1); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore();
  }
}, { repeat: false });

export const beamTexture = () => canvasTex('beam', 8, 128, (g, w, h) => {
  const k = g.createLinearGradient(0, 0, 0, h);
  k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = k; g.fillRect(0, 0, w, h);
}, { repeat: false });
