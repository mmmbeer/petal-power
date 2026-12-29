import test from 'node:test';
import assert from 'node:assert/strict';
import { stampCache } from '../src/editor/stamps.js';
import { schedulePreview, cancelPreview, flushPreview } from '../src/editor/preview-frame.js';
import { studio } from '../src/editor/state.js';
import { outlineShape } from '../src/editor/outline.js';
import { example } from '../src/editor/example.js';

test('a burst paints the newest position once, release flushes and cancellation discards', t => {
  const frames = new Map();
  let id = 0;
  globalThis.requestAnimationFrame = cb => { frames.set(++id, cb); return id; };
  globalThis.cancelAnimationFrame = key => frames.delete(key);
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  const seen = [];
  for (let i = 1; i <= 48; i++) schedulePreview(() => seen.push(i));
  assert.equal(frames.size, 1);
  frames.get(1)();
  schedulePreview(() => seen.push(49));
  flushPreview();
  schedulePreview(() => seen.push(50));
  cancelPreview();
  flushPreview();
  assert.deepEqual(seen, [48, 49]);
  assert.equal(frames.size, 0);
});

test('stroke memory evicts least recently used marks and invalidates paint settings', t => {
  globalThis.OffscreenCanvas = class {
    constructor(width, height) { Object.assign(this, { width, height }); }
    getContext() { return { drawImage() {} }; }
    addEventListener() {}
  };
  t.after(() => { delete globalThis.OffscreenCanvas; });
  const cache = stampCache(300);
  const items = [{}, {}, {}, {}];
  const save = i => cache.save(items[i], {}, 10, 10, 0, 0, 1, .5);
  const prepare = (mode, options) => cache.prepare({ items, mode, options });
  prepare(1, {});
  [0, 1, 2].forEach(save);
  assert.equal(cache.get(items[0]).alpha, .5);
  save(3);
  assert.equal(cache.get(items[1]), undefined);
  prepare(1, { 1: { grain: 44 }, shadow: { strength: 20 } });
  assert.ok(cache.get(items[0]));
  prepare(11, {});
  assert.equal(cache.get(items[0]), undefined);
  save(0);
  prepare(11, { shadow: { angle: 90 } });
  assert.equal(cache.get(items[0]), undefined);
  save(0);
  prepare(11, { shadow: { angle: 90 }, 11: { paperThickness: 151 } });
  assert.equal(cache.get(items[0]), undefined);
  save(0);
  cache.prepare({ items: [], mode: 11, options: { shadow: { angle: 90 }, 11: { paperThickness: 151 } } });
  assert.equal(cache.get(items[0]), undefined);
});

test('bounds, guides and picking can reuse a silhouette for the same immutable item', () => {
  const item = example()[32];
  const geometry = outlineShape(item);
  assert.equal(outlineShape(item), geometry);
  assert.notEqual(outlineShape({ ...item, curl: 12 }), geometry);
});

test('gestures hide a visible daisy, cancel pending timers and resume only unfinished work', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const host = {};
  const status = { hidden: true, parentNode: host, querySelector: () => true, classList: { remove() {} } };
  globalThis.document = { querySelector: id => id === '#progress' ? status : host };
  t.after(() => {
    delete globalThis.document;
    Object.assign(studio, { active: null, sliderEdit: null, layerDrag: null });
  });
  const { progress, refreshProgress, pauseProgress } = await import('../src/ui/progress.js');
  progress('render', 'Painting');
  t.mock.timers.tick(160);
  assert.equal(status.hidden, false);
  for (const field of ['active', 'sliderEdit', 'layerDrag']) {
    studio[field] = {};
    refreshProgress();
    assert.equal(status.hidden, true);
    t.mock.timers.tick(500);
    assert.equal(status.hidden, true);
    studio[field] = null;
    refreshProgress();
    t.mock.timers.tick(80);
  }
  pauseProgress();
  t.mock.timers.tick(200);
  assert.equal(status.hidden, true);
  t.mock.timers.tick(160);
  assert.equal(status.hidden, false);
  progress('render', false);
  progress('export', 'Exporting');
  t.mock.timers.tick(80);
  progress('export', false);
  t.mock.timers.tick(200);
  assert.equal(status.hidden, true);
});
