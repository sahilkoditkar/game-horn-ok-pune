// One picture sheet for all lettering and painted panels on vehicles and loads, so that each stays a single draw.
import { canvasTex } from './textures.js';

const DEVA = '"Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", FreeSans, sans-serif', ARIAL = '"Arial Narrow", Arial, sans-serif';
const S = 2048, cells = {}, order = [];
let X = 40, Y = 8, H = 0;
/** Reserves a place on the sheet. Everything keeps a gap, so that small versions do not bleed into each other. */
function cell(name, w, h, draw) {
  if (X + w + 8 > S) { X = 8; Y += H + 10; H = 0; }
  cells[name] = [X / S, 1 - (Y + h) / S, (X + w) / S, 1 - Y / S];
  order.push([X, Y, w, h, draw]);
  X += w + 10; H = Math.max(H, h);
}
const fill = (g, c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
const text = (g, t, x, y, size, color, { font = ARIAL, max, bold = '900', italic = false, line = 0, lc = '#17191f' } = {}) => {
  g.font = `${italic ? 'italic ' : ''}${bold} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (line) { g.lineWidth = line; g.strokeStyle = lc; g.strokeText(t, x, y, max); }
  g.fillStyle = color; g.fillText(t, x, y, max);
};
const plate = (name, t, bg = '#f8f9fa', fg = '#17191f') => cell(name, 230, 56, (g, w, h) => { fill(g, bg, w, h); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#1c3f94'; g.fillRect(6, 6, 20, h - 12); text(g, t, w / 2 + 10, h / 2 + 2, 38, fg, { max: w - 40 }); });
const flower = (g, x, y, r, a, b, n = 8) => { for (let k = 0; k < n; k++) { g.save(); g.translate(x, y); g.rotate((k / n) * 6.2832); g.fillStyle = k % 2 ? a : b; g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.24, r * 0.5, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffc83d'; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill(); };
const zig = (g, w, h, a, b, s = 18) => { for (let x = 0; x < w; x += s) for (const [y, k] of [[0, 1], [h, -1]]) { g.fillStyle = (x / s) % 2 ? a : b; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s / 2, y + k * s * 0.7); g.lineTo(x + s, y); g.fill(); } };

plate('mh12', 'MH 12 TX 1857', '#ffd43b'); plate('mh12b', 'MH 12 AB 7432'); plate('mh14', 'MH 14 HK 2019'); plate('mh12c', 'MH 12 RK 108', '#ffd43b'); plate('mh42', 'MH 42 T 551', '#ffd43b'); plate('mh20', 'MH 20 BL 3407', '#ffd43b');
cell('route', 620, 96, (g, w, h) => { fill(g, '#101214', w, h); text(g, '११', 60, h / 2 + 4, 74, '#ffb000', { font: DEVA }); text(g, 'कात्रज – पुणे स्टेशन', w / 2 + 50, h / 2 + 4, 56, '#ffb000', { font: DEVA, max: 470 }); });
cell('routeside', 420, 70, (g, w, h) => { fill(g, '#101214', w, h); text(g, '११  कात्रज – स्टेशन', w / 2, h / 2 + 3, 42, '#ffb000', { font: DEVA, max: w - 20 }); });
cell('citybus', 640, 90, (g, w, h) => { fill(g, '#c92a2a', w, h); text(g, 'पुणे सिटी बस', w * 0.28, h / 2 + 4, 58, '#ffffff', { font: DEVA, max: w * 0.5 }); text(g, 'PUNE CITY BUS', w * 0.76, h / 2 + 3, 46, '#ffe066', { italic: true, max: w * 0.44 }); });
cell('st', 620, 96, (g, w, h) => { fill(g, '#fff4e0', w, h); g.strokeStyle = '#17191f'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); text(g, 'पुणे – सातारा', w / 2, h / 2 + 5, 70, '#a61e1e', { font: DEVA, max: w - 40 }); });
cell('stside', 560, 80, (g, w, h) => { fill(g, '#b3201a', w, h); text(g, 'गाव तिथे एसटी', w / 2, h / 2 + 4, 58, '#ffe8b0', { font: DEVA, max: w - 30 }); });
cell('horn', 640, 120, (g, w, h) => { fill(g, '#0b5d3b', w, h); zig(g, w, h, '#ffc83d', '#e8175d'); text(g, 'HORN OK PLEASE', w / 2, h / 2 + 3, 72, '#ffd43b', { italic: true, line: 10, max: w - 40 }); });
cell('goods', 520, 90, (g, w, h) => { fill(g, '#ffc83d', w, h); g.strokeStyle = '#a61e1e'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'GOODS CARRIER', w / 2, h / 2 + 3, 58, '#a61e1e', { italic: true, max: w - 40 }); });
cell('jai', 520, 90, (g, w, h) => { fill(g, '#1d57c9', w, h); zig(g, w, h, '#ffc83d', '#ffffff', 16); text(g, '॥ जय मल्हार ॥', w / 2, h / 2 + 4, 56, '#ffd43b', { font: DEVA, max: w - 40 }); });
cell('nazar', 560, 80, (g, w, h) => { fill(g, '#17191f', w, h); text(g, 'बघतोस काय, रागाने?', w / 2, h / 2 + 4, 50, '#ffffff', { font: DEVA, max: w - 30 }); });
for (const [k, a, b] of [['folk1', '#1d57c9', '#ffd43b'], ['folk2', '#c9391f', '#ffffff'], ['folk3', '#0b7a53', '#ffb3c7']]) cell(k, 250, 210, (g, w, h) => {
  fill(g, '#ffc83d', w, h); fill2(g, a, 9, 9, w - 18, h - 18); g.strokeStyle = b; g.lineWidth = 4; g.strokeRect(19, 19, w - 38, h - 38);
  flower(g, w / 2, h / 2, 74, b, '#ff7a1a', 10); for (const [x, y] of [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]]) flower(g, x, y, 22, '#ffffff', b, 6);
});
function fill2(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
cell('peacock', 420, 210, (g, w, h) => {
  fill(g, '#ffc83d', w, h); fill2(g, '#0a4f6e', 9, 9, w - 18, h - 18);
  for (let i = -5; i <= 5; i++) { g.save(); g.translate(w / 2, h - 26); g.rotate(i * 0.24); g.strokeStyle = '#2f9a55'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -128); g.stroke(); g.fillStyle = '#20c997'; g.beginPath(); g.ellipse(0, -134, 17, 25, 0, 0, 7); g.fill(); g.fillStyle = '#1d57c9'; g.beginPath(); g.arc(0, -132, 10, 0, 7); g.fill(); g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(0, -132, 4, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#3bc9db'; g.beginPath(); g.ellipse(w / 2, h - 44, 24, 32, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, h - 90, 14, 0, 7); g.fill(); g.fillStyle = '#ffd43b'; g.beginPath(); g.moveTo(w / 2 + 12, h - 93); g.lineTo(w / 2 + 28, h - 87); g.lineTo(w / 2 + 11, h - 84); g.fill();
});
cell('lotusrow', 640, 110, (g, w, h) => { fill(g, '#c9391f', w, h); zig(g, w, h, '#ffc83d', '#ffffff', 20); for (let i = 0; i < 7; i++) flower(g, 55 + i * 88, h / 2, 36, i % 2 ? '#ffffff' : '#ffd0dc', i % 2 ? '#ffd43b' : '#ff5f8f', 8); });
cell('auto', 330, 70, (g, w, h) => { fill(g, '#17191f', w, h); text(g, 'आई कृपा', w / 2, h / 2 + 4, 50, '#ffd43b', { font: DEVA, max: w - 30 }); });
cell('meter', 90, 60, (g, w, h) => { fill(g, '#2b2d30', w, h); fill2(g, '#0c0d0e', 8, 8, w - 16, h - 16); text(g, '25.00', w / 2, h / 2 + 2, 28, '#ff5a3c'); });
cell('dairy', 520, 170, (g, w, h) => { fill(g, '#f8f9fa', w, h); fill2(g, '#1971c2', 0, h - 44, w, 44); text(g, 'शुद्ध दूध डेअरी', w / 2, 62, 70, '#1864ab', { font: DEVA, max: w - 30 }); text(g, 'FRESH EVERY MORNING', w / 2, h - 21, 28, '#ffffff', { max: w - 40 }); });
cell('taxi', 256, 80, (g, w, h) => { fill(g, '#17191f', w, h); text(g, 'TAXI', w / 2, h / 2 + 4, 66, '#ffc83d', { italic: true }); });
cell('taxiside', 300, 60, (g, w, h) => { fill(g, '#17191f', w, h); text(g, 'पुणे टॅक्सी', w / 2, h / 2 + 3, 42, '#ffc83d', { font: DEVA, max: w - 20 }); });
cell('checks', 512, 40, (g, w, h) => { fill(g, '#ffc21a', w, h); g.fillStyle = '#17191f'; for (let i = 0; i < 32; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2) g.fillRect(i * 16, k * 20, 16, 20); });
cell('fataka1', 230, 130, (g, w, h) => { fill(g, '#c92a2a', w, h); for (let i = 0; i < 16; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(i * 0.3927); g.fillStyle = i % 2 ? '#ffd43b' : '#ff922b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-13, -110); g.lineTo(13, -110); g.fill(); g.restore(); } text(g, 'बॉम्ब', w / 2, h / 2 + 4, 58, '#ffffff', { font: DEVA, line: 10 }); });
cell('fataka2', 230, 130, (g, w, h) => { fill(g, '#5f3dc4', w, h); flower(g, w / 2, h / 2, 60, '#ffd43b', '#ff8787', 14); text(g, 'ROCKET', w / 2, h / 2 + 2, 48, '#ffffff', { italic: true, line: 9 }); });
cell('fataka3', 230, 130, (g, w, h) => { fill(g, '#087f5b', w, h); zig(g, w, h, '#ffd43b', '#ffffff'); text(g, 'भुईनळा', w / 2, h / 2 + 4, 52, '#ffd43b', { font: DEVA, line: 8 }); });
cell('danger', 230, 60, (g, w, h) => { fill(g, '#ffd43b', w, h); text(g, 'DANGER', w / 2, h / 2 + 2, 42, '#c92a2a', { italic: true }); });
cell('sack', 200, 160, (g, w, h) => { fill(g, '#d9c08c', w, h); g.strokeStyle = '#a5481f'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); text(g, 'जेजुरी', w / 2, 56, 50, '#a5481f', { font: DEVA }); text(g, 'हळद', w / 2, 112, 46, '#a5481f', { font: DEVA }); });
cell('crate', 260, 80, (g, w, h) => { fill(g, '#c9a06a', w, h); text(g, 'सासवड सीताफळ', w / 2, h / 2 + 3, 40, '#2b5a1c', { font: DEVA, max: w - 16 }); });
cell('misal', 200, 90, (g, w, h) => { fill(g, '#c2255c', w, h); g.strokeStyle = '#ffd43b'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'मिसळ', w / 2, h / 2 + 5, 58, '#ffd43b', { font: DEVA }); });
cell('grille', 200, 100, (g, w, h) => { fill(g, '#0d0e10', w, h); g.fillStyle = '#5b6167'; for (let y = 8; y < h; y += 13) g.fillRect(6, y, w - 12, 5); });
cell('dash', 200, 60, (g, w, h) => { fill(g, '#17191f', w, h); g.fillStyle = '#e9ecef'; for (const x of [55, 145]) { g.beginPath(); g.arc(x, 30, 22, 0, 7); g.fill(); } g.strokeStyle = '#e03131'; g.lineWidth = 4; for (const x of [55, 145]) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 12, 17); g.stroke(); } });

/** A spot of plain white: what everything without a picture uses. */
export const spot = { u: 12 / S, v: 1 - 12 / S };
/** Where a picture is: [left, bottom, right, top]. */
export const atlas = (name) => { if (!cells[name]) throw new Error('No picture called ' + name); return cells[name]; };
atlas.texture = () => canvasTex('decals', S, S, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  for (const [x, y, w, h, draw] of order) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore(); }
}, { repeat: false });
atlas.height = () => Y + H;
