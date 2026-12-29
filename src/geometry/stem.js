// Existing drawings and studio artwork retain their original two-bend fit.
// New strokes grow leaves along the full editable path.

import { stemOutline } from './stem-detail.js';
import { leafSpec } from '../catalog/species.js';
import { TAU, clamp, dist, mix, randomSource } from '../core/math.js';
import { runnerPath } from './runner.js';
import { axis } from './axis.js';
import { bladeGeometry } from './blade.js';
import { petalBend } from './petal.js';

// Brush size also sets the length of a vine's leaves. Override only the stalk.
export function stemWidth(o) {
  if (o.kind === 'stem' || o.kind === 'vine') return o.stemWidth ?? o.size ?? 100;
}

export function stemFrame(o) {
  const a = o.freehand ? runnerPath(o) : axis(o.points, o),
    { dx, dy, len, sample } = a;
  const vine = o.kind === 'vine',
    v = o.variation / 100,
    r = randomSource(v ? o.seed : 632);
  const bend = o.freehand ? 0 : petalBend(o.points, a),
    phase = r() * TAU;
  const width = (Math.min(17, Math.max(2.5, len * 0.012)) * stemWidth(o)) / 100;
  function spine(t) {
    const p = sample(t);
    if (o.freehand) return p;
    const h =
      4 *
      t *
      (1 - t) *
      (bend * (1 - 2 * t) + v * len * (vine ? 0.053 : 0.008) * Math.sin(8 * t + phase));
    return [p[0] - dy * h, p[1] + dx * h];
  }
  const step = o.freehand ? Math.min(.008, 3 / len) : .008;
  function tangent(t) {
    const p = spine(clamp(t - step)),
      q = spine(clamp(t + step)),
      L = dist(p, q);
    if (!L) {
      const mid = spine(t), d = dist(p, mid);
      return d ? [(mid[0] - p[0]) / d, (mid[1] - p[1]) / d] : [1, 0];
    }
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
  const steps = o.freehand ? Math.max(80, Math.ceil(len / 4)) : 80;
  const rim = (s) =>
    Array.from(
      {
        length: steps + 1,
      },
      (_, i) => pt(i / steps, s),
    );
  return { a, pt, spine, tangent, len, width, steps, rim, v, r };
}

function stemGeometry(o) {
  const frame = stemFrame(o);
  const { a, pt, spine, tangent, len, steps, rim, v, r } = frame;
  const vine = o.kind === 'vine';
  const stalk = stemOutline(o, frame),
    parts = [];
  if (vine) {
    // Add one leaf at a time. Once the vine has reached full spacing,
    // earlier joints stay put as the pointer extends the tip.
    const spacing = Math.min(108, len / 5);
    const count = o.freehand ? Math.max(4, Math.floor(len / spacing) - 1)
      : clamp(Math.round(len / 113), 4, 12);
    const spec = leafSpec(o.species);
    for (let j = 0; j < count; j++) {
      const t = o.freehand ? ((j + .78) * spacing) / len : 0.06 + (0.83 * (j + 0.5)) / count,
        base = spine(t),
        [u, w] = tangent(t);
      const angle = (j % 2 ? -1 : 1) * (0.96 - 0.29 * t + (r() - 0.5) * v * 0.46);
      // Leave room for the next blade where the stem turns back on itself.
      const reach = o.freehand
        ? clamp(dist(base, spine(Math.min(1, t + 1.45 * spacing / len))) * .69, spacing * .4, spacing)
        : len / count;
      const L =
        reach *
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
    let joint = o.freehand ? 1 - spacing / len : 1 - 0.92 / count;
    // A tight final loop can put the leaf base directly on the tip.
    if (o.freehand && dist(spine(joint), spine(1)) < 3) joint = 1 - 0.46 / count;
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
    ...(o.freehand && { controls: a.controls, path: a.path, steps }),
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
