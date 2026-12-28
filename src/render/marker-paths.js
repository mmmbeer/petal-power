import { clamp, interpolate, pi } from '../core/math.js';
import { defaultValue, maxValue } from '../media/options.js';

// A hand pivots at the wrist for a few strokes, then shifts its grip.
// Accumulate the actual distance advanced on each side of the nib. Different
// advances on the left and right let neighboring strokes fan out and converge.
function travel(count, r) {
  const steps = [];
  let lean, pace, bow, remaining = 0;
  for (let i = 0; i < count; i++) {
    if (!remaining) {
      remaining = 2 + Math.floor(4 * r());
      lean = (r() - .5) * 1.2;
      pace = .65 + .7 * r();
      bow = (r() - .5) * .48;
    }
    remaining--;
    const width = pace * (.65 + .7 * r());
    const pivot = lean + (r() - .5) * .94;
    const arc = bow + (r() - .5) * .34;
    steps.push({ width, pivot, arc, flutter: (r() - .5) * .09 });
  }
  return steps;
}

// Use the visible span of a curved pass for pressure changes and nib lifts.
// Intersect each contour segment with the sampled pass in its local frame.
function limits(edge, row, left, stride) {
  const at = u => {
    const f = clamp((u - left) / stride, 0, row.length - 1);
    const j = Math.min(row.length - 2, Math.floor(f));
    return row[j] + (row[j + 1] - row[j]) * (f - j);
  };
  let lo = Infinity, hi = -Infinity;
  let [a, b] = edge.at(-1), last = b - at(a);
  for (const [u, v] of edge) {
    const next = v - at(u);
    if ((next < 0) !== (last < 0)) {
      const hit = a + (u - a) * last / (last - next);
      lo = Math.min(lo, hit);
      hi = Math.max(hi, hit);
    }
    a = u;
    last = next;
  }
  return [lo, hi];
}

export function markerPaths(edge, angle, r, percent = defaultValue('overlap')) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const point = (u, v) => [dx * v - dy * u, dy * v + dx * u];
  let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
  const frame = edge.map(([x, y]) => {
    const u = y * dx - x * dy, v = x * dx + y * dy;
    left = Math.min(left, u);
    right = Math.max(right, u);
    low = Math.min(low, v);
    high = Math.max(high, v);
    return [u, v];
  });
  const length = high - low;
  const count = clamp(Math.round(length / clamp(4 + length * (.044 + .019 * r()), 5, 41)), 3, 64);
  const step = length / count;
  const fraction = clamp(percent, 0, maxValue('overlap')) / 100;
  const halfJoin = step * fraction / (2 * (1 - fraction));
  const samples = clamp(Math.ceil((right - left) / 12), 6, 48);
  left -= 1;
  const stride = (right + 1 - left) / samples;
  const moves = travel(count, r);
  const rows = Array.from({ length: count + 1 }, () => []);
  const swing = clamp((right - left) / (step * 7 || 1));
  for (let j = 0; j <= samples; j++) {
    const t = j / samples;
    let sum = 0;
    rows[0].push(low - 1);
    for (const [i, move] of moves.entries()) {
      const drift = move.pivot * (t - .5) + move.arc * Math.sin(t * pi)
        + move.flutter * Math.sin(t * 3 * pi);
      sum += move.width * Math.max(.26, 1 + swing * drift);
      rows[i + 1].push(sum);
    }
    // Normalize each column separately. Even the narrowest return stroke
    // stays in order through a turn, with no exposed paper between passes.
    for (let i = 1; i < count; i++) rows[i][j] = low + length * rows[i][j] / sum;
    rows[count][j] = high + 1;
  }
  const seams = rows.map((row, i) => {
    const [lo, hi] = limits(frame, row, left, stride);
    const load = r() < .22 ? .14 + .38 * r() : .84 + .72 * r();
    const start = r() < .45 ? r() * .52 : -.3;
    const stop = r() < .42 ? .55 + r() * .45 : 1.3;
    const phase = 2 * pi * r();
    const before = [], after = [];
    row.forEach((v, j) => {
      const u = left + j * stride;
      const t = hi > lo ? clamp((u - lo) / (hi - lo)) : j / samples;
      const contact = clamp(Math.min(t - start, stop - t) * 4);
      const pressure = 1 + .57 * Math.sin(4.2 * t + phase) + .12 * Math.sin(13 * t + phase);
      const spread = halfJoin * Math.min(2.15, load * pressure * (.035 + .965 * contact));
      const previous = rows[i - 1]?.[j] ?? -Infinity;
      const next = rows[i + 1]?.[j] ?? Infinity;
      const half = Math.min(spread, .46 * (v - previous), .46 * (next - v));
      before.push(point(u, v - half));
      after.push(point(u, v + half));
    });
    return { before, after };
  });

  const passes = moves.map((_, i) => {
    const a = seams[i].before, b = seams[i + 1].after;
    const mid = rows[i].map((v, j) => (v + rows[i + 1][j]) / 2);
    let [lo, hi] = limits(frame, mid, left, stride);
    if (hi < lo) lo = hi = left;
    // Positions on the visible part, measured from the starting end of
    // each sweep. The outline clip handles deep clefts and serrations.
    function at(t, across) {
      const u = lo + (hi - lo) * (i % 2 ? 1 - t : t);
      const f = clamp((u - left) / stride, 0, samples);
      const j = Math.min(samples - 1, Math.floor(f));
      const sample = side => interpolate(side[j], side[j + 1], f - j);
      return interpolate(sample(a), sample(b), across);
    }
    const points = i % 2 ? a.slice().reverse().concat(b) : a.concat(b.slice().reverse());
    return { points, at, span: hi - lo, position: (mid[samples >> 1] - low) / (length || 1) };
  });
  return { passes, step };
}
