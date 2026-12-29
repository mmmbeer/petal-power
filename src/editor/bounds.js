import { outlineKey, outlineMode } from './outline.js';
import { sprayMargin, dripMargin } from '../render/graffiti.js';
import { shadowReach } from '../model/shadows.js';
import { dist, pointBounds } from '../core/math.js';
import { S } from './canvases.js';
import { studio } from './state.js';
import { centerBox } from '../geometry/center.js';
import { petalGeometry } from '../geometry/shape.js';

const boxes = new WeakMap();
function bounds(item) {
  const o = outlineKey(item);
  if (!boxes.has(o)) {
    const edge =
      o.kind === 'center'
        ? centerBox(o)
        : petalGeometry({
            ...o,
            mode: outlineMode(),
          }).edge;
    // Include ink texture, outlines and the antialiasing fringe.
    const pad = 12 + Math.ceil(0.016 * dist(o.points[0], o.points.at(-1)));
    boxes.set(o, pointBounds(edge, pad));
  }
  return boxes.get(o);
}
// Decorations affect repaint bounds, not the handles on the original gesture.
function paintBounds(o) {
  const box=bounds(o);
  // Raised threads, strips and thick sheets can project past the contour.
  if (studio.mode === 10 || studio.mode === 11 || studio.mode === 13) {
    const [x,y,X,Y] = box;
    return [x-12,y-12,X+12,Y+12];
  }
  if (studio.mode !== 9 || studio.options[9]?.graffiti===0 || o.kind==='center') return box;
  const [x,y,X,Y]=box;
  return [x-sprayMargin,y-sprayMargin,X+sprayMargin,Y+dripMargin];
}
function damage(displayed) {
  if (!displayed || displayed.mode !== studio.mode ||
      displayed.options !== studio.options || !studio.items.length) return null;
  const prior = new Set(displayed.items),
    next = new Set(studio.items);
  let x = S,
    y = S,
    X = 0,
    Y = 0;
  for (const o of [...prior, ...next]) {
    if (prior.has(o) === next.has(o)) continue;
    const [a, b, c, d] = paintBounds(o);
    x = Math.min(x, a);
    y = Math.min(y, b);
    X = Math.max(X, c);
    Y = Math.max(Y, d);
  }
  return expand([x, y, X, Y], shadowReach);
}
function overlaps([x, y, X, Y], [a, b, c, d]) {
  return a < X && c > x && b < Y && d > y;
}
function expand([x, y, X, Y], by) {
  return [Math.max(0, x - by), Math.max(0, y - by), Math.min(S, X + by), Math.min(S, Y + by)];
}

export { bounds, paintBounds, damage, expand, overlaps };

export function outside(o) {
  const [x, y, X, Y] = bounds(o);
  return x >= S || X <= 0 || y >= S || Y <= 0;
}
