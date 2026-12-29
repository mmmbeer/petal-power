import assert from 'node:assert/strict';
import test from 'node:test';
import { flowerIds, profiles } from '../src/catalog/species.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { satinRows } from '../src/render/craft/satin.js';

test('satin stitches span both edges and stop at the gap in a divided tip', () => {
  const g = {
    origin: [0, 0], tip: [0, 80],
    edge: [[-20,0], [20,0], [20,80], [5,80], [5,40], [-5,40], [-5,80], [-20,80]],
  };
  const rows = satinRows(g, 4);
  assert.ok(rows.some(row => row.t > .5));
  for (const { start, end, t } of rows) {
    assert.equal(start[1], end[1]);
    assert.ok(Math.abs(start[1] - 80*t) < 1e-8);
    if (t < .5) assert.deepEqual([start[0], end[0]], [20, -20]);
    else if (start[0] > 0) assert.deepEqual([start[0], end[0]], [20, 5]);
    else assert.deepEqual([start[0], end[0]], [-5, -20]);
  }
});

test('satin rows rotate with each flower and stay crosswise through bends', () => {
  for (const id of flowerIds) {
    const angle = id * 2.4, x = Math.cos(angle), y = Math.sin(angle);
    const g = petalGeometry({
      id, species: id, kind: 'brush', mode: 10, size: 105, variation: 80, seed: id + 701,
      color: profiles[id][1], points: [[0,0],[160*x-54*y,160*y+54*x],[320*x,320*y]],
    });
    for (const draft of [true, false]) {
      const rows = satinRows(g, 3, draft);
      assert.ok(rows.length > 40, profiles[id][0]);
      for (const { start, end } of rows) {
        const dx = end[0] - start[0], dy = end[1] - start[1];
        assert.ok(Math.abs(dx*x + dy*y) < 1e-7, profiles[id][0]);
      }
    }
  }
});

test('turned satin fans without crossing and still stops on each side of a cleft', () => {
  const g = {
    origin: [200,300], tip: [200,400],
    edge: [[160,300],[240,300],[240,400],[210,400],[210,353],[190,353],[190,400],[160,400]],
  };
  const rows = satinRows(g,3,false,-.16,.32);
  const whole = rows.filter(({start,end})=>start[0]===240 && end[0]===160);
  assert.ok(whole.length>12);
  for (let i=1; i<whole.length; i++) {
    for (const key of ['start','end']) assert.ok(whole[i][key][1] > whole[i-1][key][1]);
  }
  for (const {start,end} of rows) {
    for (const p of [start,end]) {
      assert.ok([160,190,210,240].includes(p[0]) || [300,353,400].includes(p[1]));
    }
    if (Math.min(start[1],end[1])>353)
      assert.ok(start[0]<=190 || end[0]>=210, 'does not sew across the opening');
  }
  assert.ok(rows[0].start[1] > rows[0].end[1]);
  assert.ok(rows.at(-1).start[1] < rows.at(-1).end[1]);
});
