import { pigments } from './palette.js';
import { clamp, pi, mix } from '../core/math.js';
import { gradient, shape } from './canvas.js';
import { linePoints, sweepMark } from './marks.js';
import { petalPigment } from './pigment.js';

// Integrate a moving fan in the blade frame. Superimpose nested footprints
// so the centre of the fan collects more paint than its soft outer skirt.
function pass(c, pt, r, draft, from, to, lane, turn, radius, ink, load) {
  const steps = draft ? 5 : 16,
    n = draft ? 12 : 28;
  const bow = (r() - 0.5) * 0.28;
  const tilt = (r() - 0.5) * 0.18;
  // Taper the flow at the start and end too. A clipped fan alone
  // leaves a hard horizontal stop across a broad petal.
  const plume = gradient(c, pt(from, lane), pt(to, lane + turn), [
    [0, ink + '00'],
    [0.18, ink + 'e0'],
    [0.48, ink],
    [0.7, ink + 'c6'],
    [1, ink + '00'],
  ]);
  const footprint = (side, spread) => {
    const a = [];
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const swell = Math.sin(pi * u) ** 0.47;
      const width = spread * radius * (0.86 + 0.23 * u) * swell;
      const s = lane + turn * u + bow * swell * swell + width * side;
      const t = from + (to - from) * u + tilt * side * width;
      a.push(pt(clamp(t), s));
    }
    return a;
  };
  for (let j = steps; j > 0; j--) {
    const d = j / steps;
    const opacity = 1 - Math.exp((-load * 6 * d * Math.exp(-3 * d * d)) / steps);
    shape(c, footprint(-1, d).concat(footprint(1, d).reverse()), plume, opacity);
  }
}

// Spray one side of a lifted stencil. A crisp lip on one side and a soft
// plume on the other give each curl depth without tracing its silhouette.
function shield(c, pt, from, to, lane, turn, bow, width, ink, load, draft) {
  const n = draft ? 5 : 22;
  const ridge = linePoints(pt, from, to, lane, turn, bow, 44);
  for (let i = 1; i <= n; i++) {
    const v = i / n;
    const returnEdge = linePoints(pt, to, from, lane + turn, -turn, bow + width * v, 44);
    shape(c, ridge.concat(returnEdge), ink, 1 - Math.exp((-load * (1 - v * v) * 1.5) / n));
  }
}

export function aerosol(c, o, g, r, draft, throat) {
  const { pt, edge, color, mark, form, len, w } = g;
  const leaf = mark === 'leaf';
  const { deep, shadow, body, bright, light } = pigments(color);
  const sweep = (...args) => pass(c, pt, r, draft, ...args);
  const fold = (...args) => shield(c, pt, ...args, draft);
  const base = gradient(c, pt(0.03, 0.23), pt(0.96, -0.39), [
    [0, deep],
    [0.25, shadow],
    [0.52, body],
    [0.8, bright],
    [1, body],
  ]);
  shape(c, edge, base);
  sweep(0.01, 1, 0.37, 0.53, 1.18, shadow, 2.3);
  sweep(0.02, 0.97, 0.48, 0.42, 0.64, deep, leaf ? 2.4 : 1.32);
  sweep(0.04, 0.98, -0.45, 0.41, 0.88, bright, 1.93);
  sweep(0.13, 1, -0.88, 0.23, 0.76, body, 1.6);
  if (g.shaft) return;
  if (leaf) {
    fold(0.01, 0.995, 0, 0, 0, 0.89, deep, 2.5);
    fold(0.03, 0.99, 0, 0, 0, -0.42, light, 1.8);
    if (!draft && len * w > 26)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const t = 0.11 + i * 0.17 + r() * 0.04;
          fold(t, t + 0.23, 0, side * 0.96, side * 0.13, side * 0.23, bright, 1.1);
        }
      }
    return;
  }
  const reach = clamp(form.reach * 1.57, 0.16, 0.8);
  if (form.reach > 0.1 && !o.tulip && !g.rose) {
    const centre = pigments(throat);
    sweep(0.01, reach, -0.13, 0.05, 1.17, centre.body, 3.15);
    sweep(0.015, reach * 0.88, -0.18, 0.18, 0.73, centre.bright, 2.3);
    sweep(0.01, reach * 0.46, 0, -0.06, 0.55, centre.body, 1.3);
  }
  // Retain some reflected petal colour along the shaded side.
  const curl = gradient(c, pt(0.02, 0), pt(0.99, 0), [
    [0, deep],
    [0.29, shadow],
    [0.58, mix(deep, body, 0.3)],
    [0.87, shadow + 'bb'],
    [1, body + '00'],
  ]);
  const bend = 0.09 + r() * 0.14;
  fold(0.015, 0.988, 0.11, 0.61, -bend, 0.76, curl, 1.48);
  fold(0.08, 0.988, 0.15, 0.57, -bend, -0.54, light, 0.86);
  fold(0.16, 0.996, -0.91, 0.29, -0.13, 0.66, light, 2.25);
  sweep(0.29, 0.989, -0.67, 0.24, 0.56, light, 1.79);
  sweep(0.39, 1, 0.51, 0.29, 0.46, bright, 1.27);
  fold(0.19, 0.98, 0.79, 0.1, 0.035, -0.22, bright, 0.94);
  if (draft) return;
  const { spots, veins } = petalPigment(o, g);
  for (const [t, u, size] of spots) sweep(t - 0.035, t + 0.035, u, 0, 0.082 * size, deep, 2.7);
  if (['guides', 'fan', 'chains'].includes(form.pattern)) {
    for (const { points, major } of veins)
      if (major)
        sweepMark(
          c,
          points.map(([t, s]) => pt(t, s)),
          len * 0.009,
          deep,
          0.52,
          9,
        );
  }
  if (len * w > 25) {
    sweepMark(c, linePoints(pt, 0.82, 0.37, -0.83, 0.08, -0.034), len * 0.009, '#fffff4', 0.94, 9);
    sweepMark(c, linePoints(pt, 0.08, 0.62, 0.2, 0.15, -0.12), len * 0.007, deep, 0.8, 9);
  }
}
