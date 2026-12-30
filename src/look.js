// What the land looks like: colours, hills and plants of each region, plus road and water materials.
import * as THREE from 'three';
import { rgb } from './geo.js';
import { roadTexture } from './textures.js';
import { fbm, ridge, lerp, smoothstep, clamp } from './util.js';

export const VERGE = 8; // metres of verge that slopes from the road down to the terrain

/** Look of each region: ground colours, how bumpy it is and what grows there. */
export const LOOK = {
  city: { g1: '#7f8f6a', g2: '#8f9a76', far: 6, props: [['leafy', 0.5], ['poplar', 0.3], ['bush', 0.2]], dens: 0.12, verge: '#8b8d8c' },
  meadow: { g1: '#86a84a', g2: '#a9b75a', far: 22, props: [['leafy', 0.45], ['poplar', 0.15], ['bush', 0.25], ['autumn', 0.05], ['bale', 0.1]], dens: 0.2, verge: '#8fae52' },
  forest: { g1: '#5a8238', g2: '#73913f', far: 38, props: [['leafy', 0.5], ['bush', 0.3], ['palm', 0.08], ['autumn', 0.04], ['rock', 0.08]], dens: 0.42, verge: '#69893f' },
  desert: { g1: '#cda464', g2: '#b98f52', far: 60, props: [['leafy', 0.22], ['rockRed', 0.2], ['dryBush', 0.5], ['cactus', 0.08]], dens: 0.18, verge: '#c39c5e' },
  alpine: { g1: '#6b9440', g2: '#8aa64c', far: 150, props: [['leafy', 0.34], ['bush', 0.4], ['rock', 0.26]], dens: 0.3, verge: '#7c9a45' },
  coast: { g1: '#e2cf9a', g2: '#a8b562', far: 16, props: [['palm', 0.55], ['bush', 0.25], ['rock', 0.1], ['leafy', 0.1]], dens: 0.18, verge: '#d9c993' },
};

/** Adds region hills to the smooth base. Flat-topped hills on the dry plains, steep Sahyadri ridges in the north-west. */
export function regionDetail(region, x, z, d) {
  const n = fbm(x / 230 + 3, z / 230, 4);
  if (region === 'alpine') return n * 14 + Math.pow(ridge(x / 560, z / 560, 4), 2.4) * 290 * smoothstep(50, 420, d);
  if (region === 'desert') {
    const m = fbm(x / 340 + 9, z / 340 + 2, 3);
    const mesa = smoothstep(0.12, 0.2, m) * 26 + smoothstep(0.3, 0.36, m) * 30;
    return n * 5 + mesa * smoothstep(40, 130, d);
  }
  if (region === 'forest') return n * 26 + smoothstep(60, 400, d) * 14;
  if (region === 'coast') return n * 6;
  if (region === 'city') return n * 2;
  return n * 15 + smoothstep(100, 500, d) * 8 * (n + 0.4);
}

/** Ground colour for a region at a spot, with rock showing on steep slopes. */
export function regionColor(region, x, z, y, ny, d, out) {
  const L = LOOK[region], a = rgb(L.g1), b = rgb(L.g2);
  let t = clamp(fbm(x / 70, z / 70, 3) * 0.9 + 0.5, 0, 1);
  const v = 0.9 + 0.2 * fbm(x / 19 + 5, z / 19, 2);
  let r = lerp(a[0], b[0], t) * v, g = lerp(a[1], b[1], t) * v, bl = lerp(a[2], b[2], t) * v;
  const steep = smoothstep(0.88, 0.72, ny);
  if (steep > 0) {
    const k = region === 'desert' ? rgb(Math.floor(y / 5) % 2 ? '#b5633a' : '#a4532f') : region === 'alpine' ? rgb('#5d5a52') : rgb('#857a68');
    r = lerp(r, k[0], steep); g = lerp(g, k[1], steep); bl = lerp(bl, k[2], steep);
  }
  out[0] = r; out[1] = g; out[2] = bl;
  void d;
}

export function pickProp(props, r) {
  for (const [n, w] of props) { if (r < w) return n; r -= w; }
  return props[0][0];
}

export function roadMaterial(kind, layer = 0) {
  return new THREE.MeshLambertMaterial({ map: roadTexture(kind), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 - layer, polygonOffsetUnits: -1 - layer * 2 });
}

/** Rippling water. Set material.userData.uT.value to the time. */
export function waterMaterial(color = '#2b7f9c') {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0.1 }), uT = (mat.userData.uT = { value: 0 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float fd = 1.0 / (1.0 + length(vViewPosition) * 0.006);
        vec2 q = vW.xz; float a = sin(q.x * 0.21 + uT * 1.1 + sin(q.y * 0.13)) + sin(q.x * 0.53 - q.y * 0.4 + uT * 1.7) * 0.6;
        float b = sin(q.y * 0.25 - uT * 0.9 + sin(q.x * 0.17)) + sin(q.y * 0.61 + q.x * 0.35 - uT * 1.9) * 0.6;
        normal = normalize(normal + (viewMatrix * vec4(a, 0.0, b, 0.0)).xyz * 0.085 * fd);`);
  };
  return mat;
}

export function sea(size, y = 0, mat = waterMaterial()) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), mat);
  m.position.y = y;
  return m;
}
