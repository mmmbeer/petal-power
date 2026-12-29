import { smoothContour } from './ink-contour.js';
import { dryEdge, hatchSurface } from './dry-media.js';
import { paintRose } from './rose.js';
import { technique, usesOwnFill } from './techniques.js';
import { throats } from '../catalog/species.js';
import { mix } from '../core/math.js';
import { gradient, shape } from './canvas.js';
import { leafPaint } from './leaf.js';
import { contour, linePoints } from './marks.js';
import { petalMarks } from './petal-pigments.js';
import { pullWash, washEdge } from './petal-detail.js';
import { paintThroat } from './pigment.js';
import { paintStem } from './stem.js';
import { paintSurface } from './surface.js';

function renderPetal(c, o, g, draft = false) {
  if (g.parts) return paintStem(c, o, g, draft);
  if (g.mark === 'leaf') return leafPaint(c, o, g, draft);
  if (usesOwnFill(o.mode)) return technique(c,o,g,draft);
  if (o.mode === 6) g = { ...g, edge: smoothContour(g.edge) };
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
  const pooling = (o.pooling ?? 100) / 100;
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
            [0.32, mix(color, shade, .12)],
            [0.68, mix(color, white, .56)],
            [1, mix(color, white, .20)],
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
    if (!oil && !pencil) for (let sign of [-1, 1]) {
      let e = sign === -1 ? left : right;
      for (let i = 0; i < 9; i++) {
        let t = i / 9;
        shape(
          c,
          e.concat(linePoints(pt, 0.999, 0.001, sign * (0.32 + 0.64 * t), 0, 0.1 * Math.sin(t * 3))),
          sign < 0 ? dark : white,
          (water ? 0.03 * pooling : 0.029) * (1 + t),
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
        dryEdge(c, side, mix(color, '#36142c', .37), L, r);
      }
    } else if (water) {
      const ink = mix(color, '#54143e', 0.46);
      for (const side of [left, right]) washEdge(c, o, side, ink, L, r);
    } else if (!oil && o.mode !== 6) shape(c, edge, dark, 0.47, Math.min(1.85, L * 0.0028));
  }
}

export { renderPetal };
