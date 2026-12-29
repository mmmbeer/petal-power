import { modes } from '../src/editor/state.js';
import { controls, defaultValue } from '../src/media/options.js';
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
  [0, ['granulation', 'pooling', 'paperBleed']],
  [1, ['grain', 'pressure']],
  [3, ['relief', 'gloss']],
  ...controls.slice(4).map((fields,i) => [i + 4, Object.keys(fields)]),
]) {
  const baseline = render(mode, 0, 0, W, H);
  for (const key of keys) {
    // These settings change the marks before the tile filter runs.
    if (['tileSize', 'groutWidth', 'groutColor', 'threadWidth', 'stitchLength', 'outlineWidth', 'paperThickness', 'edgeCurl', 'roughness',
      'translucency', 'turns', 'showThrough', 'stripWidth', 'wax', 'waxDetail', 'coverage', 'overlap', 'borderBlackness', 'borderThickness'].includes(key)) continue;
    assert.deepEqual(render(mode, 0, 0, W, H, sample, { [key]: defaultValue(key) }), baseline);
    const custom = { [key]: key === 'overpaint' ? '#ff5500' : key === 'paperType' ? 'construction' : 175 };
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

// Warm and cool pigments with the same luminance must stay separate.
const twoInks = x => x < 60 ? [248,0,0,255] : [0,100,0,255];
const cleanOil = render(3, 50, 10, 20, 10, twoInks, { relief: 0, gloss: 0 });
for (let i = 0; i < 200; i++) assert.equal(cleanOil[4*i + (i%20 < 10 ? 1 : 0)], 0);
const leftOil = render(3, 0, 0, W, H, sample, { angle: 180 });
const rightOil = render(3, 0, 0, W, H, sample, { angle: 0 });
assert.notDeepEqual(leftOil, rightOil);
for (let i = 3; i < leftOil.length; i += 4) assert.equal(leftOil[i], rightOil[i]);

// Light ink still leaves an impression between the carved cuts.
const pale = render(4, 0, 0, 64, 64, () => [255, 249, 211, 255]);
let deposit = 0;
for (let i = 3; i < pale.length; i += 4) deposit += pale[i];
assert.ok(deposit > 64 * 64 * 205, 'woodblock retains pale ink');

// A painted enamel boundary stays coloured. Only a lead strip should
// become metal, and its highlight should move with the lighting direction.
const panes = x => x < 40 ? [236, 102, 20, 255] : [22, 162, 237, 255];
const joined = x => Math.abs(x - 40) <= 2 ? [18, 24, 33, 255] : panes(x);
const enamel = render(8, 35, 16, 11, 1, panes);
const east = render(8, 35, 16, 11, 1, joined, { angle: 0 });
const west = render(8, 35, 16, 11, 1, joined, { angle: 180 });
assert.ok(enamel[16] > enamel[18] + 70 && enamel[22] > enamel[20] + 70);
assert.ok(east[22] < 75 && east[12] > west[12] && east[28] < west[28]);

// Measure mist without the discrete droplets against a straight stencil.
const stencil = x => x < 65 ? [180, 90, 60, 255] : [0, 0, 0, 0];
const sprayEdge = mist => render(9, 65, 0, 48, 1, stencil, { mist, spatter: 0 });
const fine = sprayEdge(100), wide = sprayEdge(200);
assert.ok(fine[3] > fine[19] && fine[19] > fine[39] && fine[39] > 0);
assert.deepEqual(Array.from(fine.slice(0, 3)), [180, 90, 60]);
assert.equal(fine[4 * 21 + 3], 0);
assert.ok(wide[4 * 21 + 3] > 0);
assert.equal(wide[4 * 40 + 3], 0);
console.log('Passed pale ink, lead and enamel separation, directional shine and mist falloff');

// Black metal retains a dark crown with a traveling highlight, even when a
// thick seam crosses the tile boundary. The highlight stays inside the lead.
const wideCame = x => Math.abs(x - 60) <= 7 ? [18, 24, 33, 255] : panes(x);
for (const angle of [0, 180]) {
  const lead = render(8, 53, 0, 15, 50, wideCame, { angle });
  const highlight = angle === 0 ? 2 : 12;
  let bright = 0;
  let black = 0;
  for (let y = 0; y < 50; y++) {
    bright += lead[(y * 15 + highlight) * 4 + 1];
    black += lead[(y * 15 + 7) * 4 + 1];
  }
  assert.ok(black / 50 < 40 && bright / 50 > 130);
  const right = render(8, 60, 0, 8, 50, wideCame, { angle });
  for (let y = 0; y < 50; y++)
    assert.deepEqual(right.slice(y * 32, y * 32 + 32), lead.slice(y * 60 + 28, (y + 1) * 60));
}
// Overpaint recolors the fluorescent fringe only, retaining coverage.
const edgeColors = options => render(9, 48, 0, 48, 32, stencil, options);
const turquoise = edgeColors({}), red = edgeColors({ overpaint: '#ff0000' });
let changed = 0;
for (let i = 0; i < red.length; i += 4) {
  assert.equal(red[i + 3], turquoise[i + 3]);
  if (red[i] === turquoise[i] && red[i+1] === turquoise[i+1] && red[i+2] === turquoise[i+2]) continue;
  assert.ok(i / 4 % 48 >= 17);
  assert.ok(red[i] >= turquoise[i] && red[i+1] <= turquoise[i+1] && red[i+2] <= turquoise[i+2]);
  changed++;
}
assert.ok(changed > 64);
for (const key of ['graffiti', 'spatter', 'mist'])
  assert.deepEqual(edgeColors({ [key]: 0, overpaint: '#a414ed' }), edgeColors({ [key]: 0 }));

const softSpray = render(9, 65, 0, 32, 32, stencil, { graffiti: 0 });
const mural = render(9, 65, 0, 32, 32, stencil, { graffiti: 100 });
assert.notDeepEqual(mural, softSpray);
for (let i = 0; i < mural.length; i += 4) {
  if (softSpray[i+3] > 0) assert.ok(softSpray[i] >= softSpray[i+1]);
}
console.log('Passed rounded metal, dark crown, continuous reflections and graffiti control');

// Only additional paper bleed can spread beyond the existing wash.
// Neighboring transparent RGB must never tint the escaped pigment.
const wash = x => x < 50 ? [202, 60, 10, 255] : [0, 0, 255, 0];
const wet = render(0, 50, 0, 16, 32, wash, { paperBleed: 200 });
assert.deepEqual(render(0, 50, 0, 16, 32, wash), new Uint8ClampedArray(wet.length));
assert.deepEqual(render(0, 50, 0, 16, 32, wash, { paperBleed: 0 }), new Uint8ClampedArray(wet.length));
for (let y = 0; y < 32; y++) {
  const at = 64*y;
  assert.ok(wet[at+3] > 0 && wet[at+3] < 255);
  assert.deepEqual([...wet.slice(at, at+3)], [202, 60, 10]);
  assert.equal(wet[at+4*Media.reach[0]+3], 0);
  assert.deepEqual(render(0, 51, y, 12, 1, wash, { paperBleed: 200 }), wet.slice(at+4, at+52));
}

// Graphite carries a soft tone away from a dark line while retaining its
// core. A clean area should have very little pixel-to-pixel stippling.
const gray = v => [v, v, v, 255];
const line = x => gray(x === 40 ? 20 : 215);
const trace = softness => render(7, 40, 0, 12, 1, line, { softness, tooth: 0 });
const softLead = trace(200), hardLead = trace(0);
assert.ok(softLead[0] + 70 < softLead[4*4]);
assert.ok(softLead[4*4] < softLead[4*11]);
assert.equal(hardLead[4*4], hardLead[4*11]);
const field = render(7, 0, 0, 128, 32, () => gray(183));
let roughness = 0;
for (let i = 4; i < field.length; i += 4) {
  assert.equal(field[i], field[i+1]);
  assert.equal(field[i], field[i+2]);
  roughness += Math.abs(field[i]-field[i-4]);
}
assert.ok(roughness / (128*32) < 5);
