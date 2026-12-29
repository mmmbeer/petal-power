import { clamp, dist, interpolate, mix, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { defaultValue } from '../media/options.js';
import { keyInk, unprinted } from './block-ink.js';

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

// Keep the original near-black ink in existing drawings. The darkest
// setting prints pure black. Interior gouges retain their own pigment.
function borderInk({ borderBlackness = defaultValue('borderBlackness') }) {
  const original = defaultValue('borderBlackness');
  if (borderBlackness === original) return keyInk;
  return borderBlackness < original
    ? mix(unprinted, keyInk, borderBlackness / original)
    : mix(keyInk, '#000000', (borderBlackness - original) / (100 - original));
}

// Small stamens and open arcs around pollen need only a single line.
export function printLine(c, o, path, width, alpha = 1) {
  const scale = (o.borderThickness ?? 100) / 100;
  if (scale) shape(c, path, borderInk(o), alpha, width * scale);
}

export function printKey(c, o, edge, width, seed, alpha = 1) {
  const scale = (o.borderThickness ?? 100) / 100;
  if (!scale) return;
  const ink = borderInk(o);
  const { outer, inner } = keyRidge(edge, width * scale, seed);
  // Bridge sharp reversals without extending beyond the stamp padding.
  const bridge = Math.min(9.2, Math.max(0.4, width * 0.37) * scale);
  shape(c, edge.concat([edge[0]]), ink, alpha, bridge);
  shape(c, outer.concat([outer[0], inner[0]], inner.reverse()), ink, alpha);
}

export function woodOutline(c, o, g, seed) {
  const breadth = g.len * g.w;
  const width = clamp(Math.min(g.len * 0.027 + 1.6, breadth * (g.shaft ? 0.37 : 0.28)), 0.65, 16);
  printKey(c, o, g.edge, width, g.detailSeed ?? seed);
}
