import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultShadow, readShadow, shadowOffset } from '../src/model/shadows.js';
import { decodeDrawing, encodeDrawing } from '../src/model/drawing.js';
import { arrange } from '../src/model/layers.js';
import { example } from '../src/editor/example.js';
import { modes } from '../src/editor/state.js';
import { shadePixels } from '../src/render/shadows.js';
import { vectorFile } from '../src/export/svg.js';

const parts = example().slice(30, 32);
test('shadows survive study round trips and follow their layer through a reorder', () => {
  assert.deepEqual(readShadow(), defaultShadow);
  assert.deepEqual(readShadow({ angle: 780, strength: -2 }), { angle: 359, strength: 0 });
  const settings = { angle: 180, strength: 30 };
  const drawing = { items: [parts[0], { ...parts[1], castShadow: false }], mode: 1, options: { shadow: settings } };
  const raw = encodeDrawing({ ...drawing, savedDrawing: drawing }, 'Plumeria');
  const restored = decodeDrawing(raw, modes);
  assert.deepEqual(restored.options.shadow, settings);
  assert.deepEqual(restored.savedDrawing.options.shadow, settings);
  const { list } = arrange(restored.items, [restored.items[1]], 'back');
  assert.equal(list[0].castShadow, false);
  assert.equal(list[1].castShadow, undefined);
  assert.doesNotMatch(vectorFile(restored.items), /feGaussianBlur/);
  assert.match(vectorFile(list, {}, settings), /feOffset dx="-10.000"/);
});
test('SVG casts only from an enabled upper layer, onto visible layers below', () => {
  assert.doesNotMatch(vectorFile(parts.slice(0,1)), /<mask/);
  assert.doesNotMatch(vectorFile(parts, {}, { angle: 0, strength: 0 }), /<mask/);
  const svg = vectorFile(parts);
  assert.match(svg, /<mask id="below1"[^>]*><use href="#layer0"\/><\/mask>/);
  assert.match(svg, /filter="url\(#shade1\)"><use href="#layer1"/);
  assert.ok(shadowOffset().every(v => v > 0));
});
test('shading preserves alpha, empty paper, fully lit pigment and translucent marks', () => {
  const p = new Uint8ClampedArray([24,60,200,123, 75,90,25,244, 0,0,0,0, 1,2,3,4]);
  shadePixels(p, [128,128,128,123, 255,255,255,244, 42,42,42,0, 0,0,0,0]);
  assert.deepEqual([...p], [12,30,100,123, 75,90,25,244, 0,0,0,0, 1,2,3,4]);
});
