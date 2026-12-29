import { dist } from '../core/math.js';
import { flowers } from '../model/selection.js';
import { S } from './canvases.js';
import { handleAt } from './handles.js';
import { hitIndex } from './picking.js';
import { studio } from './state.js';

export function targetAt(p, event) {
  const touch = event.pointerType === 'touch';
  let best = (touch ? 17 : 9) * S / (studio.fitSize * studio.zoom || S);
  let dot;
  for (const g of flowers(studio.items)) {
    const d = dist(g.point, p);
    if (d < best) {
      dot = g;
      best = d;
    }
  }
  const handle = handleAt(p, touch);
  if (dot) return { ...dot, dot, handle: handle === 'base' ? handle : null };
  if (handle && !event.ctrlKey && !event.metaKey)
    return { index: studio.selected, indices: studio.selection, handle };
  const index = p.some(x => x < 0 || x > S) ? -1 : hitIndex(p);
  return index < 0 ? null : { index, indices: [index] };
}
