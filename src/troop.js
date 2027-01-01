// Many copies of one thing, each drawn as finely as it deserves: near ones in full, far ones simply.
import * as THREE from 'three';
import { LEVELS, FOLK } from './clay.js';
import { Shape, AHEAD, castAs } from './shapes.js';

/** Where the picture is taken from. What is well behind the camera is not worth drawing. */
const eye = { x: 0, z: 0, fx: 0, fz: 0 }, dir = new THREE.Vector3();
export const lookFrom = (cam) => { cam.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1; Object.assign(eye, { x: cam.position.x, z: cam.position.z, fx: dir.x / l, fz: dir.z / l }); };

export class Troop {
  /**
   * @param make   make(q) builds the geometry at detail q
   * @param n      the most there will ever be
   * @param near   [full detail within, middling within], metres
   * @param walks  whether the geometry has limbs to move
   * @param now    build everything at once: for shapes that take too long to make on the road
   */
  constructor(scene, make, mat, n, near, { walks = true, now = false } = {}) {
    this.near = near;
    this.step = walks ? [0, 1, 2, 3].map(() => new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)) : null;
    // The last one is for those too far away for their shadow to show.
    const shapes = (this.shapes = (walks ? FOLK : LEVELS).map((q) => new Shape(() => make(q))));
    this.full = [now, now, true, true]; // which meshes have their shape
    this.meshes = [0, 1, 2, 3].map((i) => {
      const m = new THREE.InstancedMesh(this.full[i] ? this._own(i) : new THREE.BufferGeometry(), mat, n);
      if (i < 2) castAs(m, () => shapes[i + 1].g);
      m.castShadow = i < 3; m.receiveShadow = i === 0; m.frustumCulled = false; m.visible = false; m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m);
      return m;
    });
    this.n = [0, 0, 0, 0];
  }
  /** Attributes are shared with every other user of the shape; only the walking is our own. */
  _own(i) {
    const g = this.shapes[Math.min(i, 2)].get(), own = new THREE.BufferGeometry();
    for (const k in g.attributes) own.setAttribute(k, g.attributes[k]);
    own.setIndex(g.index); for (const v of g.groups) own.addGroup(v.start, v.count, v.materialIndex);
    own.boundingSphere = g.boundingSphere;
    if (this.step) own.setAttribute('aStep', this.step[i]);
    return own;
  }
  /** Draws one this frame. d: metres from the player; phase and amount say how it is walking. */
  add(matrix, d, phase = 0, amount = 0) {
    for (let k = 0; k < 2; k++) if (!this.full[k] && d < this.near[k] + AHEAD) this.shapes[k].soon(d - this.near[k]);
    const e = matrix.elements, x = e[12] - eye.x, z = e[14] - eye.z, f = x * eye.fx + z * eye.fz;
    if (f < -9 || Math.abs(x * eye.fz - z * eye.fx) > 14 + Math.max(0, f) * 1.9) return;
    const i = d < this.near[0] ? 0 : d < this.near[1] ? 1 : d < 72 ? 2 : 3, k = this.n[i]++;
    this.meshes[i].setMatrixAt(k, matrix);
    if (this.step) { const a = this.step[i].array; a[k * 2] = phase; a[k * 2 + 1] = amount; }
  }
  /** Call once a frame, when everyone is in. */
  flush() {
    this.meshes.forEach((m, i) => {
      const n = this.n[i];
      m.visible = n > 0; m.count = n; this.n[i] = 0;
      if (!n) return;
      if (!this.full[i]) { m.geometry = this._own(i); this.full[i] = true; }
      m.instanceMatrix.needsUpdate = true;
      if (this.step) this.step[i].needsUpdate = true;
    });
  }
}
