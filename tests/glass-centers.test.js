import test from 'node:test';
import assert from 'node:assert/strict';
import { centerSpec, flowerIds, profiles } from '../src/catalog/species.js';
import { redRose } from '../src/catalog/rose.js';
import { renderCenter } from '../src/render/centers/index.js';
import { came } from '../src/render/glass.js';

function record(species, leading, draft = false) {
  const [, color, , , radius] = centerSpec(species);
  const operations = [];
  let points;
  const pen = {
    beginPath() {
      points = [];
    },
    moveTo(...p) {
      points.push(p);
    },
    lineTo(...p) {
      points.push(p);
    },
    closePath() {},
    fill() {
      operations.push({ points, pane: true, alpha: this.globalAlpha });
    },
    stroke() {
      assert.equal(this.strokeStyle, came);
      operations.push({ points, width: this.lineWidth, alpha: this.globalAlpha });
    },
  };
  renderCenter(
    pen,
    {
      mode: 8,
      kind: 'center',
      species,
      points: [[0, 0]],
      radius,
      color,
      leading,
      cupCenter: species === 8 || species === redRose,
      variation: 100,
      seed: 318,
      angle: -Math.PI / 2,
    },
    draft,
  );
  return operations;
}

test('All glass center panes have opaque fills and closed lead borders', () => {
  for (const id of flowerIds) {
    const ops = record(id, 100);
    const name = profiles[id][0];
    assert.deepEqual(ops, record(id, 100, true), name);
    assert.ok(
      ops.some((op) => op.pane),
      name,
    );
    for (const [i, op] of ops.entries()) {
      assert.equal(op.alpha, 1, name);
      if (!op.pane) continue;
      const border = ops[i + 1];
      assert.ok(border.width > 0, name);
      assert.deepEqual(border.points.slice(0, op.points.length), op.points, name);
      assert.ok(
        Math.hypot(...border.points[0].map((v, k) => v - border.points.at(-1)[k])) < 1e-6,
        name,
      );
    }
    const widest = (strength) => Math.max(...record(id, strength).map((op) => op.width || 0));
    assert.ok(widest(150) > widest(50), name);
  }
});

test('The plumeria throat keeps five joined lobes and an eye across lead weights', () => {
  for (const weight of [0, 100, 200]) {
    const pieces = record(0, weight).filter((op) => op.pane);
    assert.equal(pieces.length, 6);
    for (let i = 0; i < 5; i++) {
      const seam = pieces[i].points.slice(-33).reverse();
      assert.deepEqual(seam, pieces[(i + 1) % 5].points.slice(0, 33));
    }
  }
});
