import { clamp, dist, interpolate, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { keyInk } from './block-ink.js';

// Carve the outside and inside of a raised ridge separately. Walk by arc
// length so a run of narrow cuts doesn't bunch up at a densely sampled tip.
export function keyRidge(edge, width, seed) {
  const r = randomSource(seed ^ 0x554a);
  const lengths = [0];
  let area = 0;
  for (let i = 0; i < edge.length; i++) {
    const p = edge[i], q = edge[(i + 1) % edge.length];
    lengths.push(lengths[i] + dist(p, q));
    area += p[0] * q[1] - p[1] * q[0];
  }
  const length = lengths.at(-1);
  const n = clamp(Math.ceil(length / 1.65), 24, 4096);
  const direction = area >= 0 ? 1 : -1;
  let segment = 0;
  const points = Array.from({length: n}, (_, i) => {
    const s = i * length / n;
    while (segment < edge.length - 1 && lengths[segment + 1] <= s) segment++;
    const t = (s - lengths[segment]) / (lengths[segment + 1] - lengths[segment] || 1);
    return interpolate(edge[segment], edge[(segment + 1) % edge.length], t);
  });

  // Each run has a different length. A few short, deep bites interrupt
  // the long passes. Close both walks on the same pressure at the seam.
  function cuts(scale) {
    const count = Math.max(4, Math.round(length / scale));
    const levels = Array.from({length: count}, () => r() - 0.5);
    return i => {
      const t = count * i / n, k = Math.floor(t);
      const f = t - k;
      return (1 - f) * levels[k] + f * levels[(k + 1) % count];
    };
  }
  const pressure = cuts(38 + 35 * r()), knife = cuts(14), splinter = cuts(4), wear = cuts(46);
  const outer = [], inner = [];
  const reach = Math.min(4, Math.max(1, Math.round(width * n / (length || 1) * 0.47)));
  for (let i = 0; i < n; i++) {
    const [x, y] = points[i], a = points[(i + n - reach) % n], b = points[(i + reach) % n];
    const d = direction / (dist(a, b) || 1);
    const nx = (a[1] - b[1]) * d, ny = (b[0] - a[0]) * d;
    const turn = clamp(1 - dist(a, b) / (dist(a, points[i]) + dist(b, points[i]) || 1));
    const roughness = 0.68 + wear(i);
    const bite = knife(i) * roughness, chip = splinter(i) * roughness;
    const outside = Math.min(4.6, width * (0.29 + 0.29 * bite + 0.17 * chip + 0.07 * (r() - 0.5)));
    const inside = width * clamp(0.73 + 1.12 * pressure(i) + 0.52 * bite - 0.27 * chip
      + turn * 0.62 + 0.11 * (r() - 0.5), 0.17, 1.64);
    outer.push([x - nx * outside, y - ny * outside]);
    inner.push([x + nx * inside, y + ny * inside]);
  }
  return { outer, inner };
}

export function printKey(c, edge, width, seed, alpha = 1) {
  const { outer, inner } = keyRidge(edge, width, seed);
  // The hairline underneath bridges a sharp reversal in a serrated leaf.
  shape(c, edge.concat([edge[0]]), keyInk, alpha, Math.max(0.4, width * 0.37));
  shape(c, outer.concat([outer[0], inner[0]], inner.reverse()), keyInk, alpha);
}

export function woodOutline(c, g, seed) {
  const breadth = g.len * g.w;
  const width = clamp(Math.min(g.len * 0.027 + 1.6, breadth * (g.shaft ? 0.37 : 0.28)), 0.65, 16);
  printKey(c, g.edge, width, g.detailSeed ?? seed);
}
