import assert from 'node:assert/strict';
import test from 'node:test';
import { dist, pointBounds, TAU } from '../src/core/math.js';
import { fitRunner, drawable, runnerPath } from '../src/geometry/runner.js';
import { stemGeometry } from '../src/geometry/stem.js';
import { degrees, reshape, rotatePart } from '../src/model/transform.js';
import { decodeDrawing, encodeDrawing } from '../src/model/drawing.js';
import { vectorFile } from '../src/export/svg.js';
import { drawStroke } from '../src/render/stroke.js';

const wave = Array.from({ length: 851 }, (_, i) => [50 + 2 * i, 900 + 165 * Math.sin(i / 32)]);
const stem = {
  freehand: true, kind: 'stem', seed: 23, mode: 2, species: 2, variation: 100,
  size: 100, opacity: 100, color: '#247157', points: fitRunner(wave),
};
const vine = { ...stem, kind: 'vine' };

test('many bends follow the hand past 180 input events without erasing earlier turns', () => {
  const { controls, path, len } = runnerPath(stem);
  assert.ok(controls.length > 20 && controls.length < wave.length / 5);
  assert.ok(len > 3300);
  assert.deepEqual(path.at(-1), wave.at(-1));
  for (const p of wave) assert.ok(path.some(q => dist(p, q) < 6));
  assert.ok(fitRunner([[0, 0], [1300, 0]]).length > 10);
  const back = fitRunner([[10, 20], [350, 20], [90, 20], [90, 20]]);
  assert.deepEqual(back.at(-1), [90, 20]);
  assert.ok(back.some(([x]) => x === 350));
  assert.equal(drawable({ ...stem, points: [[10, 20], [10, 20]] }), false);
});

test('long vines keep adding leaves along the curve and existing joints stay put', () => {
  const full = stemGeometry(vine);
  const half = stemGeometry({ ...vine, points: fitRunner(wave.slice(0, 426)) });
  assert.ok(full.parts.length > 20 && full.parts.length > half.parts.length);
  for (const [i, leaf] of half.parts.slice(0, -2).entries())
    assert.ok(dist(leaf.origin, full.parts[i].origin) < 1);
  for (const leaf of full.parts) assert.ok(full.path.some(q => dist(leaf.origin, q) < 4));
  assert.deepEqual(full.parts.at(-1).tip, wave.at(-1));
});

test('a later control reshapes just that bend and survives save, restore, rotation and export', () => {
  for (const item of [stem, vine]) {
    const o = { ...item, curl: 17 };
    const next = reshape(o, 'bend13', [35, -46]);
    const before = runnerPath(o), after = runnerPath(next);
    for (const [i, p] of before.controls.entries()) {
      if (i === 13) assert.ok(dist(after.controls[i], [p[0] + 35, p[1] - 46]) < 1e-6);
      else assert.deepEqual(after.controls[i], p);
    }
    assert.equal(degrees(rotatePart(next, 51)), 51);
    const saved = encodeDrawing({ items: [next], mode: 2 }, 'Vine');
    const [loaded] = decodeDrawing(saved, ['a','b','c']).items;
    assert.deepEqual(stemGeometry(loaded).stalk, stemGeometry(next).stalk);
    assert.doesNotMatch(vectorFile([loaded]), /NaN|Infinity|undefined/);
  }
});

test('loops ending on their base still paint, rotate and open at the tip', () => {
  const circle = Array.from({ length: 600 }, (_, i) =>
    [700 + 400 * Math.cos(TAU * i / 600), 700 + 400 * Math.sin(TAU * i / 600)]);
  const points = fitRunner([...circle, circle[0]]);
  for (const item of [stem, vine]) {
    const o = { ...item, points };
    assert.ok(drawable(o));
    assert.ok(stemGeometry(o).len > 2490);
    assert.equal(degrees(rotatePart(o, 73)), 73);
    const moved = reshape(o, 'tip', [20, 60]);
    assert.deepEqual(moved.points.at(-1), [1120, 760]);
    assert.deepEqual(moved.points[0], [1100, 700]);
    let fills = 0;
    const pen = new Proxy({ fill() { fills++; } }, {
      get: (c, k) => c[k] ?? ((...args) => assert.ok(args.every(Number.isFinite))),
    });
    drawStroke(pen, o);
    assert.ok(fills > 0);
  }
});

test('legacy paths retain their original bend controls', () => {
  const old = { ...stem, freehand: false };
  const bent = reshape(old, 'bend2', [0, -82]);
  assert.equal(bent.points, old.points);
  assert.notDeepEqual(stemGeometry(bent).stalk, stemGeometry(old).stalk);
});

test('bounding a large outline does not exceed the function argument limit', () => {
  const edge = Array(200000).fill([3, 1]);
  edge.push([-2, 9]);
  assert.deepEqual(pointBounds(edge, 1), [-3, 0, 4, 10]);
});
