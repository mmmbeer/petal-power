import { vectorFile } from '../src/export/svg.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeDrawing, encodeDrawing } from '../src/model/drawing.js';
import { modes } from '../src/editor/state.js';
import { studioStudies } from '../src/studies/drawings.js';

test('a study preserves the prior picture and excludes temporary editor state', () => {
  const [{ strokes: items }, original] = studioStudies();
  const savedDrawing = { items: original.strokes, mode: 1 };
  const encoded = encodeDrawing({ items, mode: 3, savedDrawing, selected: 2 }, 'Corner');
  assert.deepEqual(decodeDrawing(encoded, modes), {
    items: JSON.parse(encoded).items,
    mode: 3,
    savedDrawing: JSON.parse(encoded).savedDrawing,
    name: 'Corner',
  });
  assert.deepEqual(
    JSON.parse(encoded),
    JSON.parse(JSON.stringify({ items, mode: 3, savedDrawing, name: 'Corner' })),
  );
});

test('legacy styles migrate to the last stroke medium and blank sheets stay empty', () => {
  const items = [
    { mode: 0, seed: 3 },
    { mode: 2, seed: 7 },
  ];
  const drawing = decodeDrawing(JSON.stringify({ items }), modes);
  assert.equal(drawing.mode, 2);
  assert.deepEqual(drawing.items, [{ seed: 3 }, { seed: 7 }]);
  assert.deepEqual(decodeDrawing('{"items":[]}', modes).items, []);
  assert.equal(decodeDrawing('{"items":{}}', modes), null);
  assert.equal(decodeDrawing(null, modes), null);
});

test('style options round trip, limit invalid input and preserve saved stroke variation', () => {
  const items = [{ variation: 12 }];
  const options = { 0: { granulation: 0, paperBleed: 162 }, 2: { saturation: 155 }, 5: { overlap: 0 } };
  const drawing = { items, mode: 2, options, savedDrawing: { items, mode: 0, options } };
  assert.deepEqual(decodeDrawing(encodeDrawing(drawing, 'Rose'), modes), { ...drawing, name: 'Rose' });
  const invalid = { 0: { pooling: -6, gloss: 20 }, 1: { pressure: 250 }, 2: { tint: 'bad' }, 5: { overlap: 83 } };
  assert.deepEqual(decodeDrawing(JSON.stringify({ items, options: invalid }), modes).options,
    { 0: { pooling: 0 }, 1: { pressure: 200 }, 5: { overlap: 40 } });
});

test('woodblock borders and spray overpaint persist and reject out-of-range settings', () => {
  const options = { 4: { borderBlackness: 69, borderThickness: 0 }, 9: { overpaint: '#12abcd' } };
  const drawing = { items: [], mode: 9, options };
  assert.deepEqual(decodeDrawing(encodeDrawing(drawing, 'Print'), modes).options, options);
  for (const overpaint of [35, '#zzz000', 'blue', ['#abc123'], '#aabbccff']) {
    const invalid = { 4: { borderBlackness: 111, borderThickness: -4 }, 9: { overpaint } };
    assert.deepEqual(decodeDrawing(JSON.stringify({ items: [], options: invalid }), modes).options,
      { 4: { borderBlackness: 100, borderThickness: 0 } });
  }
});

test('vector adjustments change SVG pigment without altering paths or source strokes', () => {
  const [study] = studioStudies();
  const before = JSON.stringify(study.strokes);
  const normal = vectorFile(study.strokes);
  for (const options of [{ saturation: 0 }, { tint: 170 }]) {
    const changed = vectorFile(study.strokes, options);
    assert.notEqual(changed, normal);
    assert.deepEqual(changed.match(/ d="[^"]+"/g), normal.match(/ d="[^"]+"/g));
  }
  assert.equal(JSON.stringify(study.strokes), before);
});

test('wood grain rotation and scale persist with the drawing and the saved study', () => {
  const options = { 4: { grainAngle: 317, grainScale: 245, carving: 60, ink: 110 } };
  const drawing = { items: [], mode: 4, options, savedDrawing: { items: [], mode: 4, options } };
  assert.deepEqual(decodeDrawing(encodeDrawing(drawing, 'Grain'), modes), { ...drawing, name: 'Grain' });
  for (const [grainAngle, grainScale, angle, scale] of [[-1, 0, 0, 50], [380, 500, 359, 300]]) {
    const raw = JSON.stringify({ items: [], options: { 4: { grainAngle, grainScale } } });
    assert.deepEqual(decodeDrawing(raw, modes).options, { 4: { grainAngle: angle, grainScale: scale } });
  }
});

test('all craft controls travel with the drawing and the saved study', () => {
  const options = {
    10: { threadWidth: 64, stitchLength: 172, outlineWidth: 0, sheen: 52 },
    11: { paperType: 'construction', paperTexture: 148, paperThickness: 120, edgeCurl: 65, roughness: 12 },
    12: { dryness: 23, translucency: 91, fading: 180 },
    13: { stripWidth: 108, turns: 139, paperHeight: 0, showThrough: 71 },
    14: { wax: 0, waxDetail: 76, cracks: 128, dye: 179 },
    15: { coverage: 68, bristles: 36, pigment: 109 },
    16: { tileSize: 32, groutWidth: 90, groutColor: '#123abc' },
  };
  for (let mode=10; mode<modes.length; mode++) {
    const savedDrawing = { items:[], mode, options };
    const copy = decodeDrawing(encodeDrawing({...savedDrawing,savedDrawing},'Study'),modes);
    assert.equal(copy.mode,mode);
    assert.deepEqual(copy.options,options);
    assert.deepEqual(copy.savedDrawing,savedDrawing);
  }
});
