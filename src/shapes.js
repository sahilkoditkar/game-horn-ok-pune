// Building shapes when they are needed rather than all at once, casting plain shadows, and keeping equal numbers once.

/** Metres before a shape is needed at which it is asked for. */
export const AHEAD = 110;

const asked = new Set();
let rest = 0;
/** A shape that is built the first time somebody gets it. soon() has it built in a quiet moment before that. */
export class Shape {
  constructor(make) { this.make = make; this.g = null; this.far = 0; }
  get() { return (this.g ||= this.make()); }
  /** far: how many metres are left until it is needed. Ask again every frame for as long as that is so. */
  soon(far) { if (!this.g) { this.far = far; asked.add(this); } }
}
/** Once a frame: builds the most urgent shape, then rests long enough that nobody notices. all: everything, now. */
export function buildNext(all = false) {
  if (!asked.size) return;
  const start = performance.now();
  if (all) for (const s of asked) s.get();
  else if (start > rest) {
    let first = null;
    for (const s of asked) if (!first || s.far < first.far) first = s;
    first.get();
    const end = performance.now();
    rest = end + (end - start) * 6;
  }
  asked.clear();
}

/** Shadows are too soft to show fine detail, so a mesh can cast that of a simpler version of itself. */
let casting = false;
export function castAs(mesh, simpler) {
  let own = mesh.geometry;
  Object.defineProperty(mesh, 'geometry', { enumerable: true, get: () => (casting && simpler()) || own, set: (g) => { own = g; } });
}
/** Tells the renderer about castAs(). */
export function plainShadows(renderer) {
  const map = renderer.shadowMap, draw = map.render;
  map.render = (...a) => { casting = true; try { draw.apply(map, a); } finally { casting = false; } };
}

const kept = new Map();
/** Gives back the attribute that already holds exactly these numbers, if there is one: two goats differ only in colour. */
export function once(attribute) {
  const a = attribute.array, n = a.length;
  let h = n;
  for (let i = 0, step = Math.max(1, n >> 9); i < n; i += step) h = (Math.imul(h, 31) + Math.round(a[i] * 8192)) | 0;
  const key = `${a.constructor.name}|${attribute.itemSize}|${attribute.normalized}|${h}`, l = kept.get(key) || [];
  const same = l.find((b) => { if (b.array.length !== n) return false; for (let i = 0; i < n; i++) if (a[i] !== b.array[i]) return false; return true; });
  if (same) return same;
  l.push(attribute); kept.set(key, l);
  return attribute;
}
