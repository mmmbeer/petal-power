import { TAU, clamp, dist, mix, randomSource } from '../core/math.js';
import { smoothContour } from './ink-contour.js';
import { contour, linePoints, loadedBrush } from './marks.js';
import { gradient, shape } from './canvas.js';
import { leafPaint } from './leaf.js';
import { technique, usesOwnFill } from './techniques.js';
import { dryEdge, hatchSurface } from './dry-media.js';
import { petalMarks } from './petal-pigments.js';
import { pullWash, washEdge } from './petal-detail.js';

// A stem, the runner of a vine and the stalk of a compound leaf all have
// a tapered ribbon. Paint it separately so clips never span its leaflets.
function paintStalk(c, o, frame, draft) {
  const { len, stalk } = frame;
  const edge = o.mode === 6 ? smoothContour(stalk, true) : stalk;
  const pt = (t, u) => frame.pt(clamp(t), u);
  const color = o.color,
    seed = o.variation ? o.seed : 632;
  const r = randomSource(seed ^ 0x824);
  const width = dist(pt(0, -1), pt(0, 1)) / 2;
  const g = {
    pt,
    len,
    edge,
    color,
    w: width / len,
    mark: 'leaf',
    shaft: true,
    steps: frame.steps,
    detailSeed: seed,
    r,
    form: { reach: 0, pleats: 0, phase: r() * TAU },
  };
  if (usesOwnFill(o.mode)) return technique(c, o, g, draft);
  const shadow = mix(color, '#092734', 0.54);
  const light = mix(color, '#eef2a1', 0.62);
  const rim = (side) => linePoints(pt, 0, 1, side, 0, 0, frame.steps ?? 80);
  if (o.mode === 2) {
    contour(c, edge, shadow);
    contour(c, rim(-1).concat(rim(0.56).reverse()), color);
    contour(c, rim(-0.78).concat(rim(-0.37).reverse()), light, 0.78);
    return;
  }
  if (o.mode === 6) {
    shape(c, edge, mix(color, '#fffdf4', 0.48));
    return technique(c, o, g, draft);
  }
  const base = dist(pt(0), pt(1)) < 1 ? color : gradient(c, pt(0), pt(1), [
    [0, shadow],
    [0.38, color],
    [0.88, mix(color, light, 0.38)],
    [1, color],
  ]);
  shape(c, edge, base, o.mode === 0 ? 0.73 : o.mode === 1 ? 0.85 : 1);
  if (o.mode >= 4) return technique(c, o, g, draft);
  c.save();
  c.clip();
  if (o.mode === 0) pullWash(c, o, g, shadow, shadow, draft);
  if (o.mode === 1) {
    petalMarks(c, g, shadow, shadow, light, 1, draft);
    hatchSurface(c, g, seed, 1, draft);
  }
  if (o.mode === 3) {
    loadedBrush(c, pt, width, color, shadow, light, r, draft);
    loadedBrush(
      c,
      (t, u) => pt(0.04 + 0.87 * t, -0.45 + u * 0.23),
      width * 0.23,
      light,
      color,
      '#fff6d1',
      r,
      draft,
      0.72,
    );
  }
  c.restore();
  for (const side of [-1, 1]) {
    if (o.mode === 0) washEdge(c, o, rim(side), shadow, len, r);
    if (o.mode === 1) dryEdge(c, rim(side), shadow, len, r);
  }
}

export function paintStem(c, o, g, draft) {
  paintStalk(c, o, g.shaft || g, draft);
  for (const blade of g.parts) leafPaint(c, o, blade, draft);
}
