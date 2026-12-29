import assert from 'node:assert/strict';
import { Watercolor as wc } from '../src/wash/dry.js';
import { petalGeometry as geometry } from '../src/geometry/shape.js';

assert.equal(wc.amount({}), 0.58);
assert.equal(wc.amount({ water: 0 }), 0);
assert.equal(wc.amount({ water: 100 }), 1);

// A spot of pigment on a flat, wet strip must travel with the brush and
// conserve each pigment, including at dry boundaries.
function spot(direction, wet = 1, gap = false, paperBleed) {
  const w = 17,
    h = 9,
    n = w * h,
    k = w * 4 + 8;
  const field = (value) => new Float32Array(n).fill(value);
  const fields = {
    mask: field(1),
    water: field(wet),
    flowX: field(direction),
    flowY: field(0),
    front: field(0),
    mobile: new Float32Array(n * 3),
  };
  const ink = [1, 0.5, 0.25];
  fields.mobile.set(ink, 3 * k);
  if (gap) for (let i = 9; i < n; i += w) fields.mask[i] = 0;
  const stain = wc.settle(fields, w, h, 8, paperBleed);
  const mass = [0, 0, 0];
  let moment = 0;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      const value = stain[3 * i + c];
      assert.ok(value >= 0 && Number.isFinite(value));
      if (gap && i % w >= 9) assert.equal(value, 0);
      mass[c] += value;
    }
    moment += ((i % w) - 8) * stain[3 * i];
  }
  mass.forEach((v, i) => assert.ok(Math.abs(v - ink[i]) < 1e-5));
  return moment;
}
assert.equal(spot(1, 0), 0);
assert.equal(spot(1, 1, false, 0), 0);
assert.equal(spot(1, 1, false, 100), spot(1));
assert.ok(spot(1, 1, false, 50) < spot(1));
assert.ok(spot(1) > 0.12 && spot(-1) < -0.12);
spot(1, 1, true);

// A translated stroke has the same wash. Changing water or the seed
// affects that wash, and switching variation off freezes the seed.
const o = {
  kind: 'brush',
  id: 0,
  species: 0,
  color: '#fe4a49',
  points: [
    [4, 28],
    [16, 6],
    [32, 28],
  ],
  size: 95,
  opacity: 100,
  mode: 0,
  variation: 42,
  seed: 3571,
};
function load(opts = {}, x = 0, y = 0) {
  const brush = { ...o, ...opts, points: o.points.map(([a, b]) => [a + x, b + y]) };
  const p = new Uint8ClampedArray(36 * 36 * 4).fill(190);
  return wc.load(p, 36, 36, brush, geometry(brush), x, y, 1, 1);
}
const initial = load();
assert.deepEqual(initial, load({ water: 58 }));
assert.deepEqual(initial, load({}, 20, 31));
assert.notDeepEqual(initial.water, load({ seed: 98 }).water);
assert.deepEqual(load({ variation: 0 }), load({ variation: 0, seed: 98 }));
assert.ok(load({ water: 0 }).water.every((x) => x === 0));
assert.ok(load({ water: 100 }).front.some((x) => x > 0.15));
assert.ok(initial.flowY.some((y) => y > 0.1) && initial.flowY.some((y) => y < -0.1));
console.log(
  'Passed directional flow, pigment conservation, wet boundaries, brush curvature, water load and repeatability',
);
