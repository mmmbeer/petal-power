import assert from 'node:assert/strict';
import { petalGeometry as geo } from '../src/geometry/shape.js';
import { vectorFile as svg } from '../src/export/svg.js';
import { rotatePart as rotate, reshape } from '../src/model/transform.js';
import { guideStroke } from '../src/guides/bloom.js';
import { insertionIndex as insert, flowerParts } from '../src/model/layers.js';
import { studioStudies } from '../src/studies/drawings.js';

const studies = studioStudies();
for (const { name, strokes } of studies) {
  const file = svg(strokes);
  assert.equal((file.match(/<g opacity=/g) || []).length, strokes.length);
  assert(!/NaN|undefined|Infinity|<image/.test(file));
  assert.equal(svg(JSON.parse(JSON.stringify(strokes))), file);
  console.log(name, strokes.length, 'editable layers');
}
const stem = {
  kind: 'stem',
  species: 0,
  color: '#337052',
  points: [
    [900, 1350],
    [440, 800],
    [900, 365],
  ],
  size: 120,
  opacity: 90,
  variation: 50,
  seed: 120,
};
const leaf = { ...stem, kind: 'leaf', id: 30 };
const petal = { ...stem, kind: 'brush', id: 0 };
for (const kind of ['stem', 'vine'])
  for (let species = 0; species < 30; species++) {
    const o = { ...stem, kind, species };
    assert.equal(insert([leaf, petal], o), 0);
    assert.equal(guideStroke(o, [petal], true, true), o);
    assert.equal(guideStroke(o, [petal], true, false), o);
    assert.equal(insert([o, petal], leaf), 1);
    assert.deepEqual(flowerParts([o, petal], petal), [petal]);
    for (let mode = 0; mode < 4; mode++) {
      const g = geo({ ...o, mode });
      assert.equal(g.parts.length > 0, kind === 'vine');
      assert(g.edge.flat().every(Number.isFinite));
      assert.deepEqual(g.pt(0, 0), o.points[0]);
      assert.deepEqual(g.pt(1, 0), o.points.at(-1));
      assert.notDeepEqual(geo(reshape({ ...o, mode }, 'bend1', [74, 0])).stalk, g.stalk);
      assert(!/NaN|Infinity|undefined/.test(svg([rotate({ ...o, mode }, 67)])));
    }
  }
console.log('Passed stem and vine geometry, editing, grouping, layers and vector export');
