import { clamp, mix, pi, randomSource } from '../core/math.js';
import { lead, sweepMark } from './marks.js';

export const nibScale = o => .22 + .0078 * (o.nib ?? 100);

// Short, overlapping runs cross the longer strokes in the throat and
// along the curving sides. Keep the convex face open for paper highlights.
export function hatchSurface(c, g, seed, mode, draft, hatch = 100, width = 1) {
  const { pt, color, len, w } = g;
  const r = randomSource(seed ^ 0x5a11);
  const pen = mode === 6, graphite = mode === 7;
  const dark = pen ? '#12151d' : graphite ? '#282631'
    : mix(color, g.mark === 'leaf' ? '#103042' : '#59113f', .62);
  const lines = clamp(Math.round(len / (pen ? 6.8 : 3.7)), 8, draft ? 15 : 145);
  const count = Math.round(lines * hatch / 100);
  const aspect = clamp(w, .09, .56);
  for (const side of [-1, 1]) {
    const phase = r() * pi;
    for (let i = 0; i < count; i++) {
      const t = (i + r() * .65) / count;
      const base = Math.exp(-t*t * 14);
      const fold = .5 + .5 * Math.sin(phase + 7*t);
      const weight = clamp(.13 + base * .64 + fold * .26 + (side > 0 ? .19 : 0));
      const span = (.23 + .77 * r()) * weight;
      const inset = r() * .09;
      const pitch = aspect * (.28 + .26 * fold);
      const points = [];
      for (let k = 0; k <= 9; k++) {
        const u = k / 9;
        const y = t + pitch * span * u + .006 * Math.sin(pi*u) + .0018*(r()-.5);
        if (y > 1) break;
        points.push(pt(y, side * (1 - inset - span * (u + .06 * Math.sin(pi*u)))));
      }
      if (points.length < 4) continue;
      if (pen) sweepMark(c, points, (.37 + .47 * weight) * width, dark, .72 + .25 * r(), 6);
      else lead(c, points, dark, .42 + r() * .68, .14 + weight * (.24 + .17*r()), r);
    }
  }
}

// Avoid an uninterrupted outline. Drag the point back over parts of each
// contour, with a fresh start and a lift where each stroke runs out.
export function dryEdge(c, side, ink, len, r) {
  const width = clamp(len * .004, .53, 1.45);
  for (let i = 0; i < 6; i++) {
    const from = Math.floor((i + .22 * r()) * side.length / 6);
    const path = side.slice(from, from + Math.ceil(side.length * (.13 + .16 * r())));
    if (path.length < 3) continue;
    lead(c, path, ink, width * (.67 + .52*r()), .53 + .37*r(), r);
    if (i % 2) {
      const shift = r() * 1.8 - .9;
      lead(c, path.map(([x,y]) => [x + shift, y - shift]), ink, width*.54, .45, r);
    }
  }
}
