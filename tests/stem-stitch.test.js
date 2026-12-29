import assert from 'node:assert/strict';
import test from 'node:test';
import { dist } from '../src/core/math.js';
import { stations, stemStitch } from '../src/render/craft/stem-stitch.js';

test('stem stitch spacing is independent of extra vertices and wraps the closing edge', () => {
  const edge = [[0,0],[60,0],[60,40],[0,40]];
  const holes = stations(edge,10,.25);
  assert.equal(holes.length,20);
  assert.deepEqual(stations([[0,0],[1,0],[54,0],...edge.slice(1),edge[0]],10,.25),holes);
  holes.forEach((p,i)=>assert.equal(dist(p,holes[(i+1)%holes.length]),10));
  assert.deepEqual(stations([[4,1],[4,1]],3,.2),[]);
});

test('corners get shorter stitches and a zero outline adds no marks', () => {
  const edge = [[0,0],[43,0],[43,37],[0,37]];
  const holes = stations(edge,10,.3);
  assert.ok(holes.length>16);
  assert.ok(holes.some(p=>dist(p,edge[1])<1));
  assert.equal(dist(holes[0],holes[1]),10);
  stemStitch({}, {outlineWidth:0}, edge, '#ff6677', 4);
});
