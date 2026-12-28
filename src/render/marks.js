import { TAU, clamp, dist, interpolate, pi } from '../core/math.js';
import { shape } from './canvas.js';

// Taper pressure along a bent stroke. Use the same boundary for dry pencil
// lines, wet washes and the cut edge of a vector shape.
function sweepMark(c, points, width, color, alpha, mode, tip = 0.08) {
  const l = [],
    r = [];
  for (let j = 0; j < points.length; j++) {
    const t = j / (points.length - 1),
      p = points[j],
      a = points[j - 1] || p,
      b = points[j + 1] || p;
    const size = (width * (tip + (1 - tip) * (1 - t) ** 0.72)) / (dist(a, b) || 1);
    const x = (a[1] - b[1]) * size,
      y = (b[0] - a[0]) * size;
    l.push([p[0] + x, p[1] + y]);
    r.push([p[0] - x, p[1] - y]);
  }
  const outline = l.concat(r.reverse());
  if (mode === 2) contour(c, outline, color, alpha);
  else shape(c, outline, color, alpha);
}
function linePoints(pt, start, end, side, shift = 0, wave = 0, n = 22) {
  return Array.from(
    {
      length: n + 1,
    },
    (_, i) => {
      let u = i / n;
      return pt(start + u * (end - start), side + shift * u + wave * Math.sin(u * pi));
    },
  );
}
// Fit editable cubic segments to the sampled silhouettes. Split at the
// largest deviation, keeping tight notches and serrations as separate spans.
function contour(c, points, color, alpha = 1) {
  if (!c.bezierCurveTo) {
    shape(c, points, color, alpha);
    return;
  }
  function span(lo, hi) {
    const a = points[lo],
      b = points[hi];
    if (hi - lo < 3) {
      for (let i = lo + 1; i <= hi; i++) c.lineTo(...points[i]);
      return;
    }
    const stride = Math.max(1, Math.floor((hi - lo) / 5));
    const u = interpolate(a, points[lo + stride], (hi - lo) / (3 * stride));
    const v = interpolate(b, points[hi - stride], (hi - lo) / (3 * stride));
    let split = 0,
      err = 0.32 * 0.32;
    for (let i = lo + 1; i < hi; i++) {
      const f = (i - lo) / (hi - lo),
        g = 1 - f;
      const dx =
        g * g * g * a[0] + 3 * f * g * g * u[0] + 3 * f * f * g * v[0] + f * f * f * b[0] - points[i][0];
      const dy =
        g * g * g * a[1] + 3 * f * g * g * u[1] + 3 * f * f * g * v[1] + f * f * f * b[1] - points[i][1];
      if (dx * dx + dy * dy > err) {
        split = i;
        err = dx * dx + dy * dy;
      }
    }
    if (split) {
      span(lo, split);
      span(split, hi);
    } else c.bezierCurveTo(...u, ...v, ...b);
  }
  c.beginPath();
  c.moveTo(...points[0]);
  span(0, points.length - 1);
  c.closePath();
  c.fillStyle = color;
  c.globalAlpha = alpha;
  c.fill();
}
// Paper-space lead size. Lift the tip at both ends of a pass, and let
// adjacent passes overlap. Each pass follows the surface, including folds.
function lead(c, pts, ink, size, pressure, r) {
  const a = [],
    b = [],
    phase = r() * TAU;
  const radius = Math.min(1.48, size) * (0.73 + 0.42 * r());
  for (let i = 0; i < pts.length; i++) {
    const t = i / (pts.length - 1),
      p = pts[i],
      prev = pts[i - 1] || p,
      next = pts[i + 1] || p;
    const d = dist(prev, next) || 1,
      dx = (next[1] - prev[1]) / d,
      dy = (prev[0] - next[0]) / d;
    const lift = Math.sin(pi * t) ** 0.48;
    const w = radius * lift * (0.85 + 0.16 * Math.cos(6 * t + phase) + 0.18 * r());
    const drift = radius * (0.35 * Math.sin(9 * t + phase) + 0.16 * (r() - 0.5)) * lift;
    a.push([p[0] + dx * (drift + w), p[1] + dy * (drift + w)]);
    b.push([p[0] + dx * (drift - w), p[1] + dy * (drift - w)]);
  }
  shape(c, a.concat(b.reverse()), ink, pressure);
}
// A flat brush carries a band of mixed pigment. Its split ends leave
// adjacent tracks that follow the same turn, with varying paint loads.
function loadedBrush(c, sample, width, ink, shade, glint, r, draft, opacity = 1) {
  const phase = r() * TAU,
    n = draft ? 7 : 19,
    breaks = 0.07 + 0.15 * r(),
    lift = 0.12 + 0.44 * r();
  const track = (u, start, end) => {
    const pts = [];
    for (let j = 0; j <= n; j++) {
      const t = clamp(start + ((end - start) * j) / n);
      const trail =
        breaks * (0.42 * Math.sin(8 * u + phase) + 0.24 * Math.sin(22 * u + phase) + 0.32 * u);
      const s = clamp(t * (1 - breaks + trail) + (0.026 + 0.024 * Math.cos(6 * u + phase)) * (1 - t));
      const w =
        lift +
        0.12 * (1 - t) +
        (0.94 - lift) * Math.sin(t * pi) ** 0.54 +
        0.062 * Math.cos(6 * t + phase);
      pts.push(sample(s, w * u + 0.07 * Math.sin(t * 8 + phase)));
    }
    return pts;
  };
  const ribbon = (u, v, tone, alpha) =>
    shape(c, track(u, 0, 1).concat(track(v, 1, 0)), tone, opacity * alpha);
  ribbon(-1, 1, ink, 0.74);
  if (draft) return;
  ribbon(0.48, 0.95, shade, 0.21);
  ribbon(-0.91, -0.43, glint, 0.23);
  // A fan separates into tufts. Each ridge has a pigment-rich furrow
  // beside it and a slightly longer, much finer trail at the lifting end.
  const strands = clamp(Math.round(width / 4.8), 2, 8);
  for (let j = 0; j < strands; j++) {
    const u = ((j + .15 + .7*r()) / strands) * 2 - 1;
    const start = r() * .29, end = .64 + .36*r();
    const widthAtRoot = clamp(width*(.036 + .066*r()), .32, 1.55);
    const strength = opacity * (.18 + .29*r());
    sweepMark(c, track(u, start, end), widthAtRoot, shade, strength, 3);
    const crest = u - .52 / strands;
    sweepMark(c, track(crest, start + .04, Math.min(1, end + .09)),
      widthAtRoot * .72, glint, strength, 3);
    if (j % 3 === 0) sweepMark(c, track(u+.1/strands, .51, 1), .52, glint, .39*opacity, 3);
  }
}

export { contour, lead, linePoints, loadedBrush, sweepMark };
