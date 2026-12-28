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
