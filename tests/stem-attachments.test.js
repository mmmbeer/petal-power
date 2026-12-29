import test from 'node:test';
import assert from 'node:assert/strict';
import { redRose } from '../src/catalog/rose.js';
import { flowerIds } from '../src/catalog/species.js';
import { dist } from '../src/core/math.js';
import { vectorFile } from '../src/export/svg.js';
import { stemGeometry, stemFrame, stemWidth } from '../src/geometry/stem.js';
import { independent, leafAngle, nearestJoint, removeParts, relinkCopies, setJoint } from '../src/model/attachments.js';
import { decodeDrawing, encodeDrawing } from '../src/model/drawing.js';
import { flowers, rotation, updateParts } from '../src/model/selection.js';
import { arrange } from '../src/model/layers.js';
import { reshape, rotatePart, withStemWidth } from '../src/model/transform.js';

const stem = {
  freehand: true, kind: 'stem', species: redRose, size: 100, color: '#357860',
  variation: 100, mode: 2, opacity: 100, seed: 231,
  points: [[300, 800], [300, 500], [300, 200]],
};

function attach(items, raw) {
  const joint = nearestJoint(items, raw, 12);
  const [x, y] = joint.point;
  const leaf = { ...stem, freehand: false, id: 30, kind: 'leaf',
    points: [joint.point, [x + 80, y - 10], [x + 130, y - 65]] };
  return setJoint([...items, leaf], items.length, joint);
}

test('species-specific margins share the same axis and export deterministically', () => {
  const smooth = stemGeometry({ ...stem, species: 8 });
  const special = [1, redRose, 4, 5, 12];
  for (const species of flowerIds) {
    const o = { ...stem, species };
    const g = stemGeometry(o);
    assert.deepEqual(g.path, smooth.path);
    if (!special.includes(species)) {
      assert.deepEqual(g.stalk, smooth.stalk);
      continue;
    }
    assert.deepEqual(g.stalk, stemGeometry(o).stalk);
    assert.notDeepEqual(g.stalk, smooth.stalk);
    assert.deepEqual(g.stalk, g.edge);
    const extent = Math.max(...g.stalk.map(([x]) => Math.abs(x - 300)));
    assert.ok(extent > 7.6 && extent < 36);
    if (species === 1 || species === redRose) assert.ok(extent > 16);
    assert.doesNotMatch(vectorFile([o]), /NaN|Infinity|undefined/);
  }
});

test('snap to the closest point, prefer the top layer, ignore other foliage', () => {
  const vine = { ...stem, kind: 'vine' };
  const items = [stem, vine, { ...stem, kind: 'leaf' }];
  const joint = nearestJoint(items, [305, 563], 10);
  assert.equal(joint.parent, vine);
  assert.ok(dist(joint.point, [300, 563]) < 1e-6);
  assert.equal(nearestJoint(items, [320, 563], 10), null);
  assert.ok(Math.cos(leafAngle(joint, [305, 563])) > 0);
  assert.ok(Math.cos(leafAngle(joint, [295, 563])) < 0);
});

test('a saved attachment follows curve edits, rotation and translation after reorder', () => {
  for (const freehand of [true, false]) {
    const parent = { ...stem, freehand, curl: 29, points: [[300,800],[390,500],[310,200]] };
    const base = stemFrame(parent).spine(.425);
    const paired = attach([parent], base);
    assert.ok(dist(paired[1].points[0], base) < .2);
    assert.equal(parent.stemId, undefined);
    const saved = encodeDrawing({ items: paired, mode: 2 }, 'Rose');
    const restored = decodeDrawing(saved, ['a','b','c']).items;
    const items = arrange(restored, [restored[1]], 'back').list;
    const [leaf, stalk] = items;
    const edits = [reshape(stalk, 'bend1', [52, 0]), rotatePart(stalk, 75),
      { ...stalk, curl: -76 }, reshape(stalk, 'move', [15, 32])];
    for (const next of edits) {
      const [moved] = updateParts({ items, selection: [1] }, () => next);
      assert.ok(dist(moved.points[0], stemFrame(next).spine(leaf.attachment.t)) < 1e-6);
      assert.ok(Math.abs(dist(moved.points[0], moved.points[2]) - dist(leaf.points[0], leaf.points[2])) < 1e-6);
      assert.equal(items[0], leaf);
    }
  }
});

