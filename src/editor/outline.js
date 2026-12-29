import { petalGeometry } from '../geometry/shape.js';
import { overlapsThroat } from '../geometry/petal.js';
import { studio } from './state.js';

// Share the widened, smooth silhouette between selection, hit testing and
// repaint bounds. Ignore subpixel noise in the painted margin.
const overlap = new WeakMap();
export function outlineKey(item) {
  if (!overlapsThroat(studio.mode) || !item.bloom) return item;
  if (!overlap.has(item)) overlap.set(item, { ...item, mode: 11 });
  return overlap.get(item);
}

export const outlineMode = () => overlapsThroat(studio.mode) ? 11 : 2;

const shapes = new WeakMap();
export function outlineShape(item) {
  const key = outlineKey(item);
  if (!shapes.has(key)) shapes.set(key, petalGeometry({ ...key, mode: outlineMode() }));
  return shapes.get(key);
}
