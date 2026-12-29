import assert from 'node:assert/strict';
import test from 'node:test';
import { flowerIds, profiles, centerSpec } from '../src/catalog/species.js';
import { bloomPlans, centerRatio } from '../src/catalog/plans.js';
import { bloomGuide, guideStroke, startAngle } from '../src/guides/bloom.js';
import { nextTapHint, tapCaption, tapDemo } from '../src/guides/tap-demo.js';

function example(id) {
  const a = startAngle(id);
  return guideStroke({
    kind: 'brush', id, species: id, color: profiles[id][1], size: 100, variation: 32,
    mode: 2, seed: 632, opacity: 100, points: [[260, 260],
      [260 + Math.cos(a) * 176, 260 + Math.sin(a) * 176]],
  }, [], true, false);
}

test('the ghost places one part per tap at the same point for all flower profiles', () => {
  for (const id of flowerIds) {
    const first = example(id), saved = structuredClone(first);
    const { steps, duration } = tapDemo(first, true, centerSpec(id)[1]);
    const center = !!centerRatio[id];
    const count = id === 8 ? 4 : bloomPlans[profiles[id][0]].length;
    assert.equal(steps.length, count - 1 + Number(center));
    assert.equal(tapCaption(id, 'Click').includes('center'), center);
    assert.equal(tapCaption(id, 'Tap').includes('center'), center);
    assert.deepEqual(first, saved);
    for (const [i, { time, mark }] of steps.entries()) {
      assert(time > (steps[i - 1]?.time || 1100) && time < duration);
      assert.deepEqual(mark.points[0], first.points[0]);
      if (id === 8) assert.equal(mark.tulip.role, i === 2 ? 'front' : 'wing');
      else if (i === count - 1) assert.equal(mark.kind, 'center');
      else assert.equal(mark.bloom.index, i + 1);
    }
  }
});

test('snap off and other tools skip the repeat-tap lesson', () => {
  const first = example(0);
  assert.equal(tapDemo(first, false), null);
  for (const kind of ['leaf', 'stem', 'vine', 'center'])
    assert.equal(tapDemo({ ...first, kind }, true), null);
});

test('the live count handles missing petals and an existing center', () => {
  const first = example(0), list = [first];
  const hint = () => nextTapHint(bloomGuide(first, list), 0);
  assert.match(hint(), /4 petals \+ center/);
  const { steps } = tapDemo(first, true, '#abcdef');
  for (const { mark } of steps.slice(0, -1)) list.push(mark);
  assert.equal(hint(), 'Tap the ring to add the center');
  assert.equal(steps.at(-1).mark.color, '#abcdef');
  list.push(steps.at(-1).mark);
  assert.equal(hint(), '');
  list.splice(2, 1);
  assert.match(hint(), /1 petal left/);
});
