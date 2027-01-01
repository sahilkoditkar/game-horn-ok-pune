import test from 'node:test';
import assert from 'node:assert/strict';
import { Shape, Cache, buildNext, castAs, letGo, once, plainShadows } from '../src/shapes.js';

test('a shape is built once, and not before somebody needs it', () => {
  let n = 0;
  const s = new Shape(() => ({ n: ++n }));
  assert.equal(n, 0);
  assert.equal(s.get(), s.get());
  assert.equal(n, 1);
});

test('the most urgent shape is built first, one at a time with a rest in between', () => {
  const made = [], work = (k) => () => { const t = performance.now(); while (performance.now() - t < 5); made.push(k); return {}; };
  const a = new Shape(work('a')), b = new Shape(work('b'));
  a.soon(80); b.soon(20); buildNext();
  assert.deepEqual(made, ['b']);
  a.soon(70); buildNext();
  assert.deepEqual(made, ['b'], 'too early for another one');
  a.soon(60); buildNext(true);
  assert.deepEqual(made, ['b', 'a']);
});

test('only equal numbers are shared', () => {
  const at = (...v) => ({ array: new Float32Array(v), itemSize: 3, normalized: false });
  const a = at(1, 2, 3), b = at(1, 2, 3), c = at(1, 2, 4);
  assert.equal(once(a), a);
  assert.equal(once(b), a);
  assert.equal(once(c), c);
  assert.notEqual(once({ ...at(1, 2, 3), itemSize: 1 }), a);
});

test('a simpler version is used for the shadow and nowhere else', () => {
  const mesh = { geometry: 'fine' }, seen = [], renderer = { shadowMap: { render: () => seen.push(mesh.geometry) } };
  castAs(mesh, () => simple);
  let simple = null;
  plainShadows(renderer);
  renderer.shadowMap.render();
  simple = 'plain';
  renderer.shadowMap.render();
  assert.deepEqual(seen, ['fine', 'plain']);
  assert.equal(mesh.geometry, 'fine');
});

test('a new shift lets go of what the scene no longer uses, but not of shared numbers', () => {
  const shape = (...attributes) => ({ attributes: Object.fromEntries(attributes.map((a, i) => ['a' + i, a])), index: null, gone: [], dispose() { this.gone.push(...Object.values(this.attributes)); } });
  const c = new Cache(), shared = {}, own = {}, near = shape(shared), past = shape(shared, own);
  c.get('near', () => near); c.get('past', () => past);
  letGo({ traverse: (f) => f({ geometry: near }) });
  assert.deepEqual(near.gone, []);
  assert.equal(past.gone.length, 1);
  assert.equal(past.gone[0], own);
  assert.equal(past.attributes.a0, shared, 'it can still be drawn again');
  assert.equal(c.held.size, 0);
  assert.equal(c.get('near', () => assert.fail('made twice')), near);
});
