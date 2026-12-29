import { stemStitch } from '../craft/stem-stitch.js';
import { level } from '../craft/paths.js';
import { TAU, mix, pi } from '../../core/math.js';

function paintLip({ O, col, accent, r, dark, light, rot, at, stroke, dab }) {
  const a = rot + pi;
  for (const s of [-1, 1]) {
    stroke(at(rot, 0.18), at(a + s * 1.25, 0.69), 0.267, -s * 0.17, mix(col, light, 0.29));
    stroke(O, at(a + s * 0.36, 0.93), 0.33, s * 0.11, col);
    for (let j = 0; j < 9; j++)
      dab(at(a + s * (0.13 + r() * 0.34), 0.37 + r() * 0.34), a, 0.023 + r() * 0.019, dark);
  }
  stroke(at(rot, 0.32), at(a, 0.59), 0.2, 0.012, accent);
  stroke(at(rot, 0.39), O, 0.13, 0, light);
}
function paintBeardEye({
  O,
  col,
  accent,
  count,
  type,
  r,
  dark,
  light,
  rot,
  shift,
  at,
  wobble,
  stroke,
  dab,
  mound,
}) {
  const eye = type === 'eye';
  for (let j = 0; j < count; j++) {
    const a = rot + (TAU * j) / count + wobble(0.16),
      end = eye ? 0.75 + wobble(0.31) : 0.93 + wobble(0.12);
    stroke(O, at(a, end), eye ? 0.136 : 0.235, 0.062, accent, eye ? 0.61 : 0.68);
    if (eye)
      for (let i = -2; i <= 2; i++)
        stroke(
          at(a, 0.11),
          at(a + i * 0.19, end * (0.45 + r() * 0.49)),
          0.024,
          0.036,
          accent,
          0.77,
        );
    for (let k = -1; k <= 1; k++)
      stroke(
        O,
        at(a + k * 0.16, end * (0.66 + r() * 0.26)),
        0.034,
        0.036,
        mix(accent, col, 0.18),
        0.87,
      );
    if (!eye)
      for (let k = 0; k < 35; k++) {
        const p = at(a + wobble(0.28), 0.17 + (0.68 * k) / 35);
        stroke(
          p,
          shift(p, a + wobble(1.5), 0.084 + r() * 0.09),
          0.034,
          0.018,
          mix(col, light, r() * 0.55),
        );
      }
  }
  mound(O, eye ? 0.31 : 0.19, col, 5, 0.15);
  dab(O, rot, 0.127, dark);
}
function paintTrumpet({
  c, o, R, draft,
  water,
  vector,
  mound,
  col,
  accent,
  count,
  r,
  dark,
  light,
  rot,
  shift,
  at,
  fill,
  stroke,
  filaments,
}) {
  const rim = (a) => 0.92 + 0.079 * Math.sin(9 * (a - rot)) + 0.049 * Math.sin(a * 5);
  const ring = (scale, offset) =>
    Array.from(
      {
        length: 136,
      },
      (_, j) => {
        const a = rot + (j * TAU) / 136;
        return shift(at(a, scale * rim(a)), rot, offset);
      },
    );
  const lip = ring(1, 0);
  fill(lip, light);
  fill(ring(0.94, 0), col);
  for (let j = 0; j < 36; j++) {
    const a = rot + (j * TAU) / 36;
    stroke(
      at(rot, 0.17),
      at(a, rim(a)),
      0.063,
      0.041,
      mix(j % 3 ? col : accent, light, r() * 0.57),
      0.83,
    );
  }
  if (water || vector) {
    for (let j = 0; j < 6; j++)
      fill(ring(0.72 - 0.064 * j, j * 0.027), mix(accent, dark, j * 0.11), 0.66);
  } else {
    mound(at(rot, 0.06), 0.68, accent, 9, 0.076, 0.34, rot);
    mound(at(rot, 0.14), 0.4, dark, 7, 0.047, 0.34, rot);
  }
  if (o.mode === 10) {
    const weight = Math.min(R*.075,8) * (.5+.5*level(o,'threadWidth'));
    stemStitch(c,o,lip,mix(col,dark,.3),weight,draft);
  }
  filaments(count, 0, 0.39, light, light, 0.085);
}
function paintSpiralCurls({
  O,
  col,
  accent,
  count,
  type,
  r,
  dark,
  light,
  rot,
  at,
  wobble,
  stroke,
  mound,
  o,
}) {
  const folded = type === 'spiral' || o.species === 1;
  const frilled = o.species === 21 || o.species === 17;
  mound(O, 0.57, mix(accent, col, 0.44), 7, 0.09, 0.26);
  // Overlap crescent-shaped folds from the outside toward the bud.
  // Overlap crescent-shaped folds from the outside toward the bud.
  const n = folded ? Math.min(count + 4, 17) : count;
  for (let j = n; j > 0; j--) {
    const d = (j / n) ** 0.81,
      a = rot + j * 2.39996 + wobble(0.24);
    const reach = 0.14 + 0.79 * d,
      arc = (folded ? 1.15 : 0.53) + wobble(0.19);
    const tint = mix(accent, col, 0.09 + 0.74 * d + wobble(0.22));
    const p = at(a - arc, 0.49 * reach),
      q = at(a + arc * 0.72, 0.73 * reach);
    const width = reach * (folded ? 0.264 : 0.193),
      bow = -reach * (folded ? 0.53 : 0.34);
    stroke(p, q, width, bow, mix(tint, dark, 0.43));
    stroke(p, q, width * 0.77, bow - 0.05 * reach, tint);
    stroke(p, q, width * 0.17, bow - width * 0.83, mix(tint, light, 0.65), 0.86);
    if (frilled)
      for (let i = -2; i <= 2; i++) {
        const angle = a + i * arc * 0.225,
          distance = reach * (0.94 + wobble(0.21));
        stroke(
          at(angle, reach * 0.62),
          at(angle + 0.09, distance),
          width * 0.28,
          0.022,
          mix(tint, light, 0.16 + r() * 0.36),
          0.75,
        );
      }
  }
}

export { paintBeardEye, paintLip, paintSpiralCurls, paintTrumpet };
