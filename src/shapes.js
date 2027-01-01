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

const caches = [];
/** Shapes and pictures worth making only once, for as long as they are about: after letGo() they stay only while something uses them. */
export class Cache {
  constructor() { this.held = new Map(); this.loose = new Map(); caches.push(this); }
  get(key, make) {
    let v = this.held.get(key);
    if (!v) { v = this.loose.get(key)?.deref() || make(); this.held.set(key, v); this.loose.delete(key); }
    return v;
  }
  letGo(used) {
    for (const [k, v] of this.held) this.loose.set(k, new WeakRef(v));
    this.held.clear();
    for (const [k, r] of this.loose) { const v = r.deref(); if (!v) this.loose.delete(k); else if (!used.has(v)) unload(v, used); }
  }
}
/** Off the graphics card, where things stay until told otherwise, except for numbers that something else still draws. It may be drawn again. */
function unload(v, used) {
  if (!v.attributes) { v.dispose(); return; }
  const { attributes, index } = v;
  v.attributes = Object.fromEntries(Object.entries(attributes).filter(([, a]) => !used.has(a)));
  if (used.has(index)) v.index = null;
  v.dispose();
  v.attributes = attributes; v.index = index;
}
/** A new shift: last shift's customers and loads, no longer in the scene, are not worth keeping. */
export function letGo(scene) {
  const used = new Set();
  scene.traverse((o) => {
    const g = o.geometry;
    if (g) { used.add(g).add(g.index); for (const k in g.attributes) used.add(g.attributes[k]); }
    if (o.material?.map) used.add(o.material.map);
  });
  for (const c of caches) c.letGo(used);
  for (const [k, l] of kept) { const left = l.filter((r) => r.deref()); if (left.length) kept.set(k, left); else kept.delete(k); }
}

const kept = new Map(); // weak, so that remembering a shape does not keep it
/** Gives back the attribute that already holds exactly these numbers, if there is one: two goats differ only in colour. */
export function once(attribute) {
  const a = attribute.array, n = a.length;
  let h = n;
  for (let i = 0, step = Math.max(1, n >> 9); i < n; i += step) h = (Math.imul(h, 31) + Math.round(a[i] * 8192)) | 0;
  const key = `${a.constructor.name}|${attribute.itemSize}|${attribute.normalized}|${h}`, l = kept.get(key) || [];
  for (const r of l) {
    const b = r.deref();
    if (b?.array.length !== n) continue;
    let i = 0;
    while (i < n && a[i] === b.array[i]) i++;
    if (i === n) return b;
  }
  l.push(new WeakRef(attribute)); kept.set(key, l);
  return attribute;
}
