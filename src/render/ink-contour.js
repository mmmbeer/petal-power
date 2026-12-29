import { TAU, clamp, dist, interpolate, randomSource } from '../core/math.js';

// Redistribute samples by distance before smoothing. A petal's original
// samples crowd near the tip and a fold may repeat its endpoints.
export function smoothContour(edge, shaft = false) {
  const lengths = [0];
  for (let i = 0; i < edge.length; i++) {
    lengths.push(lengths[i] + dist(edge[i], edge[(i + 1) % edge.length]));
  }
  const length = lengths.at(-1);
  if (length < .01) return edge;
  const count = clamp(Math.ceil(length / 2.4), 40, shaft ? Math.max(384, Math.ceil(length / 5)) : 384);
  let segment = 0;
  const points = Array.from({ length: count }, (_, i) => {
    const s = length * i / count;
    while (segment < edge.length - 1 && lengths[segment + 1] <= s) segment++;
    const t = (s - lengths[segment]) / (lengths[segment + 1] - lengths[segment] || 1);
    return interpolate(edge[segment], edge[(segment + 1) % edge.length], t);
  });
  // Average over a short, circular arc. Thin stems need a smaller radius
  // so their two margins don't collapse into one another at the ends.
  const sigma = shaft ? .9 : Math.max(.9, count * .0078);
  const radius = Math.ceil(3 * sigma);
  const weights = Array.from({ length: radius + 1 }, (_, k) => Math.exp(-.5 * (k / sigma) ** 2));
  const sum = 2 * weights.reduce((a, b) => a + b) - 1;
  return points.map(([x, y], i) => {
    for (let j = 1; j <= radius; j++) {
      const a = points[(i + count - j) % count], b = points[(i + j) % count];
      x += weights[j] * (a[0] + b[0]);
      y += weights[j] * (a[1] + b[1]);
    }
    return [x / sum, y / sum];
  });
}

// Use a wider span for the turn than for the local normal. Pressure
// starts to build before the tip arrives at the tightest part of a curve.
function traceContour(edge, sample) {
  const n = edge.length;
  const reach = Math.max(2, Math.round(n * .021));
  const at = i => edge[(i + n) % n];
  const turn = edge.map((p, i) => {
    const a = at(i - reach), b = at(i + reach);
    const dot = (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]);
    const cosine = dot / (dist(a, p) * dist(p, b) || 1);
    return Math.sqrt(clamp((1 - cosine) * .65));
  });
  return edge.map(([x, y], i) => {
    const a = at(i - 1), b = at(i + 1);
    const bend = (turn[(i + n - 1) % n] + 2 * turn[i] + turn[(i + 1) % n]) * .25;
    const length = dist(a, b) || 1;
    return sample(x, y, (a[1] - b[1]) / length, (b[0] - a[0]) / length, bend, i / n);
  });
}

// The nib straddles the clipping contour. Lean it inwards as the hand
// slows around a bend, then ease it back to half contact on straight runs.
// This changes the visible stroke width without moving the outside edge.
export function nibPath(edge, width) {
  const n = edge.length;
  const area = edge.reduce((sum, [x, y], i) => {
    const [u, v] = edge[(i + 1) % n];
    return sum + x * v - y * u;
  }, 0);
  return traceContour(edge, (x, y, nx, ny, bend) => {
    const shift = Math.sign(area) * width * .135 * bend;
    return [x + shift * nx, y + shift * ny];
  });
}

// A flexible pen presses harder moving down the page and relaxes on
// upstrokes. Vary pressure over long arcs, returning to the same pressure
// at the join. Keep this independent of the number of interior hatches.
export function penRibbon(edge, width, seed, half = false) {
  const r = randomSource(seed ^ 0x8f6d297);
  const tilt = .18 + .32 * r();
  const phase = r() * TAU, lift = r() * TAU;
  const outer = [];
  const inner = traceContour(edge, (x, y, nx, ny, bend, t) => {
    const a = TAU * t;
    const down = ny * Math.sin(tilt) - nx * Math.cos(tilt);
    const pressure = 1 + .17 * down + .32 * bend
      + .115 * Math.sin(3 * a + phase) + .065 * Math.sin(7 * a + lift);
    const radius = width * pressure * .5;
    outer.push([x - radius * nx, y - radius * ny]);
    return [x + radius * nx, y + radius * ny];
  });
  if (half) {
    // In a packed seed head, ink just the shadow side of each floret.
    outer.length = inner.length = Math.floor(edge.length / 2) + 1;
  } else {
    outer.push(outer[0]);
    inner.push(inner[0]);
  }
  return outer.concat(inner.reverse());
}
