import { leafSpec } from '../catalog/species.js';
import { interpolate, mix, randomSource } from '../core/math.js';
import { axis } from './axis.js';
import { bladeGeometry } from './blade.js';
import { stemGeometry } from './stem.js';

function petalGeometry(o) {
  if (o.kind === 'stem' || o.kind === 'vine') return stemGeometry(o);
  const spec = o.kind === 'leaf' && Number.isInteger(o.species) ? leafSpec(o.species) : null;
  if (!spec || !spec[6]) return bladeGeometry(o, spec);
  const { sample, len, dx, dy } = axis(o.points, o),
    pairs = spec[6],
    parts = [],
    stalk = [];
  // The parent axis already carries the path edits.
  const child = {
    ...o,
    bend1: 0,
    bend2: 0,
    curl: 0,
  };
  const start = pairs === 1 ? 0.31 : 0.17,
    stop = pairs === 1 ? 0.36 : pairs === 2 ? 0.54 : 0.65;
  const width = o.size / 100,
    seed = randomSource(o.variation ? o.seed : 632);
  for (let j = 0; j < pairs; j++) {
    const u = j / Math.max(1, pairs - 1),
      t = start + (stop - start - 0.095) * u;
    for (const side of [-1, 1]) {
      const spread =
        side *
        width *
        len *
        (pairs === 1 ? 0.39 : pairs === 2 ? 0.29 : 0.26) *
        (1 - 0.28 * u) *
        (1 + (seed() - 0.5) * o.variation * 0.0025);
      const joint = t + ((seed() - 0.5) * 0.032 * o.variation) / 100;
      const reach = (pairs === 1 ? 0.37 : pairs === 2 ? 0.173 : 0.155) + u * 0.049;
      const root = sample(joint),
        end = sample(joint + reach * (1 + ((seed() - 0.5) * 0.32 * o.variation) / 100));
      const tip = [end[0] - dy * spread, end[1] + dx * spread];
      const mid = interpolate(root, tip, 0.54),
        arch = (side * len * (0.023 + 0.038 * seed()) * o.variation) / 100;
      mid[0] += dx * arch;
      mid[1] += dy * arch;
      const p = {
        ...child,
        points: [root, mid, tip],
        seed: Math.imul(o.seed, 31) + Math.imul(parts.length + 1, 2654435761),
        size: 80 + width * 15,
        color: mix(o.color, side > 0 ? '#0d4428' : '#d1ed92', 0.08),
      };
      parts.push(bladeGeometry(p, spec));
    }
  }
  parts.push(
    bladeGeometry(
      {
        ...child,
        points: [sample(stop), sample((1 + stop) / 2), sample(1)],
      },
      spec,
    ),
  );
  const reach = stop + 0.09;
  function pt(t, side = 0) {
    const c = sample(t * reach);
    const w = len * 0.009 * side * (1 - 0.77 * t);
    return [c[0] - dy * w, c[1] + dx * w];
  }
  for (const side of [-1, 1])
    for (let i = 0; i <= 32; i++) {
      stalk.push(pt(side < 0 ? i / 32 : 1 - i / 32, side));
    }
  return {
    parts,
    stalk,
    pt: sample,
    shaft: { pt, stalk, len: len * reach, origin: pt(0), tip: pt(1) },
    edge: stalk.concat(...parts.map((part) => part.edge)),
  };
}

export { petalGeometry };
