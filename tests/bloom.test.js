import { modes } from '../src/editor/state.js';
import assert from 'node:assert/strict';
import { flowerIds, profiles } from '../src/catalog/species.js';
import { bloomPlans as plans, centerRatio } from '../src/catalog/plans.js';
import { bloomGuide as guide, guideStroke as fit, startAngle as angle } from '../src/guides/bloom.js';
import { petalGeometry as geometry } from '../src/geometry/shape.js';
import { insertAt, insertionIndex } from '../src/model/layers.js';
import { rotatePart } from '../src/model/transform.js';
import { vectorFile as svg } from '../src/export/svg.js';

for (const id of flowerIds) {
  const origin = [910, 870],
    a = angle(id);
  const first = {
    kind: 'brush',
    id,
    species: id,
    size: 100,
    color: profiles[id][1],
    variation: 35,
    seed: 71,
    opacity: 100,
    mode: 2,
    points: [origin, [910 + 317 * Math.cos(a), 870 + 317 * Math.sin(a)]],
  };
  const plan = plans[profiles[id][0]],
    count = id === 8 ? 3 : plan.length;
  assert.deepEqual(fit(first, [], false, false).points, first.points);
  let list = [];
  for (let k = 0; k < count; k++) {
    const o = fit({ ...first, seed: 100 + k }, list, true, k !== 0);
    assert.equal(o.kind, 'brush');
    assert.deepEqual(o.points[0], origin);
    if (id !== 8) assert.equal(o.bloom.index, k);
    for (let mode = 0; mode < modes.length; mode++) {
      const g = geometry({ ...o, mode });
      assert.ok(g.edge.flat().every(Number.isFinite));
      assert.deepEqual(g.edge, geometry({ ...JSON.parse(JSON.stringify(o)), mode }).edge);
    }
    list = insertAt(list, insertionIndex(list, o), o);
  }
  if (id === 8) continue;
  assert.equal(guide(first, list).next, -1);
  const missing = Math.floor(count / 2);
  const rest = list.filter((o, k) => k !== missing).reverse();
  assert.equal(fit(first, rest, true, true).bloom.index, missing);
  const hand = rotatePart(first, -118);
  assert.equal(fit(hand, list, true, false), hand);
  if (centerRatio[id]) {
    const center = fit(first, list, true, true);
    assert.equal(center.kind, 'center');
    assert.ok(Math.abs(center.radius - 317 * centerRatio[id]) < 1e-6);
    assert.equal(fit(first, list.concat(center), true, true), null);
    assert.equal(insertionIndex(list.concat(center), first), list.length);
    list.push(center);
  } else assert.equal(fit(first, list, true, true), null);
  assert.equal((svg(list).match(/<g opacity=/g) || []).length, list.length);
  assert.equal(
    guide(first, [
      {
        ...list[0],
        points: [
          [120, 120],
          [120, 380],
        ],
      },
    ]),
    null,
  );
  const leaf = { ...first, kind: 'leaf', id: 30 };
  assert.equal(fit(leaf, list, true, true), leaf);
}
console.log(
  '31 complete flower plans passed all seventeen media, single-part insertion, centers, freehand, layer order, erasing, persistence and SVG checks',
);
