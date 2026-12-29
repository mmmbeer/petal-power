import assert from 'node:assert/strict';
import test from 'node:test';
import { example } from '../src/editor/example.js';
import { snapshot, studio } from '../src/editor/state.js';
import { flowers, rotation, selectIndices, updateParts } from '../src/model/selection.js';
import { degrees, reshape } from '../src/model/transform.js';
import { dist } from '../src/core/math.js';

const stem = { kind: 'stem', size: 100, variation: 0, freehand: true,
  points: [[200, 600], [200, 500], [200, 400]] };
const petal = { kind: 'brush', points: [[200, 400], [400, 400]] };
const items = [
  stem,
  { kind: 'leaf', points: [[203, 542], [300, 480]] },
  { kind: 'leaf', points: [[280, 480], [200, 400]] },
  petal,
  { ...petal, points: [[300, 400], [100, 400]] },
  { ...petal, points: [[200, 400], [200, 300]] },
  { kind: 'center', points: [[200, 400]], radius: 40 },
];
const first = [0, 1, 3, 5, 6];

test('dots include attached foliage and ignore crossing petals and leaf tips', () => {
  assert.deepEqual(flowers(items).map(g => g.indices), [first, [4]]);
  const reversed = { ...stem, points: stem.points.toReversed() };
  assert.deepEqual(flowers([reversed, ...items.slice(1)])[0].indices, first);
  assert.equal(flowers(items)[0].index, 6);
  assert.equal(flowers(items.slice(0, 3)).length, 0);
  assert.equal(flowers(example()).length, 4);
});

test('Ctrl-click fills a partial selection, toggles the whole flower and preserves layer order', () => {
  const a = selectIndices([3, 4], first, true, 6);
  assert.deepEqual(a.selection, [0, 1, 3, 4, 5, 6]);
  assert.deepEqual(selectIndices(a.selection, first, true, 6), { selected: 4, selection: [4] });
  assert.deepEqual(selectIndices([4], [4], true, 4), { selected: -1, selection: [] });
  assert.deepEqual(selectIndices(first, [3], false, 3).selection, [3]);
});

test('undo snapshots preserve membership and original strokes across edits', () => {
  Object.assign(studio, { items, ...selectIndices([], first, false, 6) });
  const before = snapshot();
  studio.items = updateParts(before, item => ({ ...item, color: '#112233' }));
  assert.deepEqual(studio.items.flatMap((o, i) => o.color ? [i] : []), first);
  Object.assign(studio, selectIndices(first, [4], true, 4));
  Object.assign(studio, before);
  assert.deepEqual(studio.selection, first);
  assert.equal(studio.items[6].color, undefined);
  const moved = updateParts(before, item => reshape(item, 'move', [10, -5]));
  assert.deepEqual(moved[0].points.at(-1), [210, 395]);
  assert.deepEqual(flowers(moved)[0].indices, first);
  assert.equal(moved[4], items[4]);
});

test('group rotation keeps the stem joint, center and relative petal angles intact', () => {
  const before = { items, selected: 6, selection: first };
  const turned = updateParts(before, rotation(before, 90));
  assert.equal(degrees(turned[6]), 90);
  assert.deepEqual(turned[0].points.at(-1), [200, 400]);
  assert.ok(dist(turned[0].points[0], [0, 400]) < 1e-8);
  assert.deepEqual(turned[3].points[1], [200, 600]);
  assert.deepEqual(turned[5].points[1], [300, 400]);
  assert.equal(turned[4], items[4]);
  assert.deepEqual(flowers(turned)[0].indices, first);
});

test('a separately painted disk joins one bare bloom while keeping its original stem', () => {
  const center = { kind: 'center', species: 7, points: [[245, 420]], radius: 100 };
  const petals = [petal, items[5]].map(item => ({ ...item, species: 7 }));
  const adjacent = petals.map(item => reshape(item, 'move', [110, 0]));
  const drawing = [stem, center, ...petals, ...adjacent];
  assert.deepEqual(flowers(drawing).map(g => g.indices), [[0, 1, 2, 3], [4, 5]]);
  assert.deepEqual(flowers(drawing)[0].point, center.points[0]);
  const unrelated = { ...center, species: 1 };
  assert.equal(flowers([unrelated, ...petals]).length, 2);
  assert.equal(flowers([{ ...center, radius: 20 }, ...petals]).length, 2);
  const copy = [center, ...petals].map(o => reshape(o, 'move', [24, 24]));
  assert.deepEqual(flowers([center, ...petals, ...copy]).map(g => g.indices),
    [[0, 1, 2], [3, 4, 5]]);
});
