import { TAU, mix, pi } from '../../core/math.js';

function paintSeedsDiskRing({
  col,
  accent,
  count,
  type,
  r,
  dark,
  rot,
  at,
  wobble,
  dab,
  filaments,
  disk,
}) {
  const seedHead = type === 'seeds';
  filaments(seedHead ? 97 : count, 0.72, 1, accent, seedHead ? accent : col, seedHead ? 0.052 : 0.074);
  disk(
    type === 'ring' ? 47 : count,
    seedHead ? 0.816 : 0.855,
    seedHead ? mix(col, dark, 0.61) : accent,
    seedHead ? accent : col,
    seedHead,
  );
  if (seedHead)
    for (let j = 0; j < 109; j++) {
      const a = rot + (TAU * (j + wobble(0.8))) / 109;
      const p = at(a, 0.842 + wobble(0.074));
      dab(p, a + wobble(1.8), 0.033 + r() * 0.026, mix(accent, col, 0.06 + r() * 0.53), 0.82);
    }
}
function paintPodHaloCrown({
  O,
  col,
  accent,
  count,
  type,
  dark,
  light,
  rot,
  shift,
  at,
  wobble,
  stroke,
  dab,
  mound,
  filaments,
  disk,
}) {
  const pod = type === 'pod',
    halo = type === 'halo';
  filaments(pod ? 72 : count, 0.33, 1, pod ? light : col, pod ? accent : mix(col, accent, 0.39), 0.062);
  if (halo) disk(94, 0.54, dark, col);
  else if (pod) {
    mound(O, 0.575, col, 8, 0.047, 0.48);
    for (let j = 0; j < count; j++) {
      const a = rot + j * 2.4,
        p = at(a, Math.sqrt(j / count) * 0.474);
      dab(p, a, 0.106, mix(col, dark, 0.74), 0.91);
      dab(shift(p, -2, 0.025), a, 0.065, mix(col, light, 0.26), 0.8);
    }
  } else {
    mound(O, 0.51, accent, 11, 0.11, 0.62);
    for (let j = 0; j < 11; j++) {
      const a = rot + (j * TAU) / 11;
      stroke(O, at(a, 0.48 + wobble(0.05)), 0.071, 0.047, mix(accent, dark, 0.47));
      stroke(O, at(a + 0.08, 0.43), 0.023, 0.046, mix(accent, light, 0.41));
    }
    dab(O, rot, 0.11, dark);
  }
}
function paintTuftCone({
  O,
  col,
  accent,
  count,
  type,
  r,
  rot,
  shift,
  at,
  stroke,
  mound,
  filaments,
  disk,
  o,
}) {
  const cone = type === 'cone';
  filaments(count, 0.09, cone ? 0.66 : 0.96, accent, cone ? accent : col, 0.077);
  if (cone) {
    stroke(at(rot, -0.28), at(rot, 0.98), 0.38, 0.019, col);
    for (let j = 0; j < 37; j++) {
      const t = j / 37,
        a = j * 2.4;
      const p = shift(at(rot, 0.91 - t), rot + pi / 2, 0.31 * Math.sin(a) * Math.sin(t * pi) ** 0.62);
      stroke(p, shift(p, rot + 0.49 * Math.sin(a), 0.152), 0.073, 0.015, mix(col, accent, r() * 0.68));
    }
  } else if (o.species !== 16) {
    filaments(Math.ceil(count * 0.57), 0.06, 0.63, accent, col, 0.079);
    disk(23, 0.32, accent, col);
  } else mound(O, 0.135, accent, 5, 0.19);
}
function paintStars({ col, accent, count, dark, rot, shift, at, wobble, stroke, dab, disk }) {
  disk(78, 0.76, accent, dark);
  for (let j = 0; j < count; j++) {
    const a = rot + (j * TAU) / count,
      p = at(a, 0.82 + wobble(0.093));
    for (let i = 0; i < 5; i++)
      stroke(p, shift(p, a + (i * TAU) / 5, 0.138 + wobble(0.057)), 0.046, 0.018, col);
    dab(p, a, 0.051, accent);
  }
}

export { paintPodHaloCrown, paintSeedsDiskRing, paintStars, paintTuftCone };
