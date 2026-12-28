import assert from 'node:assert/strict';
import test from 'node:test';
import { redRose, rosePlan } from '../src/catalog/rose.js';
import { flowerIds } from '../src/catalog/species.js';
import { dist } from '../src/core/math.js';
import { modes, naturalColors } from '../src/editor/state.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { guideStroke } from '../src/guides/bloom.js';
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
    const center = guideStroke({...first,kind:'center',points:[first.points[0]]}, list, true, true);
    assert.equal(center.radius, 340);
    assert.equal(insertionIndex(list,center),1);
    assert.equal(insertionIndex([list[0],center],list[1]),2);
    list.splice(1,0,center);
    const drawing = {items:list, mode:9, options:{9:{mist:148}}, savedDrawing:null};
    const restored = decodeDrawing(encodeDrawing(drawing,'Rose'),modes);
    assert.deepEqual(restored.items,list);
    assert.deepEqual(restored.options,drawing.options);
    assert.equal(restored.mode,9);
    const svg = vectorFile(list);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    assert.equal(svg.match(/<g opacity=/g).length,8);
  }
});