test('identical seeds, multiple leaves, duplication, detaching and deletion are independent', () => {
  const twin = independent(reshape(stem, 'move', [90, 0]));
  let items = attach([stem, twin], [305, 587]);
  items = attach(items, [390, 530]);
  items = attach(items, [299, 342]);
  assert.notEqual(items[0].stemId, items[1].stemId);
  const moved = updateParts({ items, selection: [0] }, o => reshape(o, 'move', [20, 0]));
  assert.equal(moved[3], items[3]);
  assert.equal(moved[2].points[0][0], 320);
  assert.equal(moved[4].points[0][0], 320);
  assert.equal(independent(items[0]).stemId, undefined);
  assert.equal(independent(items[2]).attachment, undefined);
  assert.equal(setJoint(items, 2, null)[2].attachment, undefined);
  const rest = removeParts(items, [0]);
  assert.equal(rest[1].attachment, undefined);
  assert.deepEqual(rest[1].points, items[2].points);
  assert.equal(rest[2], items[3]);
  assert.equal(rest[3].attachment, undefined);
});

test('flower edits move leaves once and copied flowers have independent joints', () => {
  const head = { kind: 'brush', points: [[300, 200], [340, 110]] };
  const items = attach([stem, head], [302, 520]);
  const selection = flowers(items)[0].indices;
  assert.deepEqual(selection, [0, 1, 2]);
  const before = { items, selection, selected: 1 };
  const moved = updateParts(before, o => reshape(o, 'move', [24, 24]));
  assert.ok(dist(moved[2].points[0], [324, 544]) < 1e-6);
  const rotated = updateParts(before, rotation(before, 70));
  assert.ok(dist(rotated[2].points[0], stemFrame(rotated[0]).spine(items[2].attachment.t)) < 1e-6);
  const copy = relinkCopies(items, moved);
  assert.notEqual(copy[0].stemId, items[0].stemId);
  assert.equal(copy[2].attachment.id, copy[0].stemId);
  assert.equal(relinkCopies(items, [moved[2]])[0].attachment, undefined);
  assert.deepEqual(flowers([...items, ...copy]).map(g => g.indices), [[0, 1, 2], [3, 4, 5]]);
  const nudge = updateParts({ items, selection: [2] }, o => reshape(o, 'move', [1, 0]));
  assert.equal(nudge[2].attachment, undefined);
});

test('width scales both edges without moving the curve or resizing vine leaves', () => {
  for (const kind of ['stem', 'vine']) for (const freehand of [false, true]) {
    const source = { ...stem, kind, freehand, size: 75, bend1: 8, bend2: -12, curl: 0 };
    assert.equal(stemWidth(source), 75);
    const thin = stemGeometry(withStemWidth(source, 20));
    const wide = stemGeometry(withStemWidth(source, 200));
    for (const t of [.05, .43, .8]) {
      assert.deepEqual(thin.pt(t), wide.pt(t));
      const span = g => dist(g.pt(t, -1), g.pt(t, 1));
      assert.ok(Math.abs(span(wide) / span(thin) - 10) < 1e-8);
    }
    assert.deepEqual(thin.parts.map(p => p.edge), wide.parts.map(p => p.edge));
    assert.notEqual(vectorFile([source]), vectorFile([withStemWidth(source, 200)]));
  }
});

test('group width preserves attachments, unrelated strokes and the undo snapshot', () => {
  const items = attach([stem], [300, 500]);
  items.push({ ...stem, kind: 'vine', size: 65 }, stem);
  const changed = updateParts({ items, selection: [0, 1, 2] }, o => withStemWidth(o, 155));
  assert.equal(changed[1], items[1]);
  assert.ok(changed[1].attachment);
  assert.equal(changed[3], stem);
  assert.deepEqual(items.map(stemWidth), [100, undefined, 65, 100]);
  const saved = encodeDrawing({ items: changed }, 'Garden');
  assert.deepEqual(decodeDrawing(saved, []).items.map(stemWidth), [155, undefined, 155, 100]);
});
