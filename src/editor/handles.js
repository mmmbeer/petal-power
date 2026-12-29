import { outlineKey, outlineMode } from './outline.js';
import { TAU, dist } from '../core/math.js';
import { S } from './canvases.js';
import { guides } from './selection.js';
import { studio } from './state.js';
import { petalGeometry } from '../geometry/shape.js';
import { flowers } from '../model/selection.js';
import { direction } from '../model/transform.js';

const shapes = new WeakMap();
function drawGuides() {
  studio.handles = {};
  if (studio.tool !== 'select') {
    guides.replaceChildren();
    return;
  }
  const o = studio.items[studio.selected],
    start = o?.points[0],
    unit = S / (studio.fitSize * studio.zoom || S);
  let html = '';
  let hovering = false;
  const line = (pts, cls = hovering ? 'hover' : '') => {
    const points = pts.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
    html +=
      '<polyline class="edge" points="' +
      points +
      '"/><polyline class="outline ' +
      cls +
      '" points="' +
      points +
      '"/>';
  };
  function ring(obj) {
    const [x, y] = obj.points[0],
      r = obj.radius;
    if (obj.cupCenter) {
      const a = direction(obj),
        dx = r * Math.cos(a),
        dy = r * Math.sin(a);
      const p = (u, v) => [x + u * dx - v * dy, y + u * dy + v * dx],
        t = obj.inset ? 0.51 : 0;
      line([p(t, 0), p(0.87, -0.19), p(1, 0), p(0.87, 0.19), p(t, 0)]);
      return;
    }
    line(
      Array.from(
        {
          length: 65,
        },
        (_, j) => [x + Math.cos((j * TAU) / 64) * r, y + Math.sin((j * TAU) / 64) * r],
      ),
    );
  }
  let g;
  function outline(item) {
    if (item.kind === 'center') {
      ring(item);
      return;
    }
    const key = outlineKey(item);
    if (!shapes.has(key)) shapes.set(key, petalGeometry({ ...key, mode: outlineMode() }));
    const geometry = shapes.get(key);
    if (item === o) g = geometry;
    if (geometry.parts) {
      line(geometry.stalk);
      for (const part of geometry.parts) line(part.edge);
    } else line(geometry.edge);
  }
  const hover = studio.hover;
  const highlighted = new Set(hover?.indices);
  for (const index of studio.selection)
    if (!highlighted.has(index)) outline(studio.items[index]);
  hovering = true;
  for (const index of highlighted) outline(studio.items[index]);
  hovering = false;
  if (studio.selection.length === 1) {
    if (o.kind === 'center') {
      const angle = direction(o);
      studio.handles.move = start;
      studio.handles.radius = [
        start[0] + Math.cos(angle) * o.radius,
        start[1] + Math.sin(angle) * o.radius,
      ];
      line([start, studio.handles.radius], 'spine');
    } else if (g.controls) {
      line(g.path, 'spine');
      studio.handles.tip = o.points.at(-1);
      studio.handles.base = start;
      const visible = [start, studio.handles.tip];
      for (let i = 1; i < g.controls.length - 1; i++) {
        const p = g.controls[i];
        // Reveal close controls on zoom without covering the endpoints.
        if (visible.every(q => dist(p, q) > 12 * unit)) {
          studio.handles['bend' + i] = p;
          visible.push(p);
        }
      }
    } else {
      studio.handles.base = start;
      studio.handles.tip = o.points.at(-1);
      const spine = Array.from(
        {
          length: 61,
        },
        (_, i) => g.pt(i / 60, 0),
      );
      if (dist(start, studio.handles.tip) > 48 * unit) {
        studio.handles.bend1 = spine[20];
        studio.handles.bend2 = spine[40];
      }
      line([...spine, studio.handles.tip], 'spine');
    }
  }
  for (const [key, [x, y]] of Object.entries(studio.handles)) {
    const anchor = !key.startsWith('bend');
    if (key === 'base' && o.attachment)
      html += '<circle cx="' + x + '" cy="' + y + '" r="' + 9 * unit + '"/>';
    html +=
      '<circle class="' +
      (anchor ? 'anchor' : '') +
      '" cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (anchor ? 6 : 5) * unit +
      '"/>';
  }
  const selected = new Set(studio.selection);
  for (const flower of flowers(studio.items)) {
    const [x, y] = flower.point;
    const active = flower.indices.every(i => selected.has(i));
    const hot = flower === hover?.dot;
    const cls = 'flowerDot' + (active ? ' picked' : '') + (hot ? ' hot' : '');
    html += `<circle class="${cls}" cx="${x}" cy="${y}" r="${(hot ? 8 : 6) * unit}"/>`;
    html += `<circle class="pollen" cx="${x}" cy="${y}" r="${2.4 * unit}"/>`;
  }
  guides.innerHTML = html;
}
function handleAt(p, touch) {
  let key = null,
    min = ((touch ? 18 : 10) * S) / (studio.fitSize * studio.zoom);
  for (const [k, v] of Object.entries(studio.handles)) {
    const d = dist(p, v);
    if (d < min) {
      min = d;
      key = k;
    }
  }
  return key;
}

export { drawGuides, handleAt };
