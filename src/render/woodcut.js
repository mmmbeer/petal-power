import { clamp, mix, pi } from '../core/math.js';
import { shape } from './canvas.js';
import { linePoints, sweepMark } from './marks.js';
import { petalPigment } from './pigment.js';

const key = '#28212a',
  paper = '#fff4d7';

// Cut across the width of a blade in its own frame. A knife incision
// closes at both ends. A gouge leaves a wide, slightly chipped entry.
function cut(c, pt, from, to, position, turn, size, ink, r, knife = false) {
  const a = [],
    b = [];
  const swing = (r() - 0.5) * 0.12;
  const steps = 19;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const t = from + (to - from) * f;
    const u = position + turn * f + swing * Math.sin(pi * f);
    const width = size * (0.84 + 0.28 * r()) * (knife ? Math.sin(pi * f) ** 0.75 : (1 - f) ** 0.66);
    a.push(pt(t, u - width));
    b.push(pt(t, u + width));
  }
  if (ink === paper) c.globalCompositeOperation = 'destination-out';
  shape(c, a.concat(b.reverse()), ink);
  c.globalCompositeOperation = 'source-over';
}

function leafRibs(c, g, r, weight) {
  const { pt, len } = g;
  const n = clamp(Math.floor(len / 38), 3, 11);
  for (let i = 0; i < n; i++) {
    for (const sign of [-1, 1]) {
      const start = 0.07 + ((i + r() * 0.4) * 0.7) / n;
      const branch = linePoints(pt, start, start + 0.15 + r() * 0.066, 0, sign * 0.96, sign * 0.11);
      sweepMark(c, branch, weight * 0.75, key, 1, 4);
      const cut = linePoints(
        pt,
        start + 0.023,
        start + 0.205,
        0.04 * sign,
        sign * 0.82,
        sign * 0.12,
      );
      c.globalCompositeOperation = 'destination-out';
      sweepMark(c, cut.reverse(), weight * 0.64, paper, 1, 4);
      c.globalCompositeOperation = 'source-over';
    }
  }
  sweepMark(c, linePoints(pt, 0, 0.99, 0), weight * 1.3, key, 1, 4);
  sweepMark(c, linePoints(pt, 0.06, 0.84, -0.065), weight * 0.65, paper, 1, 4);
}

export function woodcut(c, o, g, r, draft, throat) {
  const { pt, edge, len, w, color, mark } = g;
  const leaf = mark === 'leaf';
  const breadth = len * w;
  const weight = clamp(Math.min(len * 0.013, breadth * 0.085), 0.7, 5);
  const shade = mix(color, leaf ? '#082e32' : '#60102a', 0.41);
  const tint = mix(color, paper, 0.46);
  // Print a flat colour block, then cut a second block for the turning
  // plane. A tiny registration error can expose the lighter block below.
  shape(c, edge, color);
  const offset = (r() - 0.5) * weight * 0.7;
  c.save();
  c.translate(offset, -offset * 0.6);
  shape(c, linePoints(pt, 0, 1, 0.12, 0.34, -0.21, 48).concat(linePoints(pt, 1, 0, 1.2)), shade);
  shape(
    c,
    linePoints(pt, 0.08, 0.99, -0.84, 0.12, 0.15, 42).concat(
      linePoints(pt, 0.99, 0.08, -0.66, 0.02, 0.55, 42),
    ),
    tint,
  );
  if (!leaf && g.form.reach) {
    const h = clamp(g.form.reach * 1.24, 0.14, 0.54);
    const crest = Array.from({ length: 55 }, (_, i) => {
      const u = i / 27 - 1;
      return pt(h * (1 - u * u) * (0.92 + 0.08 * Math.sin(17 * u)), u);
    });
    shape(c, crest.concat([pt(0, 0)]), throat);
  }
  c.restore();
  // Reserve areas of solid ink. Most cuts begin at a lip or end in a
  // fold. Reversed cuts leave small unprinted islands near the tip.
  const count = clamp(Math.round(breadth / 6.9), 5, draft ? 10 : 42);
  for (let i = 0; i < count; i++) {
    const u = ((i + r() * 0.66) * 1.94) / count - 0.96;
    const wide = 0.32 + r() * 0.62;
    const span = wide / count;
    const light = u < -0.13;
    const stop = 0.91 + r() * 0.08;
    const start = 0.19 + 0.46 * r();
    if (light || r() < 0.29)
      cut(c, pt, stop, start, u, -0.15 * u, span * 0.73, paper, r, i % 3 === 0);
    if (!leaf || breadth < 26)
      cut(
        c,
        pt,
        0.015 + r() * 0.08,
        (light ? 0.21 : 0.45) + r() * 0.35,
        u * 0.88,
        u * 0.09,
        span * (light ? 0.46 : 1.05),
        key,
        r,
      );
    if (!draft && i % 2)
      cut(c, pt, 0.975, 0.79 - r() * 0.1, u + 0.8 / count, -0.022, span * 0.53, key, r, true);
  }
  if (!draft && !g.shaft && breadth > 15) {
    if (leaf) leafRibs(c, g, r, weight);
    else {
      const { spots, veins } = petalPigment(o, g);
      for (const { points, major } of veins) {
        if (major)
          sweepMark(
            c,
            points.map(([t, u]) => pt(t, u)),
            weight * 0.47,
            key,
            0.94,
            4,
          );
      }
      for (const [t, u, size] of spots)
        cut(c, pt, t, t + 0.045 * size, u, 0.025, 0.026 * size, key, r, true);
    }
  }
  for (const s of [-1, 1]) {
    const rim = linePoints(pt, 0.035, 0.97, 0.94 * s, 0, -0.06 * s, 46);
    sweepMark(c, rim, weight * (s < 0 ? 0.74 : 1.25), s < 0 ? paper : key, 1, 4);
  }
  shape(c, edge, key, 1, weight * 2.25);
}
