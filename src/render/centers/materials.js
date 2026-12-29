import { printKey, printLine } from '../wood-key.js';
import { blockInks, unprinted as paper } from '../block-ink.js';
import { clamp, mix } from '../../core/math.js';
import { gradient, shape } from '../canvas.js';
import { lead, sweepMark } from '../marks.js';
import { pigments } from '../palette.js';
import { penRibbon } from '../ink-contour.js';
import { nibScale } from '../dry-media.js';
import { amount } from '../graffiti.js';

const nib = '#151621',
  key = '#160c2b';

// At pollen scale a whole petal's worth of detail closes the gaps between
// florets. Keep one cut or nib turn, adding interior work on wider folds.
export function centerFill(c, o, ink, a, b, width) {
  if (o.mode === 4) return blockInks(ink).body;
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
    band(0.13 + r() * 0.42, 1, 0.01, 0.97, blockInks(shade).body);
    const line = clamp(width * 0.29, 0.46, 9.4);
    if (width >= 5) printKey(c, o, rim, line, Math.floor(r() * 4294967296), alpha);
    else printLine(c, o, rim.concat([rim[0]]), line, alpha);
    if (width > 2)
      sweepMark(c, path(-0.44 - r() * 0.23, 0.72 + r() * 0.21, 0.14 + r() * 0.24, 0.1),
        Math.min(width * (0.09 + r() * 0.12), 3.3), paper, alpha, 4);
  } else if (o.mode === 6) {
    const weight = nibScale(o);
    const line = clamp(width * 0.125, 0.82, 2.1) * weight;
    shape(c, penRibbon(rim, line, o.variation ? o.seed : 632), nib, alpha);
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
      printLine(c, o, outline, clamp(width * 0.31, 0.52, 3.5));
      if (r() < (packed ? 0.34 : 0.68)) shape(c, slash, paper);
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
    case 6: {
      const line = clamp(width * 0.17, 0.32, 1.9) * nibScale(o);
      shape(c, penRibbon(pts, line, o.variation ? o.seed : 632, packed), nib, 0.97);
      if (!packed)
        sweepMark(c, pts.slice(3, 16), Math.min(width * 0.28, 1.7) * nibScale(o), nib, 0.93, 6);
      break;
    }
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
