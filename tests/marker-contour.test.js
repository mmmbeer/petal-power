import assert from 'node:assert/strict';
import test from 'node:test';
import { dist } from '../src/core/math.js';
import { markerContour, nibPath } from '../src/render/marker-contour.js';

test('Marker smoothing removes short jagged steps but keeps the underlying curve', () => {
  const outline = Array.from({ length: 180 }, (_, i) => {
    const a = i * Math.PI / 90;
    const radius = 120 + (i % 2 ? 1 : -1);
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
  const edge = markerContour([...outline, outline[0]]);
  const radii = edge.map(p => Math.hypot(...p));
  assert.ok(Math.min(...radii) > 119);
  assert.ok(Math.max(...radii) - Math.min(...radii) < .2);
  assert.deepEqual(edge, markerContour(outline));
});

test('The clipped nib widens gradually through a corner in either drawing direction', () => {
  const box = [[0, 0], [200, 0], [200, 200], [0, 200]];
  for (const points of [box, box.slice().reverse()]) {
    const edge = markerContour(points);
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
  const shaft = markerContour([[0, 0], [500, 0], [500, 4], [0, 4]], true);
  const xs = shaft.map(p => p[0]);
  assert.ok(Math.min(...xs) < 3 && Math.max(...xs) > 497);
  assert.ok(shaft.filter(([x]) => x > 10 && x < 490).every(([, y]) => y < .01 || y > 3.99));
});
