import assert from 'node:assert/strict';
import { petalGeometry as geo } from '../src/geometry/shape.js';
import { vectorFile as svg } from '../src/export/svg.js';
import { rotatePart as rotate, reshape, degrees } from '../src/model/transform.js';
import { insertAt, insertionIndex, arrange, flowerParts } from '../src/model/layers.js';
import { dist } from '../src/core/math.js';

const petal = {
  kind: 'brush',
  species: 0,
  id: 0,
  points: [
    [200, 400],
    [310, 385],
    [500, 400],
  ],
  color: '#fe4a49',
  mode: 2,
  variation: 55,
  size: 100,
  opacity: 100,
  seed: 44,
};
const center = { ...petal, kind: 'center', points: [[200, 400]], radius: 53 };
const leaf = { ...petal, kind: 'leaf', id: 30, color: '#247157' };
const different = { ...center, points: [[700, 800]] };
function add(list, item) {
  return insertAt(list, insertionIndex(list, item), item);
}
for (const a of [petal, center, leaf]) {
  const [b, c] = [petal, center, leaf].filter((o) => o !== a);
  for (const order of [
    [a, b, c],
    [a, c, b],
  ])
    assert.deepEqual(order.reduce(add, []), [leaf, petal, center]);
}
const next = { ...petal, seed: 16 };
const items = [leaf, petal, center, different];
assert.deepEqual(add(items, next), [leaf, petal, next, center, different]);
const group = flowerParts(items, petal);
assert.deepEqual(group, [petal, center]);
assert.deepEqual(arrange(items, group, 'front').list, [leaf, different, petal, center]);
assert.deepEqual(arrange(items, group, 'back').list, [petal, center, leaf, different]);
assert.deepEqual(arrange(items, [center], 'backward').list, [leaf, center, petal, different]);
assert.deepEqual(arrange(items, [petal], 'forward').list, [leaf, center, petal, different]);
assert.deepEqual(reshape(center, 'radius', [0, -10]).radius, 63);
assert.equal(degrees(rotate(center, 79)), 79);
assert.notEqual(svg([center]), svg([rotate(center, 79)]));
for (let species = 0; species < 30; species++)
  for (const base of [petal, leaf]) {
    const o = { ...base, species, id: base === leaf ? 30 : species },
      original = JSON.stringify(o);
    const bent = reshape(o, 'bend1', [0, 45]),
      both = reshape(bent, 'bend2', [0, -43]);
    const g = geo(o),
      b = geo(both);
    assert.ok(Math.abs(b.pt(1 / 3, 0)[1] - g.pt(1 / 3, 0)[1] - 45) < 1e-6);
    assert.ok(Math.abs(b.pt(2 / 3, 0)[1] - g.pt(2 / 3, 0)[1] + 43) < 1e-6);
    assert.deepEqual(reshape(o, 'move', [-4, 13]).points[0], [196, 413]);
    const tip = reshape(o, 'tip', [0, -300]);
    assert.deepEqual(tip.points[0], o.points[0]);
    assert.deepEqual(tip.points.at(-1), [500, 100]);
    const start = reshape(o, 'base', [11, -23]);
    assert.deepEqual(start.points.at(-1), o.points.at(-1));
    assert.ok(dist(start.points[0], [211, 377]) < 1e-6);
    for (const curl of [-100, 100])
      for (const mode of [0, 1, 2, 3]) {
        const edited = rotate({ ...both, curl, mode }, -63);
        assert.equal(degrees(edited), -63);
        assert.deepEqual(edited.points[0], o.points[0]);
        const shape = geo(edited);
        assert.ok(shape.edge.flat().every(Number.isFinite));
        assert.ok(dist(geo({ ...both, curl }).pt(0.3, 0), b.pt(0.3, 0)) > 10);
        assert.deepEqual(geo(JSON.parse(JSON.stringify(edited))).edge, shape.edge);
      }
    assert.equal(JSON.stringify(o), original);
    const vector = svg([both]);
    assert.ok(!/NaN|Infinity|undefined/.test(vector));
    assert.notEqual(vector, svg([o]));
  }
console.log(
  'Passed path edits, curl, rotation, persistence and vector export across 30 profiles, plus center and layer tests',
);

// Drag targets count remaining layers behind the drop. A moved part
// needs a fresh identity for repaint, while all untouched strokes keep theirs.
for (const selection of [[leaf], [different], [center], group, [leaf, different]]) {
  const rest = items.filter((o) => !selection.includes(o));
  for (let target = 0; target <= rest.length; target++) {
    const { list, moved } = arrange(items, selection, target);
    assert.deepEqual(list, insertAt(rest, target, ...selection));
    moved.forEach((item, i) => assert.notEqual(item, selection[i]));
    rest.forEach((item) => assert.ok(list.includes(item)));
    assert.deepEqual(items, [leaf, petal, center, different]);
  }
}
console.log('Passed layer drops at every position for single and grouped parts');
