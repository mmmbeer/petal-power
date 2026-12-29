import { washEdge } from './petal-detail.js';
import { smoothContour } from './ink-contour.js';
import { dryEdge, hatchSurface } from './dry-media.js';
import { technique, usesOwnFill } from './techniques.js';
import { TAU, clamp, interpolate, mix, pi, randomSource } from '../core/math.js';
import { gradient, shape } from './canvas.js';
import { contour, lead, linePoints, loadedBrush, sweepMark } from './marks.js';

function leafPaint(c, o, g, draft) {
  if (usesOwnFill(o.mode)) return technique(c,o,g,draft);
  if (o.mode === 6) g = { ...g, edge: smoothContour(g.edge) };
  const { pt, len: L, edge, left, right, w, color, origin, tip, spec } = g;
  const type = spec?.[5] || 'branch',
    radial = type === 'radial',
    fine = type === 'fine';
  const parallel = ['parallel', 'strap', 'stripe', 'sword'].includes(type);
  const water = o.mode === 0,
    pencil = o.mode === 1,
    vector = o.mode === 2,
    oil = o.mode === 3;
  const dark = mix(color, '#041d26', 0.72),
    lit = mix(color, '#edf68b', 0.53),
    pale = mix(lit, '#fffdf2', 0.64);
  const shine = type === 'gloss',
    ribbed = type === 'ribbed';
  const r = randomSource(g.detailSeed),
    grain = randomSource(g.detailSeed ^ 0x5e41);
  // Give each blade a stable twist even when the pen crosses a diagonal.
  const face = r() < 0.77 ? -1 : 1;
  const minor = draft || fine || L < 62;
  const fill = (pts, ink, alpha) => (vector ? contour(c, pts, ink, alpha) : shape(c, pts, ink, alpha));
  const tint = (a, b, stops) => gradient(c, a, b, stops);
  const base = vector
    ? color
    : tint(origin, tip, [
        [0, dark],
        [0.32, mix(color, dark, 0.2)],
        [0.7, mix(color, lit, 0.3)],
        [1, color],
      ]);
  fill(edge, base, water ? 0.64 : pencil ? 0.88 : 1);
  c.save();
  c.clip();
  // Shift the light across the blade as it rolls away from the midrib.
  for (const side of [-1, 1]) {
    const bright = side === face,
      ink = bright ? lit : dark;
    const half = linePoints(pt, 0, 1, 0, 0, 0, 44).concat((side < 0 ? left : right).slice().reverse());
    if (!radial) {
      fill(
        half,
        vector
          ? ink
          : tint(pt(0.5, 0), pt(0.5, side), [
              [0, ink],
              [0.55, bright ? lit : color],
              [1, dark],
            ]),
        bright ? 0.34 : water ? 0.37 : 0.49,
      );
      const strip = (a, b, u, bow, width, col, alpha) => {
        fill(
          linePoints(pt, a, b, side * u, 0, side * bow, 26).concat(
            linePoints(pt, b, a, side * u, 0, side * (bow + width), 26),
          ),
          col,
          alpha,
        );
      };
      if (!water) strip(0.035, 0.985, 0.18, 0.04, 0.57, bright ? lit : dark, vector ? 0.32 : 0.22);
      if (!water) strip(0.17, 0.92, 0.6, 0.15, 0.29, bright ? dark : lit, 0.27);
      if (shine && bright && !water) {
        strip(0.26, 0.86, 0.21, 0.07, 0.25, pale, 0.48);
        strip(0.49, 0.83, 0.24, 0.03, 0.08, '#fffefa', 0.56);
      }
    }
    if (!vector) {
      const rim = side < 0 ? left : right;
      for (let j = 0; j < 4; j++)
        shape(
          c,
          rim.concat(linePoints(pt, 1, 0, side * (0.76 + 0.07 * j), 0, 0.03, 45)),
          dark,
          water ? 0.052 * ((o.pooling ?? 100) / 100) : 0.045,
        );
    }
  }
  // Short marks track local growth. On a lotus the brush fans from the
  // petiole attachment. On strap leaves it travels the length of the blade.
  const hub = pt(0.47, 0);
  const radialPoint = (a, d) =>
    interpolate(hub, pt((1 + Math.cos(a)) * 0.5, Math.sin(a) > 0 ? 1 : -1), d);
  if (water || pencil || oil) {
    const budget = (minor ? 0.27 : 1) * (spec?.[6] ? 0.62 : 1) * clamp(0.6 + w * 2, 0.55, 1.35);
    const n = Math.ceil(budget * (water ? 25 : pencil ? clamp(L * w * 1.72, 27, 187) : 32));
    for (let i = 0; i < n; i++) {
      const s = grain() < 0.5 ? -1 : 1,
        ang = grain() * TAU,
        along = parallel || fine || grain() < 0.17;
      const u = grain() * (along ? 0.61 : 0.79),
        d = grain() * (along ? 0.91 : 0.46);
      const span = 0.41 + grain() * 0.51,
        bow = (grain() - 0.5) * 0.094;
      const flow = (t, offset = 0) => {
        const f = Math.sin(t * pi),
          a = u + t * span,
          b = d + t * span;
        if (radial) return radialPoint(ang + bow * f + offset * 5, b);
        if (along) return pt(a, s * (d + bow * f + offset * 4));
        if (type === 'fan') return pt(0.018 + u * t + 0.11 * t + offset, s * (b - 0.1 * f));
        return pt(u + (ribbed ? 0.1 : 0.21) * t * span + offset, s * (b + 0.085 * f));
      };
      const tone = grain() < (s === face ? 0.65 : 0.41) ? (grain() < 0.28 ? pale : lit) : dark;
      if (oil) {
        const width = .024 + .088 * grain();
        loadedBrush(
          c,
          (t, v) => flow(t, width * v),
          L * width,
          mix(color, tone, .66),
          mix(color,dark,.81),
          mix(color,lit,.87),
          grain,
          draft,
          0.96,
        );
      } else {
        const pts = Array.from(
          {
            length: 15,
          },
          (_, k) => flow(k / 14),
        );
        if (pencil) {
          const pressure = .17 + grain() * .28;
          lead(c, pts, tone, .68 + .73 * grain(), pressure, grain);
          if (!minor) {
            const gap = (.84+grain())/L;
            const lines = pts.map((_,k) => flow(k/14,gap*(1+.31*Math.sin(k*.42))));
            lead(c, lines.slice(1,13), tone, .41+.37*grain(), pressure+.13, grain);
          }
        } else sweepMark(c, pts, L * (0.018 + 0.079 * grain()), tone, 0.07 + grain() * 0.16, o.mode);
      }
    }
  }
  if (pencil) hatchSurface(c, g, g.detailSeed, o.mode, draft);
  function vein(pts, width, strength, main = false) {
    if (water && !main) {
      if (pts.length>4 && grain()<.51)
        sweepMark(c,pts,L*width*1.53,dark,strength*.58,0);
      return;
    }
    if (oil && !main) {
      if (pts.length > 4) sweepMark(c, pts.slice(0,Math.ceil(pts.length*.78)),
        L*width*2.4,lit,strength*.41,3);
      return;
    }
    const size = L * width * (pencil ? 0.83 : water ? 0.89 : 1);
    // Pigment gathers below the ridge. Preserve a fine paper-colored crest.
    if (!minor || main) {
      const shadow = pts.map(([x, y]) => [x + size * 0.53, y + size * 0.84]);
      sweepMark(
        c,
        shadow,
        size * (water ? 2.65 : 1.45),
        dark,
        strength * (water ? 0.36 : pencil ? 0.53 : 0.74),
        o.mode,
      );
    }
    sweepMark(
      c,
      pts,
      size,
      main ? pale : lit,
      strength * (water ? 0.79 : pencil ? 0.72 : oil ? 0.68 : 1),
      o.mode,
    );
    if (!vector && !minor) {
      if (pencil) lead(c, pts, pale, size * 0.45, 0.69, grain);
      else if (oil) {
        const ridge = pts.map(([x, y], j) => {
          const offset = size * 0.26 * Math.sin(j * 0.38);
          return [x - offset, y + offset];
        });
        sweepMark(c, ridge, size * 0.38, pale, 0.62, o.mode);
      } else if (main) shape(c, pts.slice(1, Math.ceil(pts.length * 0.72)), pale, 0.65, size * 0.49);
    }
  }
  if (radial) {
    for (let j = 0; j < 19; j++) {
      const a = (TAU * (j + r() * 0.44)) / 19,
        end = 0.89 + 0.12 * r(),
        bow = (r() - 0.5) * 0.18;
      const points = Array.from(
        {
          length: 17,
        },
        (_, i) => radialPoint(a + bow * Math.sin((pi * i) / 16), (end * i) / 16),
      );
      fill(points.concat([radialPoint(a + 0.16, 0.82), hub]), j % 3 ? dark : lit, 0.17 + r() * 0.2);
      vein(points, 0.005, 0.8);
      if (!minor)
        for (let k = 0; k < 2; k++)
          vein(
            [
              points[7 + k * 4],
              radialPoint(a + 0.1, 0.65 + 0.17 * k),
              radialPoint(a + 0.14, 0.84 + 0.14 * k),
            ],
            0.0028,
            0.59,
          );
    }
    for (let i = 0; i < 8; i++) vein([hub, radialPoint((i * pi) / 4, 0.09)], 0.009, 0.83);
  } else {
    if (!fine)
      for (const s of [-1, 1]) {
        if (parallel) {
          for (let j = 1; j <= 3; j++)
            vein(
              linePoints(pt, 0.01 + r() * 0.07, 0.84 + r() * 0.16, s * j * 0.24, 0, s * 0.04),
              0.0023,
              0.48,
            );
          continue;
        }
        const fan = type === 'fan',
          n = fan ? 4 : ribbed ? 16 : 7;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.26 + r() * 0.43) / n;
          const a = fan ? 0.013 + 0.15 * u ** 3 : 0.018 + 0.81 * u;
          const b = fan ? 0.08 + 0.92 * u : Math.min(0.992, a + (ribbed ? 0.081 : 0.16) + r() * 0.065);
          const run = 0.79 + r() * 0.2,
            bow = (fan ? -0.12 : 0.097) + 0.085 * (r() - 0.5);
          const branch = (t, lift = 0) =>
            pt(a + (b - a) * t + lift, s * (run * t + bow * Math.sin(t * pi)));
          const pts = Array.from(
            {
              length: 17,
            },
            (_, k) => branch(k / 16),
          );
          // Light and shadow wedges follow the smaller folds between veins.
          const fold = (fan ? 0.052 : ribbed ? 0.022 : 0.046) * (0.68 + r() * 0.49);
          const band = (sign) =>
            Array.from(
              {
                length: 15,
              },
              (_, k) => branch(1 - k / 14, sign * fold * Math.sin((k * pi) / 14)),
            );
          if (!water) fill(pts.concat(band(1)), dark, 0.14 + r() * 0.23);
          if (!water) fill(pts.concat(band(-1)), lit, 0.11 + r() * 0.23);
          vein(pts, fan ? 0.007 : ribbed ? 0.0036 : 0.0049, 0.61 + r() * 0.25);
          if (!minor && !ribbed)
            for (let k = 0; k < (fan ? 4 : 2); k++) {
              const pos = 0.28 + k * 0.13 + 0.08 * r(),
                dir = k % 2 ? -1 : 1,
                reach = fan ? 0.109 : 0.07;
              if (!vector)
                vein(
                  [
                    branch(pos),
                    branch(pos + 0.12, dir * reach * 0.46),
                    branch(pos + 0.26, dir * reach * 0.71),
                    branch(pos + 0.32, dir * reach),
                  ],
                  0.0026,
                  0.48,
                );
            }
        }
      }
    vein(
      linePoints(pt, 0, 0.994, 0, 0, 0, 40),
      type === 'stripe' ? 0.012 : fine ? 0.003 : parallel ? 0.0048 : ribbed ? 0.009 : 0.008,
      type === 'stripe' ? 1 : 0.86,
      true,
    );
  }
  c.restore();
  if (o.mode >= 4) technique(c, o, g, draft);
  if (!vector) {
    for (const margin of [left, right]) {
      if (pencil) dryEdge(c, margin, dark, L, grain);
      else if (water) washEdge(c, o, margin, dark, L, grain);
    }
  }
}

export { leafPaint };
