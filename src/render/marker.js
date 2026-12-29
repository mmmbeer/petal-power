import { clamp, mix, pi, randomSource } from '../core/math.js';
import { markerContour, nibPath } from './marker-contour.js';
import { markerPaths } from './marker-paths.js';
import { gradient, shape } from './canvas.js';
import { linePoints } from './marks.js';
import { pigments } from './palette.js';
import { petalPigment } from './pigment.js';

function outline(c, edge, ink, width, alpha, r) {
  const count = edge.length < 40 ? 2 : 3 + Math.floor(2 * r());
  const path = nibPath(edge, width);
  const loop = path.concat([path[0]]);
  let start = 0;
  for (let i = 1; i <= count; i++) {
    const end = i === count ? edge.length : Math.round(edge.length * (i + r() * .32 - .16) / count);
    shape(c, loop.slice(start, end + 1), ink, alpha * (.86 + r() * .14), width * (.94 + .08 * r()));
    start = end;
  }
}

// Leave short, tapered tracks inside a pass. A chisel nib deposits more
// ink on its leading corner and can skip on the trailing edge as it lifts.
function nibMarks(c, { at }, color, deep, alpha, r) {
  function trail(start, end, side, width, ink, pressure) {
    const top = [], bottom = [];
    const roll = (r() - .5) * .12;
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, u = start + (end - start) * t;
      const v = side + roll * t;
      const w = width * Math.sqrt(1 - t) * (.75 + r() * .25);
      top.push(at(u, v - w));
      bottom.push(at(u, v + w));
    }
    shape(c, top.concat(bottom.reverse()), ink, alpha * pressure);
  }
  // Ink can collect under the heel during a slow turn. Some passes lift
  // cleanly, while others catch only the corner of the chisel.
  if (r() < .66) {
    const turn = r() < .5;
    const length = .035 + .29 * r() ** 2;
    const stop = .005 + .14 * r() ** 2;
    const width = .07 + .28 * r();
    const side = width + (1 - 2 * width) * r();
    const run = t => turn ? 1 - t : t;
    const outer = [], inner = [];
    const slant = (r() - .5) * .085;
    for (let j = 0; j <= 12; j++) {
      const v = j / 6 - 1;
      const d = Math.sqrt(Math.max(0, 1 - v * v));
      const t = stop + slant * v;
      outer.push(at(run(t - .024 * d), side + width * v));
      inner.push(at(run(t + length * d), side + width * v));
    }
    shape(c, outer.concat(inner.reverse()), deep, alpha * (.04 + .08 * r()));
  }
  // Tiny differences in felt contact leave fine, interrupted streaks.
  const streaks = Math.floor(r() * 4);
  for (let i = 0; i < streaks; i++) {
    const start = r() * .63, light = r() < .72;
    const end = Math.min(.995, start + .085 + .53 * r());
    trail(start, end, .12 + r() * .76, .012 + r() * .04,
      light ? mix(color, '#fffcec', .55) : deep, .045 + .11 * r());
  }
}

// The pale ground isolates the new mark from earlier petals. Subsequent
// translucent chisel passes build up the ink twice only where they overlap.
function paintMarker(c, o, raw, color, angle, r, alpha, base, maxRim, shaft = false) {
  const edge = markerContour(raw, shaft);
  const bleed = (o.bleed ?? 100) / 100;
  const { passes, step } = markerPaths(raw, angle + .05 + .31 * r(), r, o.overlap);
  const { shadow, deep } = pigments(color);
  const ink = mix(color, shadow, .22);
  const rim = Math.min(maxRim, clamp(step * .6, 1.1, 14)) * (.8 + .2 * bleed);
  c.lineCap = c.lineJoin = 'round';
  shape(c, edge, mix(color, '#fffef6', .29), alpha);
  c.clip();
  outline(c, edge, mix(color, deep, .76), rim, alpha, r);
  // Changing the length of one stroke must not reroll later stroke colors.
  const details = randomSource(Math.floor(r() * 4294967296));
  for (const pass of passes) {
    const root = clamp(1 - pass.position / .36);
    const pigment = mix(ink, base, root * .8);
    const strength = alpha * (.36 + .22 * r());
    const grain = randomSource(Math.floor(details() * 4294967296));
    if (pass.span < 14 || step < 5) {
      shape(c, pass.points, pigment, strength);
      continue;
    }
    const { at } = pass;
    const wet = mix(pigment, shadow, .29);
    const dry = mix(pigment, '#fffde9', .07 + .12 * grain());
    const fill = c.createLinearGradient ? gradient(c, at(0, .5), at(1, .5), [
      [0, wet], [.05 + grain() * .21, pigment], [.39 + grain() * .42, dry],
      [1, grain() < .4 ? wet : pigment],
    ]) : pigment;
    shape(c, pass.points, fill, strength);
    nibMarks(c, pass, pigment, deep, alpha, grain);
  }
}

// Centers contain several independently clipped folds. Petals keep the
// same clip for their veins, freckles and rose coils until technique exits.
export function markerFill(c, o, edge, color, angle, r, alpha = 1) {
  c.save();
  paintMarker(c, o, edge, color, angle, r, alpha, color, 10);
  c.restore();
}

export function marker(c, o, g, r, throat) {
  const { pt, edge, len, w, mark, color } = g;
  const [x, y] = pt(0, 0), [X, Y] = pt(1, 0);
  const angle = Math.atan2(Y - y, X - x);
  paintMarker(c, o, edge, color, angle, r, 1, throat, g.shaft ? len * w * .48 : 12, g.shaft);
  if (g.shaft || g.rose) return;
  const dark = mix(color, '#260e29', .55);
  if (mark === 'leaf') {
    shape(c, linePoints(pt, .015, .94, 0, 0, 0, 36), dark, .62, clamp(len * .009, .6, 4));
    return;
  }
  // Keep identifying freckles and guides without the shaded surface pass.
  if (!['guides', 'chains', 'freckles', 'spray'].includes(g.form.pattern)) return;
  const { spots, veins } = petalPigment(o, g);
  for (const [t, s, size] of spots)
    shape(c, [pt(t, s), pt(t + .012, s)], dark, .82, len * size * .012);
  if (g.form.pattern === 'guides')
    for (const { points, major } of veins)
      if (major) shape(c, points.map(([t, s]) => pt(t, s)), dark, .58, len * .008);
}
