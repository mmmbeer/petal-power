// Stalks share the gesture frame and path controls of petals. A vine grows
// alternating leaf blades from the local tangent of that same editable path.

import { leafSpec } from '../catalog/species.js';
import { TAU, clamp, dist, mix, randomSource } from '../core/math.js';
import { axis } from './axis.js';
import { bladeGeometry } from './blade.js';
import { petalBend } from './petal.js';

function stemGeometry(o) {
  const a = axis(o.points, o),
    { dx, dy, len, sample } = a;
  const vine = o.kind === 'vine',
    v = o.variation / 100,
    r = randomSource(v ? o.seed : 632);
  const bend = petalBend(o.points, a),
    phase = r() * TAU;
  const width = (Math.min(17, Math.max(2.5, len * 0.012)) * o.size) / 100;
  function spine(t) {
    const p = sample(t);
    const h =
      4 *
      t *
      (1 - t) *
      (bend * (1 - 2 * t) + v * len * (vine ? 0.053 : 0.008) * Math.sin(8 * t + phase));
    return [p[0] - dy * h, p[1] + dx * h];
  }
  function tangent(t) {
    const p = spine(clamp(t - 0.008)),
      q = spine(clamp(t + 0.008)),
      L = dist(p, q) || 1;
    return [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  }
  function pt(t, s = 0) {
    const p = spine(t);
    if (!s) return p;
    const [u, w] = tangent(t),
      d =
        s *
        width *
        (1 - 0.59 * t) *
        (vine ? clamp((1 - t) * 14) : 1) *
        (1 + 0.05 * v * Math.sin(t * 31 + phase));
    return [p[0] - w * d, p[1] + u * d];
  }
  const rim = (s) =>
    Array.from(
      {
        length: 81,
      },
      (_, i) => pt(i / 80, s),
    );
  const stalk = rim(-1).concat(rim(1).reverse()),
    parts = [];
  if (vine) {
    const count = clamp(Math.round(len / 113), 4, 12),
      spec = leafSpec(o.species);
    for (let j = 0; j < count; j++) {
      const t = 0.06 + (0.83 * (j + 0.5)) / count,
        base = spine(t),
        [u, w] = tangent(t);
      const angle = (j % 2 ? -1 : 1) * (0.96 - 0.29 * t + (r() - 0.5) * v * 0.46);
      const L =
        (len / count) *
        1.39 *
        (1.23 - 0.59 * t) *
        (0.67 + (0.33 * o.size) / 100) *
        (1 + v * (r() - 0.5) * 0.44);
      const x = L * (u * Math.cos(angle) - w * Math.sin(angle)),
        y = L * (w * Math.cos(angle) + u * Math.sin(angle));
      const points = [
        base,
        [base[0] + x * 0.48 + u * L * 0.09, base[1] + y * 0.48 + w * L * 0.09],
        [base[0] + x, base[1] + y],
      ];
      parts.push(
        bladeGeometry(
          {
            ...o,
            kind: 'leaf',
            id: 30,
            points,
            bend1: 0,
            bend2: 0,
            curl: 0,
            size: 95,
            color: mix(o.color, j % 2 ? '#bbd36d' : '#244432', 0.16),
            seed: o.seed + 7919 * j,
          },
          spec,
        ),
      );
    }
    // The terminal blade hides the cut end and follows the final tangent.
    const joint = 1 - 0.92 / count;
    parts.push(
      bladeGeometry(
        {
          ...o,
          kind: 'leaf',
          id: 30,
          bend1: 0,
          bend2: 0,
          curl: 0,
          points: [spine(joint), spine((joint + 1) / 2), spine(1)],
          size: 88,
          seed: o.seed + 15493,
        },
        spec,
      ),
    );
  }
  return {
    stem: true,
    parts,
    stalk,
    pt,
    rim,
    len,
    origin: spine(0),
    tip: spine(1),
    edge: stalk.concat(...parts.map((g) => g.edge)),
  };
}

export { stemGeometry };
