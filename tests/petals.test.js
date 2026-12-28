import assert from 'node:assert/strict';
import { profiles } from '../src/catalog/species.js';
import { petalForms as forms } from '../src/catalog/forms.js';
import { petalGeometry as geometry } from '../src/geometry/shape.js';
import { petalPigment as pigment } from '../src/render/pigment.js';
import { petalBend as bend } from '../src/geometry/petal.js';
import { axis } from '../src/geometry/axis.js';
import { vectorFile as svg } from '../src/export/svg.js';

const S = [
  [0, 0],
  [90, 64],
  [180, 0],
  [270, -64],
  [360, 0],
];
const reverse = S.map(([x, y]) => [x, -y]);
assert.ok(bend(S, axis(S)) > 100);
assert.ok(bend(reverse, axis(reverse)) < -100);
assert.ok(
  Math.abs(
    bend(
      [
        [0, 0],
        [180, 65],
        [360, 0],
      ],
      axis(S),
    ),
  ) < 1e-8,
);
const all = [];
for (let id = 0; id < 30; id++) {
  const o = {
    kind: 'brush',
    species: id,
    id,
    size: 100,
    variation: 74,
    seed: 3554,
    color: profiles[id][1],
    opacity: 95,
    points: S,
    mode: 2,
  };
  const g = geometry(o),
    marks = pigment(o, g);
  assert.ok(forms[profiles[id][0]]);
  const mirrored = geometry({ ...o, points: reverse });
  assert.ok(g.pt(0.25, 0)[1] > mirrored.pt(0.25, 0)[1] + 60);
  assert.ok(g.pt(0.75, 0)[1] < mirrored.pt(0.75, 0)[1] - 60);
  assert.deepEqual(g.left[0], g.right[0]);
  assert.deepEqual(g.left.at(-1), g.right.at(-1));
  for (const mode of [0, 1, 2, 3]) {
    const medium = { ...o, mode },
      other = geometry(medium);
    assert.deepEqual(pigment(medium, other), marks);
    for (const t of [0.1, 0.45, 0.85]) assert.deepEqual(g.pt(t, 0.62), other.pt(t, 0.62));
  }
  for (const size of [20, 200])
    for (const seed of [0, 22, 4294967295]) {
      const blade = geometry({ ...o, size, variation: 100, seed });
      for (const t of [0.05, 0.3, 0.64, 0.93, 0.99]) {
        const left = blade.pt(t, -1),
          right = blade.pt(t, 1);
        assert.ok(right[1] > left[1], profiles[id][0]);
        assert.ok(left.concat(right).every(Number.isFinite));
      }
    }
  if (id === 6) assert.ok(marks.spots.length > 20 && marks.spots.every(([, s]) => Math.abs(s) >= 0.13));
  if (id === 7) assert.equal(marks.spots.length, 49);
  if (id === 24) assert.ok(marks.veins.some((v) => !v.major));
  if (id === 0) assert.equal(marks.spots.length, 0);
  const fixed = { ...o, variation: 0 };
  const other = { ...fixed, seed: 531 };
  assert.deepEqual(pigment(fixed, geometry(fixed)), pigment(other, geometry(other)));
  all.push(o);
}
const vector = svg(all);
assert.ok(!/NaN|undefined|Infinity|<image/.test(vector));
assert.equal(vector, svg(all));
console.log(
  'Passed surface anchors, S bends, extreme widths, pigment placement, SVG and 30 profiles × 4 media',
);
