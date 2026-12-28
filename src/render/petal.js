import { dryEdge, hatchSurface } from './dry-media.js';
import { paintRose } from './rose.js';
import { technique, usesOwnFill } from './techniques.js';
import { throats } from '../catalog/species.js';
import { dist, mix } from '../core/math.js';
import { gradient, shape } from './canvas.js';
import { leafPaint } from './leaf.js';
import { contour, linePoints, sweepMark } from './marks.js';
import { petalMarks, pullWash } from './petal-detail.js';
import { paintThroat } from './pigment.js';
import { paintStem } from './stem.js';
import { paintSurface } from './surface.js';
import { Watercolor } from '../wash/dry.js';

function renderPetal(c, o, g, draft = false) {
  if (g.stem) return paintStem(c, o, g, draft);
  if (g.parts) {
    shape(c, g.stalk, mix(o.color, '#163f25', 0.48));
    sweepMark(
      c,
      g.stalk.slice(0, 33),
      dist(o.points[0], o.points.at(-1)) * 0.005,
      mix(o.color, '#ecf995', 0.7),
      0.79,
      o.mode,
    );
    for (const blade of g.parts) renderPetal(c, o, blade, draft);
    return;
  }
  if (g.mark === 'leaf') return leafPaint(c, o, g, draft);
  if (usesOwnFill(o.mode)) return technique(c,o,g,draft);
  if (g.rose) {
    paintRose(c, o, g, draft);
    if (o.mode >= 4) technique(c, o, g, draft);
    return;
  }
  const { pt, len: L, edge, left, right, w, color, mark, origin, tip, r } = g;
  const water = o.mode === 0,
    pencil = o.mode === 1,
    vector = o.mode === 2,
    oil = o.mode === 3;
  let white = '#fffdf4',
    dark = mix(color, '#721b51', 0.39),
    shade = mix(color, dark, 0.68),
    light = mix(color, white, 0.7);
  let base = o.tulip ? mix(color, '#811038', 0.56) : throats[mark] || shade;
  if (vector) {
    contour(c, edge, color);
    c.save();
    c.clip();
    // Deliberate flat planes follow each blade's spine and folded edges.
    const plane = (start, end, s, a, b, fill) =>
      contour(
        c,
        linePoints(pt, start, end, s, 0, a, 36).concat(linePoints(pt, end, start, s, 0, b, 36)),
        fill,
      );
    contour(
      c,
      linePoints(pt, 0, 1, 0.22, -0.25, -0.23, 42).concat(right.slice().reverse()),
      mix(color, dark, 0.49),
    );
    plane(0.035, 0.996, -0.42, -0.42, 0.33, mix(color, white, 0.28));
    plane(0.3, 0.975, -0.65, -0.12, 0.06, mix(color, white, 0.51));
    plane(0.065, 0.92, 0.56, 0.33, -0.11, mix(color, dark, 0.76));
  } else {
    let wash = gradient(c, origin, tip, [
      [0, base],
      [0.2, mix(base, light, 0.5)],
      [0.5, mix(light, color, 0.25)],
      [0.86, mix(color, white, 0.18)],
      [1, color],
    ]);
    shape(
      c,
      edge,
      pencil
        ? gradient(c, origin, tip, [
            [0, mix(base, shade, 0.41)],
            [0.38, mix(color, white, 0.24)],
            [0.71, mix(color, white, 0.33)],
            [1, mix(color, shade, 0.46)],
          ])
        : oil
          ? gradient(c, origin, tip, [
              [0, base],
              [0.39, mix(color, white, 0.19)],
              [0.85, color],
              [1, shade],
            ])
          : wash,
      water ? 0.92 : 1,
    );
    c.save();
    c.clip();
    // Uneven pooling along the margins and a pale curled lip.
    for (let sign of [-1, 1]) {
      let e = sign === -1 ? left : right;
      for (let i = 0; i < 9; i++) {
        let t = i / 9;
        shape(
          c,
          e.concat(linePoints(pt, 0.999, 0.001, sign * (0.32 + 0.64 * t), 0, 0.1 * Math.sin(t * 3))),
          sign < 0 ? dark : white,
          (water ? 0.03 : 0.029) * (1 + t),
        );
      }
    }
  }
  paintThroat(c, o, g, base, white);
  if (water) pullWash(c, o, g, base, dark, draft);
  else if (pencil || oil) petalMarks(c, g, base, dark, white, o.mode, draft);
  if (pencil) hatchSurface(c, g, o.variation ? o.seed : 632, o.mode, draft);
  paintSurface(c, o, g, dark, white, draft);
  c.restore();
  if (o.mode >= 4) technique(c, o, g, draft);
  if (!vector) {
    if (pencil) {
      for (const side of [left, right]) {
        dryEdge(c, side, mix(dark, '#3b1433', .31), L, r);
      }
    } else if (water) {
      // A drying edge follows the wash perimeter. Avoid a continuous pen line.
      const wet = Watercolor.amount(o);
      for (const pts of [left, right]) {
        const ink = mix(color, '#54143e', 0.46);
        for (let k = 0; k < 4; k++) {
          const begin = Math.floor(((k + 0.39 * r()) * pts.length) / 4);
          const segment = pts.slice(begin, begin + 19 + Math.floor(25 * r()));
          sweepMark(
            c,
            segment,
            Math.min(2.5, L * 0.004) * (0.56 + 0.75 * r()),
            ink,
            (0.19 + 0.29 * wet) * (0.63 + 0.47 * r()),
            0,
          );
        }
      }
    } else if (!oil) shape(c, edge, dark, 0.47, Math.min(1.85, L * 0.0028));
  }
}

export { renderPetal };
