import assert from 'node:assert/strict';
import test from 'node:test';
import { redRose, rosePlan } from '../src/catalog/rose.js';
import { flowerIds } from '../src/catalog/species.js';
import { dist } from '../src/core/math.js';
import { modes, naturalColors } from '../src/editor/state.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { bloomGuide, guideStroke } from '../src/guides/bloom.js';
import { decodeDrawing, encodeDrawing } from '../src/model/drawing.js';
import { insertionIndex } from '../src/model/layers.js';
import { vectorFile } from '../src/export/svg.js';

const first = {
  kind:'brush', id:redRose, species:redRose, color:naturalColors(redRose).brush,
  points:[[500,800],[500,460]], seed:9801, variation:100, size:100, opacity:100,
};

test('Red Rose follows an upward gesture with one editable fold per tap or repeated drag', () => {
  assert.equal(flowerIds[flowerIds.indexOf(1)+1], redRose);
  for (const tap of [true, false]) {
    const list = [];
    for (let index=0; index<rosePlan.length; index++) {
      const part = guideStroke({...first, seed:931*index}, list, true, tap && index>0);
      assert.equal(part.bloom.index, index);
      assert.ok(part.points.at(-1)[1] < 650);
      for (const mode of modes.keys()) {
        const g = petalGeometry({...part,mode});
        assert.ok(dist(g.pt(0,1),first.points[0]) < .001);
        assert.ok(dist(g.pt(1,-1),part.points.at(-1)) < .001);
      }
      list.push(part);
    }
    assert.equal(guideStroke(first, list, true, true), null);
    const center = {...first, kind:'center', points:[first.points[0]]};
    assert.equal(guideStroke(center, list, true, true), null);
    const petals = list.slice(1);
    const restoredBud = guideStroke(center, petals, true, true);
    const guide = bloomGuide(first, petals);
    assert.equal(restoredBud.bloom.index, 0);
    assert.ok(Math.abs(dist(...restoredBud.points) - guide.length) < 1e-6);
    assert.equal(insertionIndex(petals, restoredBud), 0);
    assert.equal(insertionIndex([restoredBud], petals[0]), 1);
    const drawing = {items:list, mode:9, options:{9:{mist:148}}, savedDrawing:null};
    const restored = decodeDrawing(encodeDrawing(drawing,'Rose'),modes);
    assert.deepEqual(restored.items,list);
    assert.deepEqual(restored.options,drawing.options);
    assert.equal(restored.mode,9);
    const svg = vectorFile(list);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    assert.equal(svg.match(/<g opacity=/g).length,rosePlan.length);
  }
});

test('Center paints the first rolled bud and Petal continues with the first wrap', () => {
  const center = {...first, kind:'center', color:naturalColors(redRose).center};
  for (const snap of [true, false]) {
    for (const points of [first.points, [[500,800],[552,620],[518,470]]]) {
      const bud = guideStroke({...center, points}, [], snap, false);
      const petal = guideStroke({...first, points}, [], true, false);
      assert.deepEqual(bud, petal);
      assert.equal(vectorFile([bud]), vectorFile([petal]));
      for (const mode of modes.keys()) {
        assert.deepEqual(petalGeometry({...bud, mode}).edge, petalGeometry({...petal, mode}).edge);
      }
    }
    const tap = guideStroke({...center, points:[first.points[0]]}, [], snap, true);
    assert.deepEqual(tap.points, [[500,800],[500,580]]);
    const list = [tap];
    for (let index=1; index<rosePlan.length; index++) {
      const wrap = guideStroke(first, list, true, true);
      assert.equal(wrap.bloom.index, index);
      list.push(wrap);
    }
    assert.equal(guideStroke(first, list, true, true), null);
  }
});
