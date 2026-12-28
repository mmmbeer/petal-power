import { modes } from '../src/editor/state.js';
import { controls } from '../src/media/options.js';
import assert from 'node:assert/strict';
import { Media } from '../src/media/finish.js';

const W = 147,
  H = 117;
function sample(x, y) {
  if (x < 8 || y < 8 || x >= W - 8 || y >= H - 8) return [0, 0, 0, 0];
  const dark = x > 40 + Math.sin(y * 0.08) * 18;
  return [dark ? 45 : 200, 50 + (x % 23), dark ? 132 : 60, y < 36 ? 80 : 255];
}
function render(mode, x, y, w, h, src = sample, options) {
  const pad = Media.reach[mode],
    width = w + 2 * pad,
    height = h + 2 * pad;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) pixels.set(src(x + i - pad, y + j - pad), 4 * (j * width + i));
  return Media.finish({ mode, options, x, y, w: width, h: height, pixels });
}
assert.equal(controls.length, modes.length);
for (let i = 0; i < modes.length; i++) {
  const full = render(i, 0, 0, W, H);
  assert.deepEqual(render(i, 0, 0, W, H), full);
  for (let y = 0; y < H; y += 39)
    for (let x = 0; x < W; x += 49) {
      const part = render(i, x, y, 49, 39);
      for (let j = 0; j < 39; j++) {
        const offset = 4 * ((y + j) * W + x);
        assert.deepEqual(part.slice(j * 196, (j + 1) * 196), full.slice(offset, offset + 196));
      }
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const s = sample(x, y),
        k = (y * W + x) * 4;
      if (!s[3]) {
        if (i !== 9) assert.equal(full[k + 3], 0);
      }
      else assert.ok(full[k + 3] > 0 && full[k + 3] <= s[3]);
      if (i === 2) assert.deepEqual(Array.from(full.slice(k, k + 4)), s);
    }
  // Only neighboring colors change. A static texture would fail this test.
  const flat = () => [115, 94, 80, 255],
    step = (x, y) => (x > 68 ? [253, 210, 220, 255] : flat());
  const a = render(i, 0, 0, W, H, flat),
    b = render(i, 0, 0, W, H, step);
  let changes = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x <= 68; x++)
      for (let c = 0; c < 4; c++) {
        const k = (y * W + x) * 4 + c;
        if (a[k] !== b[k]) {
          assert.ok(x > 68 - Media.reach[i]);
          changes++;
        }
      }
  assert.equal(changes > 0, i !== 2);
  console.log(modes[i], 'passed coverage, repeatability, crop and edge response');
}
// A flatter field should retain paper tooth without the old white scratches.
// Darker layers fill more of the tooth than a light underdrawing.
function pencilField(value) {
  const image = render(1, 0, 0, W, H, () => [value, value, value, 255]);
  let sum = 0,
    low = 255,
    high = 0;
  for (let k = 3; k < image.length; k += 4) {
    low = Math.min(low, image[k]);
    high = Math.max(high, image[k]);
    sum += image[k];
  }
  assert.ok(high - low > 12);
  return { low, average: sum / (W * H) };
}
const deep = pencilField(47),
  soft = pencilField(201);
assert.ok(deep.low >= 180 && soft.low >= 130);
assert.ok(deep.average > soft.average + 12);
console.log('Passed pencil texture, minimum coverage and burnished shadows');

for (const [mode, keys] of [
  [0, ['granulation', 'pooling']],
  [1, ['grain', 'pressure']],
  [3, ['relief', 'gloss']],
  ...controls.slice(4).map((fields,i) => [i + 4, Object.keys(fields)]),
]) {
  const baseline = render(mode, 0, 0, W, H);
  for (const key of keys) {
    assert.deepEqual(render(mode, 0, 0, W, H, sample, { [key]: 100 }), baseline);
    const custom = { [key]: 175 };
    const full = render(mode, 0, 0, W, H, sample, custom);
    assert.notDeepEqual(full, baseline, key + ' changes the result');
    const crop = render(mode, 18, 24, 52, 35, sample, custom);
    for (let y = 0; y < 35; y++) {
      const i = ((24 + y) * W + 18) * 4;
      assert.deepEqual(crop.slice(208 * y, 208 * (y + 1)), full.slice(i, i + 208));
    }
  }
}

const mist = render(9, 0, 0, W, H);
const clean = render(9, 0, 0, W, H, sample, { mist: 0 });
let outside = 0;
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (sample(x,y)[3]) continue;
    const k = 4*(y*W+x)+3;
    assert.equal(clean[k],0);
    if (mist[k]) outside++;
  }
assert.ok(outside > 0, 'spray carries pigment outside the painted edge');
