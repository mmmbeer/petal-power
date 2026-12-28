import { pi } from '../core/math.js';

// Use a narrow rotated paint area for the tall, side-view tulip center.
// Share it between the stamp renderer, hit testing and canvas repairs.
function centerBox(o) {
  const [x, y] = o.points[0],
    r = o.radius;
  if (!o.cupCenter)
    return [
      [x - r * 1.3, y - r * 1.3],
      [x + r * 1.3, y + r * 1.3],
    ];
  const a = o.angle ?? -pi / 2,
    dx = r * Math.cos(a),
    dy = r * Math.sin(a);
  const p = (u, v) => [x + u * dx - v * dy, y + u * dy + v * dx],
    t = o.inset ? 0.45 : -0.05;
  return [p(t, -0.26), p(t, 0.26), p(1.08, 0.26), p(1.08, -0.26)];
}

export { centerBox };
