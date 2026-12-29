import { craftDab, craftFold } from '../craft/centers.js';
import { smoothContour } from '../ink-contour.js';
import { markerFill } from '../marker.js';
import { centerFill, finishDab, finishFold } from './materials.js';
import { centerSpec } from '../../catalog/species.js';
import { TAU, clamp, dist, interpolate, mix, pi, randomSource } from '../../core/math.js';
import { shape } from '../canvas.js';
import { contour, lead, loadedBrush } from '../marks.js';

function centerBrushes(c, o, draft = false) {
  // Pre-species saves used a general disk and a ring of stamens.
  const O = o.points[0],
    R = o.radius,
    col = o.color;
  const [form, , accent, count] = Number.isInteger(o.species)
    ? centerSpec(o.species)
    : ['halo', col, mix(col, '#fff0a0', 0.52), 48];
  // Preserve radial centers in drawings saved before the side-view brush.
  const type = form === 'cup' && !o.cupCenter ? 'anthers' : form;
  const seed = o.variation ? o.seed : 632,
    r = randomSource(seed),
    grain = randomSource(seed ^ 0x8161);
  const brushSeeds = randomSource(seed ^ 0xa314);
  const v = (o.variation ?? 35) * 0.01,
    variation = 0.56 + v * 0.65;
  const dark = mix(col, '#240d28', 0.69),
    light = mix(col, '#fff7ba', 0.63);
  const pen = o.mode === 6,
    water = o.mode === 0,
    pencil = o.mode === 1 || o.mode === 7,
    oil = o.mode === 3,
    vector = o.mode === 2;
  const rot = (o.angle ?? -pi * 0.5) + (r() - 0.5) * v * (type === 'cup' ? 0 : 0.42);
  const shift = (p, a, d) => [p[0] + R * d * Math.cos(a), p[1] + R * d * Math.sin(a)];
  const at = (a, d) => shift(O, a, d);
  const wobble = (amount) => (r() - 0.5) * amount * variation;
  const fill = (pts, ink, alpha = 1) =>
    vector ? contour(c, pts, ink, alpha) : shape(c, pts, ink, alpha);
  // A swept brush with a bowed spine and independently loaded edges.
  // Keep pigment randomness independent of structure across style changes.
  function stroke(p, q, width, bend, ink, alpha = 1, thread = false) {
    const length = dist(p, q) || 0.01,
      dx = (p[0] - q[0]) / length,
      dy = (p[1] - q[1]) / length;
    // Each mark gets its own stream. Extra bristles in the final pass
    // must never move the perimeter of a later mark.
    const grain = randomSource(Math.floor(brushSeeds() * 4294967296));
    const small = width * R < 7,
      n = (pen || o.mode === 5) && !small ? 32 : small ? 7 : 16,
      phase = grain() * TAU;
    const shade = mix(ink, '#260e29', 0.52),
      glint = mix(ink, '#fffdee', 0.65);
    function path(side, start = 0, end = 1, rough = 0) {
      const list = [];
      for (let i = 0; i <= (start === end ? 0 : n); i++) {
        const t = start + ((end - start) * i) / n,
          k = Math.sin(pi * t);
        const w = thread ? 0.88 - 0.53 * t : k ** 0.62 * (0.76 + 0.46 * t);
        const jitter = rough * (grain() - 0.5);
        const offset =
          R *
          (bend * k + width * w * (side * (1 + 0.075 * Math.sin(10 * t + phase + side)) + jitter));
        list.push([p[0] + (q[0] - p[0]) * t + dy * offset, p[1] + (q[1] - p[1]) * t - dx * offset]);
      }
      return list;
    }
    const area = (a, b, rough = 0) => path(a, 0, 1, rough).concat(path(b, 1, 0, rough));
    const raw = area(-1, 1, vector || pen || o.mode === 5 ? 0 : pencil ? 0.065 : 0.11);
    const rim = pen ? smoothContour(raw, thread || small) : raw;
    if (o.mode >= 10) return craftFold(c,o,rim,path,width*R,ink,alpha,grain);
    if (o.mode === 5 && width * R >= 4)
      return markerFill(c, o, rim, ink, Math.atan2(-dy, -dx), grain, alpha);
    fill(rim, centerFill(c, o, ink, p, q, width * R), alpha * (water ? 0.61 : pencil ? 0.79 : 1));
    if (o.mode === 5) {
      shape(c, path(0.7), shade, alpha * (.22 + .0015 * (o.bleed ?? 100)), width * R * .47);
      return;
    }
    if (draft) return;
    if (vector) {
      if (!small) fill(area(0.39, 1), shade, alpha * 0.52);
      if (!thread) fill(area(-0.87, -0.36), glint, alpha * 0.57);
    } else if (water) {
      fill(area(-0.67, 0.91, 0.32), ink, 0.51 * alpha);
      shape(
        c,
        path(0.85, 0.02, 0.89, 0.21),
        shade,
        alpha * 0.43 * ((o.pooling ?? 100) / 100),
        R * width * 0.25,
      );
      if (!small) fill(area(-0.8, -0.27, 0.24), glint, 0.36 * alpha);
    } else if (!pencil && !oil) {
      finishFold(c, o, rim, path, width * R, shade, glint, alpha, grain);
    } else if (pencil) {
      const graphite = o.mode === 7;
      lead(c, path(0.94), graphite ? '#282631' : shade, width * R * 0.16, 0.68 * alpha, grain);
      for (let i = 0; i < (small ? 2 : graphite ? 17 : 10); i++) {
        const u = grain() * 1.86 - 0.93;
        lead(
          c,
          path(u, grain() * 0.16, 0.84 + grain() * 0.16, 0.044),
          u < -0.48 ? glint : graphite ? '#3e3a3a' : u > 0.36 ? shade : ink,
          graphite ? 0.54 + grain() * 0.78 : width * R * 0.27,
          alpha * (graphite ? 0.34 : 0.64),
          grain,
        );
      }
    } else if (oil) {
      if (!small) {
        const track = (t, u) => {
          const k = Math.sin(pi * t),
            w = thread ? 0.88 - 0.53 * t : k ** 0.62 * (0.76 + 0.46 * t);
          const offset = R * (bend * k + width * w * u * 0.89);
          return [p[0] + (q[0] - p[0]) * t + dy * offset, p[1] + (q[1] - p[1]) * t - dx * offset];
        };
        loadedBrush(c, track, width * R, ink, shade, glint, grain, false, alpha);
      }
      fill(area(0.24, 1, 0.1), shade, alpha * 0.41);
      fill(area(-0.86, -0.27, 0.14), glint, alpha * 0.41);
    }
  }
  // A pollen grain or floret is a small directional dab with a torn lip.
  function dab(p, a, size, ink, aspect = 0.69, packed = false) {
    const b = r() * TAU,
      q = shift(p, a + pi * 0.5, size * aspect);
    const point = (u, v) => [
      p[0] + size * R * u * Math.cos(a) + v * (q[0] - p[0]),
      p[1] + size * R * u * Math.sin(a) + v * (q[1] - p[1]),
    ];
    const pts = [];
    const steps = pen ? (packed ? 16 : 32) : 11;
    for (let j = 0; j < steps; j++) {
      const t = (TAU * j) / steps,
        d = 1 + 0.16 * Math.sin(3 * t + b) + 0.07 * Math.cos(5 * t - b);
      pts.push(point(d * Math.cos(t), d * Math.sin(t)));
    }
    if (o.mode >= 10) return craftDab(c,o,pts,point,size*R,ink,grain);
    if (o.mode === 5 && size * R >= 8 && !packed)
      return markerFill(c, o, pts, ink, a, grain);
    fill(pts, centerFill(c, o, ink, pts[7], pts[2], size * R), water ? 0.72 : pencil ? 0.84 : 1);
    if (draft) return;
    const bright = mix(ink, '#fffbd6', vector ? 0.46 : 0.61),
      shadow = mix(ink, '#210f25', 0.63);
    if (o.mode >= 4) return finishDab(c, o, pts, point, size * R, shadow, bright, grain, packed);
    if (pencil) {
      lead(c, pts.slice(0, 6), shadow, R * size * 0.18, 0.69, grain);
      lead(c, pts.slice(5), bright, R * size * 0.27, 0.78, grain);
    } else {
      if (!vector)
        shape(
          c,
          pts.slice(1, 6),
          shadow,
          oil ? 0.56 : 0.31 * ((o.pooling ?? 100) / 100),
          R * size * (oil ? 0.38 : 0.24),
        );
      if (oil)
        shape(
          c,
          [point(-0.65, 0.11), point(-0.17, -0.29), point(0.57, -0.13)],
          bright,
          0.55,
          R * size * 0.21,
        );
      fill(
        [
          point(-0.76, 0.04),
          point(-0.25, -0.66),
          point(0.44, -0.65),
          point(0.91, -0.04),
          point(0.16, -0.24),
        ],
        bright,
        oil ? 0.55 : water ? 0.45 : 0.64,
      );
    }
  }
  // A lobed disk with a raised, off-center crown.
  function mound(center, radius, ink, lobes = 7, ripple = 0.06, depth = 0.34, b = r() * TAU) {
    const steps = water ? 8 : 3;
    const outline = (scale, offset) =>
      Array.from(
        {
          length: 80,
        },
        (_, i) => {
          const a = (i * pi) / 40;
          const d =
            1 +
            ripple * (Math.sin(lobes * a + b) + 0.41 * Math.cos((lobes + 4) * a - b)) +
            0.03 * Math.cos(3 * a - b);
          return shift(shift(center, -2.19, offset * radius), a, d * radius * scale);
        },
      );
    const low = mix(ink, '#240d2d', depth),
      high = mix(ink, '#fff0a2', depth * 0.84);
    if (!water && !vector) {
      const ring = pen ? smoothContour(outline(1, 0)) : outline(1, 0),
        width = radius * R;
      if (o.mode === 5) return markerFill(c, o, ring, ink, rot, grain);

      // Work across the curved face in parallel arcs that stop inside the rim.
      const path = (side, start = 0, end = 1) =>
        Array.from({ length: start === end ? 1 : 25 }, (_, i) => {
          const u = 2 * (start + ((end - start) * i) / 24) - 1;
          const v = side * Math.sqrt(Math.max(0, 1 - u * u));
          return shift(shift(center, -0.64, u * radius * 0.83), 0.93, v * radius * 0.83);
        });
      if (o.mode >= 10) return craftFold(c,o,ring,path,width,ink,1,grain,center);
      fill(ring, centerFill(c, o, ink, ring[51], ring[11], width));
      if (!pencil && !oil) {
        finishFold(c, o, ring, path, width, low, high, 1, grain);
        return;
      }
      fill(outline(0.72, 0.13), ink, 0.74);
      fill(outline(0.48, 0.26), high, 0.52);
      if (pencil) lead(c, ring, low, 1.1, 0.86, grain);
    } else {
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        fill(
          outline(1 - 0.71 * t, 0.42 * t),
          t < 0.5 ? mix(low, ink, t * 2) : mix(ink, high, t * 2 - 1),
          !i ? (water ? 0.73 : 1) : vector ? 0.77 : water ? 0.34 : 0.57,
        );
      }
    }
    if (!vector && !draft) {
      for (let j = 0; j < (pencil ? 57 : oil ? 26 : 10); j++) {
        const a = grain() * TAU,
          d = grain() * 0.72;
        const p = shift(center, a, radius * d),
          q = shift(center, a + 0.27, radius * (d + 0.25));
        if (pencil) {
          lead(
            c,
            [p, interpolate(p, q, 0.5), q],
            grain() < 0.5 ? high : low,
            0.69 + grain() * 0.64,
            0.56,
            grain,
          );
          continue;
        }
        if (oil) {
          loadedBrush(
            c,
            (t, u) => shift(interpolate(p, q, t), a + pi / 2, radius * u * 0.074),
            radius * R * 0.074,
            grain() < 0.5 ? high : ink,
            low,
            high,
            grain,
            false,
            0.71,
          );
          continue;
        }
        shape(
          c,
          [p, interpolate(p, q, 0.5), q],
          grain() < 0.5 ? high : low,
          0.4,
          radius * R * 0.125,
        );
      }
    }
  }
  function filaments(n, from, to, stem, tip, size, spread = TAU) {
    const tips = [];
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n,
        a = rot + spread * (u - 0.5) + wobble((spread / n) * 0.88);
      const packed = type === 'seeds' || type === 'disk' || type === 'ring';
      const end = to * (packed ? 0.876 + r() * 0.124 : 0.78 + r() * 0.24);
      const lean = packed
        ? 0.038 * Math.sin(a * 5) + wobble(0.091)
        : 0.092 * Math.sin(a * 4) + wobble(0.22);
      const p = at(a, from * (1 + wobble(0.23))),
        q = at(a + lean, end);
      const ink = mix(stem, dark, 0.08 + r() * 0.45);
      stroke(p, q, size * (0.19 + 0.16 * r()), wobble(0.16), ink, 0.97, true);
      tips.push([
        q,
        a + lean + wobble(1.4),
        size * (0.69 + r() * 0.56),
        mix(tip, light, 0.05 + r() * 0.43),
      ]);
    }
    for (const args of tips) dab(...args);
  }
  function disk(n, radius, ink, edge, seedHead = false) {
    mound(O, radius * 0.942, ink, 13, 0.019, 0.52);
    // Pack florets on opposing spirals. Open the outer florets first.
    const size = radius / Math.sqrt(n);
    for (let j = 0; j < n; j++) {
      const d = Math.sqrt((j + 0.5) / n),
        a = rot + j * 2.399963;
      const p = at(a + wobble(0.27 * size), d * radius * 0.976 + wobble(size * 0.34));
      const tone = mix(ink, edge, clamp(0.03 + d ** 3 * (seedHead ? 0.58 : 0.92) + wobble(0.38)));
      const sun = clamp(0.69 * Math.sqrt(1 - d * d) + 0.64 * Math.cos(a + 2.19) * d);
      const pigment = mix(mix(tone, dark, 0.53 * (1 - sun)), light, sun * (0.09 + 0.32 * r()));
      const w = size * (0.87 + 0.38 * r());
      dab(p, a + 0.46 + wobble(1.19), w, pigment, 0.82, true);
      if (d > 0.76) {
        const opening = shift(p, a, w * 0.46);
        dab(opening, a + 1.45, w * 0.51, mix(edge, light, 0.2 + r() * 0.42), 0.53, true);
      }
    }
  }
  return {
    type,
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
    r,
    shift,
    filaments,
    disk,
    v,
    o,
    R,
    grain,
    c,
    draft,
  };
}

export { centerBrushes };
