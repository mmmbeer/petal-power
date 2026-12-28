import { clamp, mix } from '../../core/math.js';
import { gradient, shape } from '../canvas.js';
import { lead, sweepMark } from '../marks.js';
import { pigments } from '../palette.js';
import { nibScale } from '../dry-media.js';
import { amount } from '../graffiti.js';

const block = '#28212a',
  paper = '#fff4d7',
  nib = '#151621',
  key = '#160c2b';

// At pollen scale a whole petal's worth of detail closes the gaps between
// florets. Keep one cut or nib turn, adding interior work on wider folds.
export function centerFill(c, o, ink, a, b, width) {
  if (o.mode === 6) return mix(ink, '#fffdf4', 0.53);
  if (o.mode !== 9 || width < 2 || !c.createLinearGradient) return ink;
  const tones = pigments(ink);
  return gradient(c, a, b, [
    [0, tones.bright],
    [0.45, tones.body],
    [0.8, tones.shadow],
    [1, tones.deep],
  ]);
}

export function finishFold(c, o, rim, path, width, shade, glint, alpha, r) {
  const band = (u, v, a, b, tone, load = 1) =>
    shape(c, path(u, a, b).concat(path(v, b, a)), tone, load * alpha);
  const edge = (tone, weight, load = 1) =>
    shape(c, rim.concat([rim[0]]), tone, alpha * load, weight);
  if (o.mode === 4) {
    band(0.34, 1, 0.01, 0.97, shade);
    edge(block, clamp(0.17 * width, 0.32, 4.8));
    if (width > 2)
      sweepMark(c, path(-0.56, 0.82, 0.12, 0.065), Math.min(width * 0.16, 3.3), paper, alpha, 4);
  } else if (o.mode === 5) {
    const n = clamp(Math.ceil(width / 5), 2, 8);
    for (let j = 0; j < n; j++) {
      const u = -1 + (2 * j) / n,
        stop = 0.84 + 0.14 * r();
      band(u, u + 2.18 / n, 0.045, stop, j === 0 ? glint : shade, 0.25 + 0.14 * r());
      band(u, u + 2.14 / n, stop - 0.09, stop, shade, 0.28 * ((o.bleed ?? 100) / 100));
    }
  } else if (o.mode === 6) {
    const weight = nibScale(o);
    edge(nib, clamp(width * 0.125, 0.82, 2.1) * weight);
    if (width < 3) return;
    const count = Math.round(clamp(Math.round(width * 0.7), 3, 25) * ((o.hatch ?? 100) / 100));
    for (let i = 0; i < count; i++) {
      const t = 0.08 + (0.73 * i) / count;
      const hatch = [
        path(0.93, t, t)[0],
        path(0.66, t + 0.036, t + 0.036)[0],
        path(0.16 + 0.4 * r(), t + 0.08, t + 0.08)[0],
      ];
      sweepMark(c, hatch, 0.48 * weight, nib, alpha, 6);
    }
  } else if (o.mode === 9) {
    const strength = amount(o);
    if (!strength) return;
    edge(key, clamp(width * 0.29, 0.54, 7) * Math.sqrt(strength), Math.min(1, strength));
    if (width > 2) {
      sweepMark(
        c,
        path(-0.52, 0.85, 0.18),
        Math.min(width * 0.19, 4),
        '#fff689',
        alpha * strength,
        9,
      );
      if (width > 8)
        sweepMark(
          c,
          path(0.64, 0.11, 0.59),
          Math.min(width * 0.13, 3),
          '#ff267b',
          alpha * strength,
          9,
        );
    }
  }
}

export function finishDab(c, o, pts, point, width, shadow, bright, r, packed) {
  // Florets share edges in a packed disk. Ink only the shadow side there.
  const outline = packed ? pts.slice(0, 6) : pts.concat([pts[0]]);
  const slash = [point(-0.72, 0.1), point(-0.29, -0.75), point(0.6, -0.46), point(-0.1, -0.16)];
  switch (o.mode) {
    case 4:
      shape(c, outline, block, 1, clamp(width * 0.22, 0.42, 2.7));
      shape(c, slash, paper);
      break;
    case 5:
      shape(
        c,
        [point(-0.93, 0.14), point(0.62, -0.53), point(0.85, 0.23), point(-0.39, 0.81)],
        shadow,
        0.41,
      );
      shape(c, pts.slice(1, 6), shadow, 0.43 * ((o.bleed ?? 100) / 100), width * 0.25);
      break;
    case 6:
      shape(c, outline, nib, 0.97, clamp(width * 0.17, 0.32, 1.9) * nibScale(o));
      if (!packed)
        sweepMark(c, pts.slice(1, 6), Math.min(width * 0.28, 1.7) * nibScale(o), nib, 0.93, 6);
      break;
    case 7:
      lead(c, pts.slice(0, 7), '#282631', width * 0.27, 0.82, r);
      lead(c, pts.slice(5), bright, width * 0.19, 0.58, r);
      break;
    case 9: {
      const strength = amount(o);
      if (!strength) return;
      shape(
        c,
        outline,
        key,
        strength,
        clamp(width * (packed ? 0.21 : 0.33) * Math.sqrt(strength), 0.32, 4),
      );
      shape(c, slash, '#fff8be', strength * 0.91);
    }
  }
}
