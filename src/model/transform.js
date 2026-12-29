import { stemWidth } from '../geometry/stem.js';
import { bendStem } from '../geometry/stem-path.js';
import { redRose } from '../catalog/rose.js';
import { clamp, dist, pi } from '../core/math.js';
import { axis } from '../geometry/axis.js';

export function withStemWidth(o, value) {
  const width = stemWidth(o);
  return width == null || width === value ? o : { ...o, stemWidth: value };
}

// Edits are relative to the original gesture. Keep its pressure-independent
// fit and random seed so changing the path never rerolls the markings.
function direction(o) {
  if (o.kind === 'center') return o.angle ?? -pi / 2;
  const [x, y] = o.points[0],
    tip = o.points.at(-1);
  const [X, Y] = o.freehand && dist(o.points[0], tip) < 1
    ? o.points.find(p => dist(p, o.points[0]) >= 1) ?? tip
    : tip;
  return Math.atan2(Y - y, X - x);
}
function degrees(o) {
  return ((Math.round((direction(o) * 180) / pi) + 630) % 360) - 180;
}
function rotatePart(o, value) {
  const theta = ((value - 90) * pi) / 180;
  if (o.kind === 'center')
    return {
      ...o,
      angle: theta,
    };
  const a = theta - direction(o),
    [x, y] = o.points[0],
    c = Math.cos(a),
    s = Math.sin(a);
  return {
    ...o,
    points: o.points.map(([X, Y]) => [x + (X - x) * c - (Y - y) * s, y + (X - x) * s + (Y - y) * c]),
  };
}
function centerLimit(o) {
  return o.kind === 'center' && [8, redRose].includes(o.species) ? 2700 : 600;
}
function reshape(o, handle, delta) {
  const [u, v] = delta,
    shift = ([x, y]) => [x + u, y + v];
  if (handle === 'move')
    return {
      ...o,
      points: o.points.map(shift),
    };
  const start = o.points[0],
    end = o.points.at(-1);
  if (o.kind === 'center') {
    const a = direction(o),
      x = Math.cos(a) * o.radius + u,
      y = Math.sin(a) * o.radius + v;
    return {
      ...o,
      radius: clamp(Math.hypot(x, y), 6, centerLimit(o)),
      angle: Math.atan2(y, x),
    };
  }
  if (o.smoothStem && handle.startsWith('bend'))
    return bendStem(o, Number(handle.slice(4)), delta);
  // Smooth stems resize around the opposite endpoint, like a leaf.
  if (o.freehand && !o.smoothStem) {
    const index = handle === 'base' ? 0 : handle === 'tip' ? o.points.length - 1 : Number(handle.slice(4));
    const points = o.points.slice();
    if (!points[index]) return o;
    points[index] = shift(points[index]);
    if (!points.some(p => dist(p, points[0]) >= 3)) return o;
    return { ...o, points };
  }
  if (handle === 'bend1' || handle === 'bend2') {
    const { len, dx, dy } = axis(o.points);
    return {
      ...o,
      [handle]: clamp((o[handle] || 0) + (dx * v - dy * u) / len, -0.65, 0.65),
    };
  }
  // Apply the same similarity transform to every recorded sample.
  const [x, y] = handle === 'base' ? end : start,
    [X, Y] = handle === 'base' ? start : end;
  const a = X - x,
    b = Y - y,
    d = a * a + b * b;
  if (Math.hypot(a + u, b + v) < 6 || !d) return o;
  const c = 1 + (a * u + b * v) / d,
    s = (a * v - b * u) / d;
  return {
    ...o,
    points: o.points.map(([p, q]) => [x + c * (p - x) - s * (q - y), y + s * (p - x) + c * (q - y)]),
  };
}

export { centerLimit, degrees, direction, reshape, rotatePart };
