import { dist } from '../core/math.js';

// Measure both the target and finger drift on screen. A fixed limit in
// drawing coordinates makes the target shrink on phones and at low zoom.
export function flowerTap(pointerType, stroke, snap, raw, items, unitsPerPixel) {
  if (pointerType !== 'touch' || !snap || !['brush', 'center'].includes(stroke.kind))
    return null;
  let radius = 26 * unitsPerPixel;
  let base;
  for (const item of items) {
    if (item.kind !== 'brush' && item.kind !== 'center') continue;
    if ((item.species ?? item.id) !== stroke.species) continue;
    const d = dist(raw, item.points[0]);
    if (d <= radius) {
      radius = d;
      base = item.points[0];
    }
  }
  return { base, drift: 8 * unitsPerPixel };
}
