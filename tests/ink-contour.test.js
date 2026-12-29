import assert from 'node:assert/strict';
import test from 'node:test';
import { dist } from '../src/core/math.js';
import { smoothContour, nibPath, penRibbon } from '../src/render/ink-contour.js';

test('Shared pen and marker smoothing removes short jagged steps but keeps the underlying curve', () => {
  const outline = Array.from({ length: 180 }, (_, i) => {
    const a = i * Math.PI / 90;
    const radius = 120 + (i % 2 ? 1 : -1);
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
  const edge = smoothContour([...outline, outline[0]]);
  const radii = edge.map(p => Math.hypot(...p));
  assert.ok(Math.min(...radii) > 119);
  assert.ok(Math.max(...radii) - Math.min(...radii) < .2);
  assert.deepEqual(edge, smoothContour(outline));
});

test('The clipped nib widens gradually through a corner in either drawing direction', () => {
  const box = [[0, 0], [200, 0], [200, 200], [0, 200]];
  for (const points of [box, box.slice().reverse()]) {
    const edge = smoothContour(points);
    const nib = nibPath(edge, 10);
    const extra = nib.map((p, i) => dist(p, edge[i]));
    assert.ok(extra[0] > .65 && extra[0] <= 1.35);
    assert.ok(extra[3] < extra[0] && extra[3] > extra[8]);
    assert.ok(extra[20] < .01);
    assert.ok(dist(nib[0], [100, 100]) < dist(edge[0], [100, 100]));
    for (let i = 0; i < extra.length; i++)
      assert.ok(Math.abs(extra[i] - extra.at(i - 1)) < .3);
  }
});

test('A narrow marker stem keeps its width and reaches both ends', () => {
  const shaft = smoothContour([[0, 0], [500, 0], [500, 4], [0, 4]], true);
  const xs = shaft.map(p => p[0]);
  assert.ok(Math.min(...xs) < 3 && Math.max(...xs) > 497);
  assert.ok(shaft.filter(([x]) => x > 10 && x < 490).every(([, y]) => y < .01 || y > 3.99));
});

function widths(edge, width, seed) {
  const ribbon = penRibbon(edge, width, seed);
  assert.deepEqual(ribbon[0], ribbon[edge.length]);
  assert.deepEqual(ribbon.at(-1), ribbon[edge.length + 1]);
  return edge.map((p, i) => dist(ribbon[i], ribbon.at(-1 - i)));
}

test('Pen pressure changes smoothly around a closed stroke and scales with the nib', () => {
  const edge = smoothContour([[0, 0], [200, 0], [200, 200], [0, 200]]);
  const thin = widths(edge, 1, 237);
  const thick = widths(edge, 2, 237);
  assert.deepEqual(thin, widths(edge, 1, 237));
  assert.notDeepEqual(thin, widths(edge, 1, 893));
  for (let i = 0; i < edge.length; i++) {
    assert.ok(thin[i] > .6 && thin[i] < 1.7);
    assert.ok(Math.abs(thick[i] - 2 * thin[i]) < 1e-10);
    assert.ok(Math.abs(thin[i] - thin.at(i - 1)) < .1);
  }
  const mean = values => values.reduce((a, b) => a + b) / values.length;
  const average = indices => mean(indices.map(i => thin[Math.round(i * edge.length) % edge.length]));
  assert.ok(average([0, .25, .5, .75]) > average([.125, .375, .625, .875]) + .15);
  assert.ok(mean(thin.slice(100, 150)) > mean(thin.slice(270, 320)));
});
