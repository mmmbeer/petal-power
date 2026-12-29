import assert from 'node:assert/strict';
import test from 'node:test';
import { dist, interpolate } from '../src/core/math.js';
import { fitStem, canSmooth } from '../src/geometry/stem-path.js';
import { drawable, fitRunner, runnerPath } from '../src/geometry/runner.js';
import { stemGeometry } from '../src/geometry/stem.js';
import { nearestJoint, setJoint, relinkCopies, removeParts } from '../src/model/attachments.js';
import { flowers, updateParts } from '../src/model/selection.js';
import { reshape, rotatePart } from '../src/model/transform.js';
import { vectorFile } from '../src/export/svg.js';
import { encodeDrawing, decodeDrawing } from '../src/model/drawing.js';

const zigzag = [
  [162,429], [81,393], [246,365], [160,350], [119,323], [200,275], [97,250],
  [90,233], [175,175], [154,160], [192,132], [152,94], [166,52],
].map(p => p.map(v => v * 2.5));

function stem(samples) {
  return { kind: 'stem', freehand: true, smoothStem: true, points: fitStem(samples),
    species: 31, seed: 932, color: '#31783b', opacity: 100, size: 100, variation: 100 };
}

function checkProgress(o) {
  const { path, len, controls } = runnerPath(o);
  assert.deepEqual(path[0], o.points[0]);
  assert.deepEqual(path.at(-1), o.points.at(-1));
  assert.ok(controls.length <= 6);
  const [x,y] = path[0], [X,Y] = path.at(-1);
  for (let i = 1; i < path.length; i++) {
    const [u,v] = path[i], [a,b] = path[i-1];
    assert.ok((u-a)*(X-x) + (v-b)*(Y-y) > 0);
  }
  assert.ok(len < dist(path[0], path.at(-1)) * 1.6);
}

test('repeated switchbacks become a broad stem while vines keep the gesture', () => {
  const smooth = stem(zigzag), vine = { ...smooth, kind: 'vine', points: fitRunner(zigzag) };
  checkProgress(smooth);
  const g = stemGeometry(smooth);
  assert.equal(g.controls.length, 4);
  assert.ok(g.len < 1.03 * dist(g.origin, g.tip));
  assert.ok(g.path.length > 300);
  assert.ok(stemGeometry(vine).controls.length > 20);
  assert.ok(stemGeometry(vine).len > g.len * 2);
  for (let i = 0; i <= 100; i++) {
    const p = g.pt(i / 100);
    const joint = nearestJoint([smooth], p, 1);
    assert.ok(joint && dist(joint.point, p) < 1e-6);
  }
});

test('sparse, dense and uneven sampling agree, retaining intentional arcs and S curves', () => {
  for (const turns of [1, 2]) {
    const arc = Array.from({length: 41}, (_, i) =>
      [200 + 70 * Math.sin(turns * Math.PI * i / 40), 1200 - i * 25]);
    const dense = arc.flatMap((p,i) => {
      const n = i % 3 ? 3 : 65;
      return i ? Array.from({length: n}, (_,j) => interpolate(arc[i-1], p, (j+1)/n)) : [p];
    });
    const a = stem(arc), b = stem(dense);
    a.points.forEach((p, i) => assert.ok(dist(p, b.points[i]) < 1e-6));
    const path = runnerPath(a);
    assert.ok(path.sample(.25)[0] > 235);
    assert.ok(turns === 2 ? path.sample(.75)[0] < 165 : path.sample(.75)[0] > 235);
  }
});

test('extreme edits and curl cannot fold a stem back on itself', () => {
  for (const length of [50, 350, 900, 1500, 2200]) {
    let o = stem([[50, 5], [350, 1250], [100, 15], [50, 5+length]]);
    for (let i = 1; i < o.points.length - 1; i++)
      o = reshape(o, 'bend'+i, [i%2 ? 5000 : -5000, 5000]);
    for (const curl of [-100, 0, 100]) {
      const turned = rotatePart({ ...o, curl }, 118);
      checkProgress(turned);
      checkProgress(reshape(turned, 'tip', [140, -230]));
      assert.doesNotMatch(vectorFile([turned]), /NaN|Infinity|undefined/);
    }
  }
  assert.equal(drawable(stem([[0,0],[100,100],[0,0]])), false);
});

test('old strokes retain their shape until smoothed, attached leaves follow the new curve', () => {
  const old = { ...stem(zigzag), smoothStem: false, points: fitRunner(zigzag) };
  assert.ok(canSmooth(old));
  const joint = nearestJoint([old], runnerPath(old).sample(.31), 1);
  const leaf = {kind:'leaf', points:[joint.point, [780,490]]};
  const before = setJoint([old,leaf],1,joint);
  const next = updateParts({items:before, selection:[0]}, o =>
    ({...o, smoothStem:true, points:fitStem(runnerPath(o).path)}));
  assert.ok(!canSmooth(next[0]));
  assert.ok(dist(next[1].points[0],runnerPath(next[0]).sample(joint.t)) < 1e-6);
  assert.ok(before[0].points.length > 20);
  const saved = encodeDrawing({items:next, mode:2}, 'Stem');
  const restored = decodeDrawing(saved, ['a','b','c']).items;
  assert.deepEqual(restored,next);
});

test('branches follow edits in any layer order and keep their own leaves on detach', () => {
  const main = stem(zigzag);
  const joint = nearestJoint([main], runnerPath(main).sample(.518), 1);
  const branch = stem([joint.point, [600,500],[810,200]]);
  let items = setJoint([branch,main],0,joint);
  const node = nearestJoint(items,runnerPath(branch).sample(.71),1);
  const leaf = { kind:'leaf', points:[node.point, [850,270]] };
  items = setJoint([leaf,...items],0,node);
  const flower = {kind:'brush', points:[main.points.at(-1),[430,80]]};
  assert.deepEqual(flowers([...items,flower])[0].indices,[0,1,2,3]);
  assert.equal(nearestJoint(items, node.point, 100, items[2]),null);
  const moved = updateParts({ items, selection:[2] }, o => reshape(o,'bend1',[140,0]));
  for (let i=0; i<2; i++) {
    assert.ok(dist(moved[i].points[0],runnerPath(moved[i+1]).sample(moved[i].attachment.t)) < 1e-6);
    assert.ok(dist(moved[i].points[0],items[i].points[0]) > 1);
  }
  const copy = relinkCopies(items,items);
  assert.equal(copy[0].attachment.id, copy[1].stemId);
  assert.equal(copy[1].attachment.id, copy[2].stemId);
  const detached = removeParts(items,[2]);
  assert.equal(detached[1].attachment,undefined);
  assert.equal(detached[1].stemId,detached[0].attachment.id);
});
