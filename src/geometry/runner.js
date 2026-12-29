import { smoothPath } from './stem-path.js';
import { clamp, dist, interpolate, pi } from '../core/math.js';

// Keep a control at each turn and break up long straight runs as well.
// Test against the segment so reversing direction counts as a real bend.
function deviation(p, a, b) {
  const x = b[0] - a[0], y = b[1] - a[1];
  const t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1));
  return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t);
}

export function fitRunner(samples) {
  const points = [samples[0]];
  let start = 0, travel = 0;
  for (let end = 1; end < samples.length; end++) {
    travel += dist(samples[end - 1], samples[end]);
    let split = start, error = 5;
    for (let i = start + 1; i < end; i++) {
      const d = deviation(samples[i], samples[start], samples[end]);
      if (d > error) {
        error = d;
        split = i;
      }
    }
    if (split > start) {
      points.push(samples[split]);
      start = split;
      travel = 0;
      end = start; // Recheck the remaining samples relative to the new control.
    } else if (travel >= 110 || end === samples.length - 1) {
      const a = samples[start], b = samples[end], length = dist(a, b);
      if (length > 0) {
        // Sparse pointer events can cross several intervals in one frame.
        const n = Math.ceil(length / 125);
        for (let i = 1; i < n; i++) points.push(interpolate(a, b, i / n));
        points.push(b);
      }
      start = end;
      travel = 0;
    }
  }
  if (points.length === 3) {
    const [a, b, c] = points;
    const i = dist(a, b) > dist(b, c) ? 1 : 2;
    if (dist(points[i - 1], points[i]) > 24)
      points.splice(i, 0, interpolate(points[i - 1], points[i], .5));
  }
  if (points.length === 2 && dist(...points) > 12) {
    const [a, b] = points;
    return [a, interpolate(a, b, 1 / 3), interpolate(a, b, 2 / 3), b];
  }
  return points;
}

export function drawable(o, minimum = 3) {
  const start = o.points[0];
  return o.freehand
    ? o.points.some(p => dist(start, p) >= minimum)
    : dist(start, o.points.at(-1)) >= minimum;
}

// Curl is a reversible offset of the controls. Keep both ends fixed.
function curled(points, curl) {
  if (!curl) return points;
  const [x, y] = points[0], [X, Y] = points.at(-1);
  return points.map(([u, v], i) => {
    if (!i || i === points.length - 1) return points[i];
    const t = i / (points.length - 1);
    const h = .0028 * curl * Math.sin(pi * t) * Math.cos(2.4 * t);
    return [u - (Y - y) * h, v + (X - x) * h];
  });
}

// Interpolate locally through every control, shortening the tangents near
// abrupt reversals. One short segment must not swing a longer one past it.
function vinePath(o) {
  const controls = curled(o.points, o.curl);
  const directions = controls.slice(1).map(([x, y], i) => {
    const a = controls[i], d = dist(a, controls[i + 1]) || 1;
    return [(x - a[0]) / d, (y - a[1]) / d];
  });
  const slopes = controls.map((_, i) => {
    const a = directions[i - 1], b = directions[i];
    return a && b ? interpolate(a, b, .5) : a || b;
  });
  const path = [controls[0]];
  for (let i = 1; i < controls.length; i++) {
    const a = controls[i - 1], b = controls[i], d = dist(a, b);
    const before = slopes[i - 1], after = slopes[i];
    const n = Math.max(4, Math.ceil(d / 4));
    for (let j = 1; j <= n; j++) {
      const t = j / n, s = 1 - t;
      const p = j === n ? b : a.map((x, k) =>
        x + (b[k] - x) * t * t * (3 - 2 * t) +
        d * t * s * (s * before[k] - t * after[k]));
      if (dist(path.at(-1), p)) path.push(p);
    }
  }
  return { controls, path };
}

// Preserve the original freehand geometry of existing drawings until the
// artist explicitly smooths a stem. Vines always retain local control.
export function runnerPath(o) {
  const { controls, path } = o.kind === 'stem' && o.smoothStem ? smoothPath(o) : vinePath(o);
  const lengths = [0];
  let len = 0;
  for (let i = 1; i < path.length; i++) {
    len += dist(path[i - 1], path[i]);
    lengths.push(len);
  }
  // Map normalized distance to the spline so leaf spacing and taper are
  // independent of pointer speed and the number of points in each bend.
  function sample(t) {
    if (t <= 0 || !len) return path[0];
    if (t >= 1) return path.at(-1);
    const at = len * t;
    let lo = 0, hi = lengths.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (lengths[mid] <= at) lo = mid;
      else hi = mid;
    }
    return interpolate(path[lo], path[hi], (at - lengths[lo]) / (lengths[hi] - lengths[lo]));
  }
  return { controls, path, sample, len };
}
