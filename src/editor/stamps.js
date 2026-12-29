import { samePaint } from '../media/options.js';
import { surface } from '../render/canvas.js';

// Retain isolated marks before lighting and tile filtering. Both depend on
// neighboring layers and must be recomputed when those layers move.
export function stampCache(budget = 6 * 1024 * 1024) {
  const marks = new Map();
  let used = 0, style;
  function remove(item) {
    const { canvas } = marks.get(item);
    used -= canvas.width * canvas.height;
    canvas.width = 0;
    marks.delete(item);
  }
  function prepare(next) {
    // Lighting is applied to a separate map. Only paper and mosaic bake
    // a light direction into the isolated mark itself.
    const lit = next.mode === 11 || next.mode === 16;
    const shadow = lit ? next.options.shadow?.angle : undefined;
    const options = { ...next.options, shadow };
    if (!next.items.length || !samePaint(style, { mode: next.mode, options })) {
      for (const item of marks.keys()) remove(item);
      style = { mode: next.mode, options };
    }
  }
  function get(item) {
    const mark = marks.get(item);
    if (!mark) return;
    marks.delete(item);
    marks.set(item, mark);
    return mark;
  }
  function save(item, source, w, h, x, y, scale, alpha) {
    const pixels = w * h;
    if (!pixels || pixels > budget / 3) return;
    if (marks.has(item)) remove(item);
    while (used + pixels > budget || marks.size >= 192) remove(marks.keys().next().value);
    const canvas = surface(w, h);
    canvas.getContext('2d', { willReadFrequently: true }).drawImage(source, 0, 0, w, h, 0, 0, w, h);
    canvas.addEventListener('contextlost', () => {
      if (marks.get(item)?.canvas === canvas) remove(item);
    });
    used += pixels;
    marks.set(item, { canvas, x, y, scale, alpha });
  }
  return { prepare, get, save };
}
export const stamps = stampCache();
