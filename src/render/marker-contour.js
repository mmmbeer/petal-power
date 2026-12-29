import { clamp, dist, interpolate } from '../core/math.js';

// Redistribute samples by distance before smoothing. A petal's original
// samples crowd near the tip and a fold may repeat its endpoints.
export function markerContour(edge, shaft = false) {
  const lengths = [0];
  for (let i = 0; i < edge.length; i++) {
    lengths.push(lengths[i] + dist(edge[i], edge[(i + 1) % edge.length]));
  }
  const length = lengths.at(-1);
  if (length < .01) return edge;
  const count = clamp(Math.ceil(length / 2.4), 40, 384);
  let segment = 0;
  const points = Array.from({ length: count }, (_, i) => {
    const s = length * i / count;
    while (segment < edge.length - 1 && lengths[segment + 1] <= s) segment++;
    const t = (s - lengths[segment]) / (lengths[segment + 1] - lengths[segment] || 1);
    return interpolate(edge[segment], edge[(segment + 1) % edge.length], t);
  });
  // Average over a short, circular arc. Thin stems need a smaller radius
  // so their two margins don't collapse into one another at the ends.
  const sigma = Math.max(.9, count * (shaft ? .0018 : .0078));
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

// The nib straddles the clipping contour. Lean it inwards as the hand
// slows around a bend, then ease it back to half contact on straight runs.
// This changes the visible stroke width without moving the outside edge.
export function nibPath(edge, width) {
  const n = edge.length;
  const area = edge.reduce((sum, [x, y], i) => {
    const [u, v] = edge[(i + 1) % n];
    return sum + x * v - y * u;
  }, 0);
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
    const shift = Math.sign(area) * width * .135 * bend / (dist(a, b) || 1);
    return [x - shift * (b[1] - a[1]), y + shift * (b[0] - a[0])];
  });
}
