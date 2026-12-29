import assert from 'node:assert/strict';
import test from 'node:test';
import { flowerIds, profiles } from '../src/catalog/species.js';
import { dist } from '../src/core/math.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { defaultValue, readOptions, samePaint } from '../src/media/options.js';
import { coilFrame, looseCoil } from '../src/render/craft/quilling.js';

function blade(id, kind) {
  return petalGeometry({
    kind, id: kind === 'leaf' ? 30 : id, species: id, mode: 13, seed: 31+id,
    color: profiles[id][1], size: 113, variation: 88, points: [[37,297],[65,122],[210,60]],
  });
}

test('the outside winding fits both real margins, including notches and teeth', () => {
  for (const id of flowerIds) for (const kind of ['brush','leaf']) {
    const g = blade(id,kind);
    for (const part of g.parts || [g]) {
      const point = coilFrame(part,.11,-.15);
      // The boundary of the disk must land on the drawn edge even
      // when a coil has an eccentric eye and a sideways lean.
      for (let i=0;i<=60;i++) {
        const a = Math.PI*i/60;
        for (const sign of [-1,1]) {
          const p = point(sign*Math.sin(a),Math.cos(a));
          const edge = sign<0 ? part.left : part.right;
          assert.ok(edge.some((b,j) => {
            if (!j) return false;
            const start = edge[j-1];
            return dist(start,p)+dist(p,b)-dist(start,b) < 1e-6;
          }),profiles[id][0]);
        }
      }
    }
  }
});

test('the strip tucks into the pinch and leaves at most one pitch beside the rim', () => {
  for (const turns of [1,4,13,30]) for (const draft of [true,false]) {
    const path = looseCoil((x,y)=>[x,y],turns,draft);
    assert.ok(dist(path[0],[0,0]) < 1e-8);
    assert.ok(dist(path.at(-1),[0,-1]) < 1e-8);
    const count = (path.length-1)/turns;
    for (const p of path.slice(-count)) assert.ok(1-Math.hypot(...p) <= 1/turns+1e-8);
    for (const id of flowerIds) {
      const g = blade(id,'brush');
      const coil = looseCoil(coilFrame(g,.12,.16),turns,draft);
      assert.ok(coil.every(([x,y])=>Number.isFinite(x+y)));
      assert.ok(dist(coil.at(-1),g.left[0]) < .001);
    }
  }
});

test('lower layer visibility is bounded and changing it repaints existing layers', () => {
  const state = value => ({mode:13,options:readOptions({13:{showThrough:value}})});
  assert.equal(defaultValue('showThrough'),35);
  assert.equal(state(-1).options[13].showThrough,0);
  assert.equal(state(101).options[13].showThrough,100);
  assert.equal(samePaint(state(25),state(25)),true);
  assert.equal(samePaint(state(25),state(75)),false);
});
