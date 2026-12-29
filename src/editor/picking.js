import { outlineKey, outlineMode } from './outline.js';
import { dist } from '../core/math.js';
import { bounds } from './bounds.js';
import { ctx } from './canvases.js';
import { studio } from './state.js';
import { petalGeometry } from '../geometry/shape.js';
import { renderCenter } from '../render/centers/index.js';

const hitPaths = new WeakMap();
function centerPaths(o) {
  // Use the actual painted shapes, so an eraser can reach between stamens.
  const leading = studio.mode === 8 ? studio.options[8]?.leading : undefined;
  const graffiti = studio.mode === 9 ? studio.options[9]?.graffiti : undefined;
  const paper = studio.mode === 11 || studio.mode === 16 ? studio.options : undefined;
  const cached = hitPaths.get(o);
  if (cached?.mode !== studio.mode || cached?.paper !== paper || cached?.leading !== leading || cached?.graffiti !== graffiti) {
    const fills = [],
      lines = [];
    let path;
    const pen = {
      beginPath() {
        path = new Path2D();
      },
      moveTo(...v) {
        path.moveTo(...v);
      },
      lineTo(...v) {
        path.lineTo(...v);
      },
      arc(...v) {
        path.arc(...v);
      },
      closePath() {
        path.closePath();
      },
      fill() {
        fills.push(path);
      },
      stroke() {
        lines.push([path, this.lineWidth]);
      },
    };
    renderCenter(
      pen,
      {
        ...o,
        mode: studio.mode,
        ...paper?.[studio.mode],
        paperLight: paper?.shadow?.angle,
        leading,
        graffiti,
      },
      true,
    );
    hitPaths.set(o, {
      fills,
      lines,
      paper,
      mode: studio.mode,
      leading,
      graffiti,
    });
  }
  return hitPaths.get(o);
}
function centerHit(o, p) {
  if (!Number.isInteger(o.species)) return dist(p, o.points[0]) < o.radius;
  const h = centerPaths(o);
  if (h.fills.some((path) => ctx.isPointInPath(path, ...p))) return true;
  ctx.save();
  const hit = h.lines.some(([path, w]) => {
    ctx.lineWidth = Math.max(w, 5);
    return ctx.isPointInStroke(path, ...p);
  });
  ctx.restore();
  return hit;
}
function bladePaths(item) {
  const o = outlineKey(item);
  if (!hitPaths.has(o)) {
    const geo = petalGeometry({
      ...o,
      mode: outlineMode(),
    });
    const shapes = geo.parts ? [geo.stalk, ...geo.parts.map((g) => g.edge)] : [geo.edge];
    hitPaths.set(
      o,
      shapes.map((points) => {
        const path = new Path2D();
        path.moveTo(...points[0]);
        for (const v of points) path.lineTo(...v);
        path.closePath();
        return path;
      }),
    );
  }
  return hitPaths.get(o);
}
function hitIndex(p) {
  for (let i = studio.items.length - 1; i >= 0; i--) {
    let o = studio.items[i],
      hit;
    const [x, y, X, Y] = bounds(o);
    if (p[0] < x || p[0] > X || p[1] < y || p[1] > Y) continue;
    if (o.kind === 'center') hit = centerHit(o, p);
    else {
      hit = bladePaths(o).some((path) => ctx.isPointInPath(path, ...p));
    }
    if (hit) return i;
  }
  return -1;
}

export { bladePaths, centerPaths, hitIndex };
