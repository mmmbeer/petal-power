import { throats } from '../catalog/species.js';
import { TAU, clamp, mix, pi, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { contour, lead, linePoints } from './marks.js';
import { petalPigment } from './pigment.js';

function paintSurface(c, o, g, dark, white, draft) {
  const {
    len: L,
    pt,
    form: { pattern, pleats, phase, rows, twist, opening },
    mark,
    color,
  } = g;
  const vector = o.mode === 2,
    pencil = o.mode === 1,
    oil = o.mode === 3;
  const { veins, spots } = petalPigment(o, g);
  const detail = randomSource((o.variation ? o.seed : 632) ^ 0x91ae);
  // Turn the varying section slope into narrow shadow and highlight planes.
  // Each longitudinal strip samples the same curved surface as the silhouette.
  if (vector) for (const sign of [-1, 1]) {
    const inner = [],
      outer = [],
      rim = [];
    for (let j = 0; j <= 32; j++) {
      const t = 0.04 + (0.956 * j) / 32,
        row = rows[Math.round(t * (rows.length - 1))];
      const tilt = row[6] + sign * row[7];
      const lip =
        clamp(0.075 + 0.23 * tilt + 0.036 * Math.cos(t * 7 + phase), 0.026, 0.34) *
        Math.sin(t * pi) ** 0.54;
      inner.push(pt(t, sign * (1 - lip * 1.4)));
      outer.push(pt(t, sign * (1 - lip)));
      rim.push(pt(t, sign));
    }
    shape(c, inner.concat(outer.slice().reverse()), dark, 0.38);
    shape(c, outer.concat(rim.reverse()), white, sign * twist > 0 ? 0.42 : 0.25);
  }
  if (o.bloom?.form === 'roll') {
    // A folded lip across the outer edge of each whorl.
    const edge = [],
      fold = [],
      light = [];
    for (let i = 0; i <= 44; i++) {
      const s = i / 22 - 1,
        t = 0.69 + 0.22 * Math.sin((i * pi) / 44) - 0.075 * s;
      edge.push(pt(t, s));
      fold.push(pt(t - 0.115 * (1 - s * s), s));
      light.push(pt(t + 0.07 * (1 - s * s), s));
    }
    shape(c, edge.concat(fold.reverse()), mix(color, '#5f1636', 0.65), vector ? 0.48 : 0.34);
    shape(c, edge.concat(light.reverse()), white, vector ? 0.62 : 0.42);
  }
  // Paired strokes model valleys in crimped petals. Keep a soft falloff
  // towards the base and put the crests at the open end.
  for (let j = 0; vector && j < pleats; j++) {
    const s = ((j + 0.5) / pleats - 0.5) * 1.8,
      offset = 0.11 * Math.sin(phase + j * 2.4);
    const begin = 0.19 + 0.19 * (1 + Math.sin(phase + 2 * j));
    const width = Math.min(0.21, 0.59 / pleats);
    const line = (f) => linePoints(pt, begin, 0.992, s * 0.63, s * 0.37, offset + f * width, 20);
    const middle = line(0);
    shape(c, line(-1).concat(middle.slice().reverse()), dark, 0.14 + opening * 0.24);
    shape(c, line(1).concat(middle.slice().reverse()), white, 0.13 + opening * 0.33);
  }
  const strong = pattern === 'guides',
    rib = pattern === 'rib';
  const pigment = strong
    ? '#411b52'
    : pattern === 'fan'
      ? mix(dark, throats[mark], 0.58)
      : mix(color, dark, 0.84);
  for (const { points, major } of veins) {
    if (!major && (draft || (vector && !strong))) continue;
    const path = points.map(([t, s]) => pt(t, s));
    const alpha = strong
      ? 0.81
      : pattern === 'fan'
        ? 0.49
        : rib
          ? 0.36
          : pattern === 'wash'
            ? 0.068
            : 0.24;
    const width = L * (strong ? 0.008 : rib ? 0.004 : 0.003) * (major ? 1 : 0.56);
    if (o.mode === 0) {
      // The last wisps of pigment are strongest at the throat. Leave
      // some passages of damp color untouched between these accents.
      if (strong || (major && detail()<.54)) {
        const pull=path.slice(0,strong ? path.length : 7+Math.floor(detail()*9));
        lead(c,pull,pigment,width*(1.3+detail()),alpha*(strong ? .86 : .51),detail);
      }
      continue;
    }
    if (oil) {
      if (major && (strong || rib || pattern === 'fan'))
        lead(c, path, pigment, width * 2.3, alpha * .62, detail);
      continue;
    }
    if (major && !pencil) {
      const tip = points.map(([t, s], i) =>
        pt(t, s + (1 - i / (points.length - 1)) * (strong ? 0.046 : 0.019)),
      );
      shape(c, path.concat(tip.reverse()), pigment, alpha);
    }
    if (pencil) lead(c, path, pigment, width * 0.84, alpha, detail);
    else shape(c, path, pigment, alpha * (major ? 0.71 : 0.63), width);
    if (major && rib && !pencil)
      shape(
        c,
        points.map(([t, s]) => pt(t, s - 0.036)),
        white,
        0.55,
        width * 1.35,
      );
  }
  const spotInk = mix(color, '#55102c', 0.77);
  for (const [t, s, size] of spots) {
    if (o.bloom && pattern === 'spray' && o.bloom.form !== 'speckled') continue;
    // Small ellipses live in surface space, compressing with the petal.
    const a = 0.014 * size,
      b = (pattern === 'freckles' ? 0.039 : 0.032) * size;
    const oval = [];
    for (let i = 0; i < 12; i++) {
      const u = (i * TAU) / 12;
      oval.push(pt(t + a * Math.cos(u), s + b * Math.sin(u) + 0.012 * Math.cos(u)));
    }
    if (vector) contour(c, oval, spotInk, 0.82);
    else if (pencil) {
      shape(c, oval, spotInk, 0.61);
      lead(c, [pt(t - a, s), pt(t, s - 0.004), pt(t + a, s)], spotInk, b * L * g.w, 0.84, detail);
    } else if (oil) {
      shape(c, oval, spotInk, 0.82);
      shape(c, oval.slice(5, 10), mix(spotInk, color, 0.5), 0.76, a * L * 0.35);
    } else {
      shape(c, oval, spotInk, 0.59);
      shape(c, oval.slice(1, 8), spotInk, 0.48, a * L * 0.35);
    }
  }
}

export { paintSurface };
