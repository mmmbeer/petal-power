import test from 'node:test';
import assert from 'node:assert/strict';
import { flowerIds } from '../src/catalog/species.js';
import { naturalColors } from '../src/editor/state.js';
import { runnerDemo } from '../src/guides/runner-demo.js';
import { runnerPlayback } from '../src/ui/runner-help.js';
import { petalGeometry } from '../src/geometry/shape.js';

const fits = ([x, y]) => x >= 0 && x <= 1040 && y >= 0 && y <= 1040;

test('all stem lessons meet the selected bloom and start a branch on the fitted curve', () => {
  for (const id of flowerIds) {
    const colors = naturalColors(id);
    const { strokes, flower } = runnerDemo('stem', id, colors, true);
    const [stem, branch] = strokes;
    assert.equal(strokes.length, 2);
    assert.equal(stem.stroke.color, colors.stem);
    assert.ok(stem.start + stem.length < branch.start);
    assert.deepEqual(branch.geometry.origin, stem.geometry.pt(.45));
    for (const { stroke, geometry } of strokes) {
      assert.ok(stroke.smoothStem && stroke.freehand);
      assert.ok(geometry.edge.every(fits));
      // The reveal moves upward along both examples.
      assert.ok(geometry.path.every((p, i, path) => !i || p[1] < path[i - 1][1]));
    }
    assert.ok(flower.length);
    for (const mark of flower) {
      assert.equal(mark.species, id);
      assert.deepEqual(mark.points[0], stem.geometry.tip);
      if (mark.kind === 'brush') assert.ok(petalGeometry(mark).edge.every(fits));
    }
  }
});

test('unsnapped stems demonstrate just one smooth freehand stroke', () => {
  const { strokes, flower, message } = runnerDemo('stem', 0, naturalColors(0), false);
  assert.equal(strokes.length, 1);
  assert.equal(flower.length, 0);
  assert.doesNotMatch(message, /branch|flower/);
  assert.ok(strokes[0].stroke.smoothStem);
});

test('the vine demonstration keeps the loop and all leaf shapes in view', () => {
  for (const id of flowerIds) {
    const { strokes } = runnerDemo('vine', id, naturalColors(id), true);
    assert.equal(strokes.length, 1);
    const { stroke, geometry } = strokes[0];
    assert.ok(stroke.freehand && !stroke.smoothStem);
    assert.ok(geometry.path.some((p, i, path) => i && p[1] > path[i - 1][1]));
    assert.ok(geometry.parts.length > 5);
    assert.ok(geometry.edge.every(fits));
  }
});

test('vine leaves appear progressively and reduced motion shows them all at once', () => {
  let leaves = 0;
  const c = new Proxy({ drawImage() { leaves++; } }, { get: (o, k) => o[k] ?? (() => {}) });
  globalThis.document = {createElement: () => ({ getContext: () => c })};
  try {
    const demo = runnerDemo('vine', 0, naturalColors(0), false);
    const [stage] = demo.strokes;
    const play = runnerPlayback(demo);
    function count(ms, reduced) {
      leaves = 0;
      play.draw(c, ms, reduced);
      return leaves;
    }
    const all = stage.geometry.parts.length;
    assert.equal(count(0, false), 0);
    const mid = count(stage.start + stage.length / 2, false);
    assert.ok(mid > 0 && mid < all);
    assert.equal(count(play.duration, false), all);
    assert.equal(count(0, true), all);
  } finally {
    delete globalThis.document;
  }
});
