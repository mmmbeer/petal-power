import { roseFolds } from '../catalog/rose.js';
import { clamp, interpolate, mix, pi } from '../core/math.js';

function margin(points, t) {
  const i = t < .5 ? 0 : 6;
  const u = 2 * t - i / 6, v = 1 - u;
  const value = (j) => (i ? points[i+j-2] * v ** 3 : 0) +
    3 * v * v * u * points[i+j] + 3 * v * u * u * points[i+j+2] + u ** 3 * points[i+j+4];
  return [value(0), value(1)];
}

export function roseSurface(o, { sample, dx, dy, len }, color, r) {
  // A freehand mark is a single wrapping petal. Reserve the coil for
  // the guided first stroke or the separately painted center.
  const index = o.bloom?.index ?? (dx < 0 ? 1 : 2);
  const { tip: [x, y], left, right, tone, side } = roseFolds[index];
  const length = Math.hypot(x, y);
  const spread = o.size / 100 * (1 + (r() - .5) * o.variation * .001);
  const phase = 2 * pi * r();
  // Resolve the shape along and across the actual gesture. Bends and width
  // edits leave the attachment point and the artist's chosen tip fixed.
  function project(a, b) {
    const t = (a * x + b * y) / (length * length);
    const w = (a * y - b * x) * len * spread / (length * length);
    const [X, Y] = sample(t);
    return [X - dy * w, Y + dx * w];
  }
  function pt(t, s) {
    t = clamp(t);
    const [a, b] = interpolate(margin(left, t), margin(right, t), .5 + .5 * s);
    const ripple = Math.sin(phase + t * 18 + s) * t * (1 - t) * o.variation * .00038;
    return project(a + ripple, b + ripple * .54);
  }
  const edge = (s) => Array.from({length:121}, (_, i) => pt(i / 120, s));
  const l = edge(-1), h = edge(1);
  return {
    pt, project, len, left: l, right: h, edge: l.concat(h.slice().reverse()),
    origin: sample(0), tip: sample(1), r, mark: 'fold', w: spread * .36,
    form: { reach: .1, phase, pleats: 0 }, rose: { index, side }, color: mix(color, tone < 0 ? '#37031d' : '#ffb19b', Math.abs(tone)),
  };
}
