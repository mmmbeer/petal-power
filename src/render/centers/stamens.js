import { TAU, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';

function paintCenterThroat({
  O,
  col,
  accent,
  count,
  dark,
  light,
  vector,
  water,
  rot,
  at,
  wobble,
  fill,
  stroke,
  dab,
  mound,
}) {
  // The exposed petal folds dissolve into the surrounding washes.
  if (water)
    for (let i = 0; i < 9; i++) {
      const scale = 0.89 - i * 0.067;
      fill(
        Array.from(
          {
            length: 60,
          },
          (_, j) => {
            const a = (j * TAU) / 60;
            return at(
              a,
              scale * (0.89 + 0.067 * Math.sin(count * (a - rot)) + 0.036 * Math.cos(11 * a)),
            );
          },
        ),
        col,
        0.079 + 0.016 * i,
      );
    }
  for (let j = 0; j < count; j++) {
    const a = rot + (TAU * j) / count + wobble(0.11),
      d = 0.79 + wobble(0.27);
    const layers = water ? 6 : vector ? 2 : 1;
    for (let k = layers; k > 0; k--) {
      const w = k / layers;
      stroke(
        O,
        at(a + 0.16, d * (0.48 + 0.58 * w)),
        0.14 * w + 0.036,
        -0.12 * w,
        mix(accent, col, w),
        water ? 0.14 : vector ? 0.56 : 1,
      );
    }
    stroke(at(a, 0.05), at(a + 0.11, d * 0.61), 0.046, -0.067, accent, 0.55);
    stroke(at(a, 0.12), at(a - 0.09, d * 0.78), 0.029, -0.069, light, 0.72);
  }
  mound(O, 0.14, accent, count, 0.12);
  dab(O, rot, 0.079, dark);
}
function paintColumn({ O, col, accent, count, r, light, rot, shift, at, wobble, stroke, dab }) {
  const spine = (t) => shift(at(rot, t), rot + pi / 2, 0.089 * Math.sin(t * pi));
  stroke(O, spine(0.91), 0.098, 0.085, col, 1, true);
  stroke(O, spine(0.88), 0.024, 0.054, light, 0.9, true);
  for (let j = 0; j < count; j++) {
    const t = 0.36 + (0.39 * j) / count,
      side = j % 2 ? 1 : -1;
    const a = rot + side * (0.95 + wobble(0.9)),
      p = spine(t),
      q = shift(p, a, 0.07 + r() * 0.165);
    stroke(p, q, 0.016, side * 0.037, light, 0.95, true);
    dab(q, a + 1.2, 0.04 + r() * 0.023, accent);
  }
  for (let i = -2; i <= 2; i++) {
    const p = at(rot + i * 0.108, 0.99 - 0.026 * Math.abs(i) + wobble(0.05));
    stroke(spine(0.71), p, 0.035, -0.022 * i, col, 1, true);
    dab(p, rot + i * 0.29, 0.064, col, 0.84);
  }
}
function paintCup({
  col,
  accent,
  count,
  r,
  v,
  dark,
  rot,
  shift,
  at,
  wobble,
  stroke,
  dab,
  filaments,
  o,
}) {
  // Project staggered pairs along the cup axis. The side petals mask
  // the lower filaments, leaving the tips visible through the opening.
  const local = (u, v) => shift(at(rot, u), rot + pi / 2, v);
  const stalk = mix(accent, '#718129', 0.36);
  const foot = o.inset ? 0.51 : 0,
    stretch = 1 - foot;
  const pos = (u, v) => local(foot + stretch * u, v);
  for (let j = 0; j < count; j++) {
    const side = j % 2 ? 1 : -1,
      row = j >> 1;
    const spread = side * ([0.09, 0.154, 0.055][row] + wobble(0.022));
    const height = [0.89, 0.735, 0.79][row] + wobble(0.06);
    const tip = pos(height, spread),
      tilt = rot + side * (0.17 + 0.11 * row) + wobble(0.23);
    stroke(pos(0, spread * 0.06), tip, 0.011, -side * 0.016, mix(stalk, accent, r() * 0.72), 1, true);
    const half = 0.055 + wobble(0.012);
    for (const s of [-1, 1]) {
      const p = shift(tip, tilt + pi / 2, s * 0.009);
      stroke(
        shift(p, tilt, -half),
        shift(p, tilt, half),
        0.012,
        s * 0.005,
        s < 0 ? col : mix(col, dark, 0.34),
      );
    }
    dab(shift(tip, tilt, half * 0.68), tilt, 0.012, mix(col, '#ffc14b', 0.48));
  }
  const top = pos(0.92, 0);
  stroke(pos(0, 0), top, 0.034, 0, stalk, 1, true);
  stroke(pos(0.35, -0.005), top, 0.012, 0, accent, 0.8);
  for (const s of [-1, 1, 0]) {
    const a = rot + s * 0.98;
    dab(shift(top, a, 0.023), a, 0.031, mix(accent, '#ffe071', 0.33), 0.64);
  }
}
function paintAnthersFork({
  O,
  R,
  col,
  accent,
  count,
  type,
  r,
  grain,
  dark,
  light,
  vector,
  rot,
  shift,
  at,
  wobble,
  stroke,
  dab,
  mound,
  o,
  c,
  draft,
}) {
  const crocus = type === 'fork',
    azalea = o.species === 25;
  mound(O, 0.17, accent, 3, 0.19);
  for (let j = 0; j < count; j++) {
    const a =
      rot + (crocus ? (j - 1) * 0.49 : azalea ? (j - 3.5) * 0.344 : (j * TAU) / count) + wobble(0.31);
    const d = 0.73 + r() * 0.21,
      lean = wobble(0.34),
      end = at(a + lean, d);
    const stem = crocus ? col : mix(accent, dark, 0.13 + 0.24 * r());
    stroke(at(a, 0.023), end, 0.042, 0.08 + wobble(0.19), stem, 1, true);
    if (crocus) {
      for (let k = -1; k <= 1; k++)
        stroke(
          at(a + lean, 0.61),
          shift(end, a + pi / 2, k * 0.07),
          0.058,
          k * 0.01,
          mix(col, accent, r() * 0.48),
        );
    } else {
      const tilt = a + 0.71 + wobble(1.94),
        size = 0.11 + r() * 0.071;
      for (const side of [-1, 1]) {
        const p = shift(end, tilt + pi / 2, side * 0.03);
        stroke(shift(p, tilt, -size), shift(p, tilt, size), 0.043, side * 0.014, col);
      }
      if (!draft && !vector)
        for (let i = 0; i < 8; i++) {
          const p = shift(
            shift(end, tilt, (grain() - 0.5) * size * 1.8),
            tilt + pi / 2,
            (grain() - 0.5) * 0.16,
          );
          shape(c, [p, shift(p, tilt, 0.018)], light, 0.87, R * 0.016);
        }
    }
  }
  if (!crocus) {
    const a = rot + 0.46,
      p = at(a, azalea ? 0.93 : 0.42);
    stroke(O, p, 0.061, -0.041, accent, 1, true);
    for (let j = 0; j < 3; j++)
      dab(shift(p, (j * TAU) / 3, 0.039), (j * TAU) / 3, 0.056, mix(accent, light, 0.37));
  }
}

export { paintAnthersFork, paintCenterThroat, paintColumn, paintCup };
