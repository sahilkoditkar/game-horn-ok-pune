import test from 'node:test';
import assert from 'node:assert/strict';
import { Shape, buildNext, castAs, once, plainShadows } from '../src/shapes.js';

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
