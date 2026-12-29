import { grainSampler } from '../src/media/wood-grain.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { keyRidge } from '../src/render/wood-key.js';
import { blockInks } from '../src/render/block-ink.js';
import { woodblock } from '../src/media/woodcut.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { renderPetal } from '../src/render/petal.js';
import { flowerIds } from '../src/catalog/species.js';

test('woodblock shadow inks follow the chosen hue and keep ivory petals light', () => {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  for (const [color, channel] of [['#75a6cc', 2], ['#e03c49', 0], ['#449958', 1]]) {
    const { body, shade } = blockInks(color);
    const shadow = rgb(shade);
    assert.equal(Math.max(...shadow), shadow[channel]);
    assert.ok(shadow[channel] < rgb(body)[channel]);
  }
  assert.ok(Math.min(...rgb(blockInks('#fffdf4').body)) > 210);
});

test('dry patches cluster across the plank and extra ink fills them', () => {
  const n = 256, w = n + 4;
  const pixels = new Uint8ClampedArray(w * w * 4).fill(255);
  function contact(ink) {
    const out = new Uint8ClampedArray(n * n * 4);
    woodblock(pixels, out, w, w, 2, 0, 0, { ink });
    return out.filter((_, i) => i % 4 === 3);
  }
  const normal = contact(100), wet = contact(180), dry = contact(40);
  const gaps = new Array(64).fill(0);
  for (let i = 0; i < normal.length; i++) {
    assert.ok(dry[i] <= normal[i] && wet[i] >= normal[i]);
    if (normal[i] < 170) gaps[Math.floor(i / (n * 32)) * 8 + Math.floor(i % n / 32)]++;
  }
  assert.ok(Math.max(...gaps) > 30 && Math.min(...gaps) === 0);
  assert.ok(wet.filter(a => a < 170).length < normal.filter(a => a < 170).length);
});

test('carving is repeatable, follows each brush and varies between impressions', () => {
  function cuts(id, seed, variation = 90) {
    const o = { kind: 'brush', species: id, id, points: [[0, 0], [130, 90], [370, 30]],
      size: 100, color: '#7aa4ca', mode: 4, variation, seed };
    const marks = [];
    const c = {
      beginPath() {}, save() {}, restore() {}, clip() {}, closePath() {}, translate() {},
      moveTo(x, y) { assert.ok(Number.isFinite(x + y)); },
      lineTo(x, y) { this.moveTo(x, y); },
      stroke() {},
      fill() { marks.push([this.fillStyle, this.globalCompositeOperation]); },
    };
    renderPetal(c, o, petalGeometry(o));
    return marks;
  }
  for (const id of flowerIds) {
    const marks = cuts(id, 622);
    assert.ok(marks.some(([, op]) => op === 'destination-out'));
    assert.deepEqual(marks, cuts(id, 622));
  }
  assert.notDeepEqual(cuts(7, 123), cuts(7, 456));
  assert.deepEqual(cuts(7, 123, 0), cuts(7, 456, 0));
});

test('woodcut ridges straddle the block with variable weight inside stamp padding', () => {
  const circle = Array.from({length: 360}, (_, i) => {
    const t = i * Math.PI / 180;
    return [150 * Math.cos(t), 150 * Math.sin(t)];
  });
  for (const edge of [circle, circle.slice().reverse()]) {
    const { outer, inner } = keyRidge(edge, 13, 918);
    const width = outer.map(([x, y], i) => {
      const r = Math.hypot(x, y), s = Math.hypot(...inner[i]);
      assert.ok(r > 150 && r < 155 && s < 150);
      return r - s;
    });
    assert.ok(width.reduce((a, b) => a + b) / width.length > 9);
    assert.ok(Math.max(...width) - Math.min(...width) > 8);
    assert.deepEqual(keyRidge(edge, 13, 918), { outer, inner });
  }
});

test('solid midtones carry pigment variation even under full ink coverage', () => {
  const w = 164, pixels = new Uint8ClampedArray(w * w * 4);
  for (let i = 0; i < pixels.length; i += 4) pixels.set([78, 122, 156, 255], i);
  const out = new Uint8ClampedArray((w - 4) ** 2 * 4);
  woodblock(pixels, out, w, w, 2, 100, 200, { ink: 150 });
  const blues = new Set();
  for (let i = 3; i < out.length; i += 4) {
    if (out[i] === 255) blues.add(out[i - 1]);
  }
  assert.ok(blues.size > 30);
});

function printSwatch(tone, carving, n = 320, x = 0, y = 0) {
  const w = n + 4, pixels = new Uint8ClampedArray(w * w * 4).fill(tone);
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  const out = new Uint8ClampedArray(n * n * 4);
  woodblock(pixels, out, w, w, 2, x, y, { carving });
  return out;
}

test('grain reads along the board at normal strength and preserves the key at maximum', () => {
  const n = 320, ink = printSwatch(125, 100, n);
  // Compare the visible tone on white paper over the same distance in both axes.
  const tone = i => 255 - (255 - ink[i]) * ink[i + 3] / 255;
  let along = 0, across = 0;
  for (let y = 0; y < n - 4; y++) {
    for (let x = 0; x < n - 4; x++) {
      const i = 4 * (y * n + x);
      along += Math.abs(tone(i) - tone(i + 16));
      across += Math.abs(tone(i) - tone(i + 16 * n));
    }
  }
  assert.ok(across > 1.6 * along, 'fibres should vary more across the grain');
  const key = printSwatch(17, 200, n);
  for (let i = 3; i < key.length; i += 4) assert.ok(key[i] > 128);
});

test('repainting through a knot keeps the same rings and pores', () => {
  const full = printSwatch(125, 100, 256, 1110, 510);
  const crop = printSwatch(125, 100, 96, 1193, 587);
  for (let y = 0; y < 96; y++) {
    const k = 4 * (256 * (y + 77) + 83);
    assert.deepEqual(crop.subarray(y * 384, (y + 1) * 384), full.subarray(k, k + 384));
  }
});

test('grain rotates clockwise and scales around the center of the drawing', () => {
  const original = grainSampler();
  const rotated = grainSampler({ grainAngle: 90 });
  const enlarged = grainSampler({ grainAngle: 90, grainScale: 200 });
  const fine = grainSampler({ grainScale: 50 });
  for (const [x, y] of [[0, 0], [183, -47], [-320, 145], [197, 293]]) {
    const expected = original(900 + x, 900 + y);
    assert.ok(Math.abs(rotated(900 - y, 900 + x) - expected) < 1e-10);
    assert.ok(Math.abs(enlarged(900 - 2 * y, 900 + 2 * x) - expected) < 1e-10);
    assert.equal(fine(900 + x / 2, 900 + y / 2), expected);
  }
});

test('rotated grain matches across tiles and leaves the paper alone at zero grain', () => {
  function patch(n, x, y, options) {
    const w = n + 4, pixels = new Uint8ClampedArray(w * w * 4).fill(155);
    const out = new Uint8ClampedArray(n * n * 4);
    woodblock(pixels, out, w, w, 2, x, y, options);
    return out;
  }
  const options = { grainAngle: 37, grainScale: 62 };
  const full = patch(160, 221, 493, options), tile = patch(80, 273, 541, options);
  for (let y = 0; y < 80; y++) {
    const start = ((48 + y) * 160 + 52) * 4;
    assert.deepEqual(tile.subarray(y * 320, (y + 1) * 320), full.subarray(start, start + 320));
  }
  assert.deepEqual(patch(80, 273, 541, { ...options, carving: 0 }), patch(80, 273, 541, { carving: 0 }));
});
