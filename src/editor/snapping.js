import { dist } from '../core/math.js';
import { S } from './canvases.js';
import { studio } from './state.js';
import { foliagePart } from '../model/layers.js';
import { $ } from '../ui/dom.js';

function nearest(p, kind = studio.tool, skip = -1) {
  if (!$('#snap').checked || !['brush', 'center', 'stem'].includes(kind)) return p;
  const guided = kind === 'brush' && studio.tool === 'brush';
  let best = p,
    min = Math.min(guided ? 98 : 65, ((guided ? 18 : 12) * S) / (studio.zoom * studio.fitSize));
  for (let o of studio.items)
    if (o !== studio.items[skip] && ['brush', 'center', 'stem', 'vine'].includes(o.kind)) {
      const anchor = foliagePart(o) ? o.points.at(-1) : o.points[0];
      let d = dist(anchor, p);
      if (d < min) {
        best = anchor;
        min = d;
      }
    }
  return best;
}

export { nearest };
