import assert from 'node:assert/strict';
import test from 'node:test';
import { flowerTap } from '../src/editor/flower-tap.js';
import { guideStroke } from '../src/guides/bloom.js';

const brush = { kind: 'brush', id: 0, species: 0, seed: 12 };
const origin = [900, 900];
const first = guideStroke({ ...brush, points: [origin, [900, 680]] }, [], true, true);

test('off-center finger taps complete one plumeria at different paper sizes', () => {
  for (const width of [150, 320, 390, 780, 1800]) {
    const unit = 1800 / width;
    const items = [first];
    for (const [dx, dy] of [[23, 5], [-18, 16], [0, -25], [-24, -7], [21, 14]]) {
      const raw = [900 + dx * unit, 900 + dy * unit];
      const tap = flowerTap('touch', brush, true, raw, items, unit);
      assert.equal(tap.base, origin);
      assert.equal(tap.drift, 8 * unit);
      const next = guideStroke({ ...brush, points: [tap.base, [900, 680]] }, items, true, true);
      items.push(next);
    }
    assert.deepEqual(items.slice(0, 5).map(o => o.bloom.index), [0, 1, 2, 3, 4]);
    assert.equal(items.at(-1).kind, 'center');
    assert.equal(flowerTap('touch', brush, true, [900 + 27 * unit, 900], items, unit).base, undefined);
  }
});

test('both tools prefer the closest compatible flower over nearby foliage', () => {
  const right = [1080, 900];
  const items = [first, { ...first, points: [right, [1080, 680]] },
    { kind: 'stem', species: 0, points: [[1000, 900], [1005, 900]] },
    { ...first, species: 2, id: 2, points: [[1000, 900], [1000, 680]] }];
  for (const kind of ['brush', 'center']) {
    const at = x => flowerTap('touch', { ...brush, kind }, true, [x, 900], items, 5).base;
    assert.equal(at(980), origin);
    assert.equal(at(1000), right);
  }
});

test('other inputs, free placement and foliage keep their original behavior', () => {
  for (const type of ['mouse', 'pen', undefined])
    assert.equal(flowerTap(type, brush, true, origin, [first], 5), null);
  assert.equal(flowerTap('touch', brush, false, origin, [first], 5), null);
  for (const kind of ['leaf', 'stem', 'vine'])
    assert.equal(flowerTap('touch', { kind }, true, origin, [first], 5), null);
});
