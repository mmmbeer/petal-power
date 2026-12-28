import { clamp, mix, pi } from '../core/math.js';
import { shape, dot, gradient } from './canvas.js';
import { linePoints } from './marks.js';
import { petalPigment } from './pigment.js';
import { pigments } from './palette.js';

export const leadScale = o => .28 + .0072 * (o.leading ?? 100);
export const came = '#121821';
const sample = (path, n = 64) => Array.from({ length: n + 1 }, (_, i) => path(i / n));

// Each piece has its own direction of colour flow, like selecting a cut
// from streaked opalescent sheet. The leading is laid last over the joins.
export function sheet(c, a, b, colors) {
  return gradient(
    c,
    a,
    b,
    colors.map((color, i) => [i / (colors.length - 1), color]),
  );
}
function leafPanes(c, g, r, width, tones) {
  const { pt, len, w, spec } = g;
  const { deep, shadow, body, bright, light } = tones;
  const broad = w * len > 39 && !['parallel', 'strap', 'fine', 'sword'].includes(spec?.[5]);
  const count = broad ? clamp(Math.floor(len / 150), 1, 3) : 0;
  const lines = [];
  for (const side of [-1, 1]) {
    const lit = side < 0;
    let prev = [pt(0, 0)],
      start = 0;
    for (let i = 0; i <= count; i++) {
      const t = i === count ? 1 : (i + 0.24 + r() * 0.27) / (count + 0.58);
      const end = t + (1 - t) * 0.47;
      const arc = sample((f) => pt(t + (end - t) * f * (1.58 - 0.58 * f), side * f * 1.12));
      const edge = linePoints(pt, start ? start + (1 - start) * 0.47 : 0, end, side * 1.12);
      const border = prev.concat(edge, arc.slice().reverse(), linePoints(pt, t, start, 0));
      const pale = lit ? mix(bright, light, r() * 0.28) : mix(body, bright, r() * 0.61);
      const base = lit ? mix(shadow, body, 0.48) : deep;
      shape(
        c,
        border,
        sheet(c, pt(start, 0), pt((start + end) / 2, side), [base, lit ? body : shadow, pale]),
      );
      if (i < count) lines.push(arc);
      prev = arc;
      start = t;
    }
  }
  for (const line of lines) shape(c, line, came, 1, width * 0.68);
  shape(c, linePoints(pt, 0, 1, 0, 0, 0, 64), came, 1, width);
}

function petalPanes(c, o, g, r, width, throat, tones) {
  const { pt, w, len, form, rose } = g;
  const { deep, shadow, body, bright, light } = tones;
  const wide = w * len > 48;
  const side = rose?.side || 1;
  const lines = [];
  // A pair of long, bowed cuts winds from the throat toward the rim.
  // The highlight follows the turned edge and the base opens like a flame.
  if (w * len > 24) {
    const a = 0.24 + 0.24 * r();
    const split = (t) => side * (0.16 + 0.48 * t - a * Math.sin(t * pi));
    const curve = sample((t) => pt(t, split(t)));
    shape(
      c,
      curve.concat(linePoints(pt, 1, 0, side, 0, 0, 72)),
      sheet(c, pt(0.06, 0), pt(0.94, side * 0.75), [deep, shadow, mix(body, shadow, 0.38), bright]),
    );
    lines.push(curve);
    if (wide && !rose) {
      const start = 0.12 + r() * 0.23;
      const end = 0.87 + 0.105 * r();
      const rim = sample((f) =>
        pt(start + (end - start) * f, -1 + 0.46 * Math.sin(pi * f) * (0.48 + 0.82 * f)),
      );
      shape(
        c,
        rim.concat(linePoints(pt, end, start, -1, 0, 0, 64)),
        sheet(c, pt(start, -1), pt(end, -1), [shadow, bright, light, bright]),
      );
      lines.push(rim);
      const reach = clamp(form.reach * 0.8 + 0.18, 0.22, 0.56);
      const peak = reach + 0.12 * r();
      const foot = sample((f) =>
        pt(peak * f, split(peak * f) - 0.72 * Math.sin(pi * f) * (0.98 - 0.41 * f)),
      );
      const back = sample((f) => pt(peak * (1 - f), split(peak * (1 - f))));
      const accent = form.reach > 0.12 && !o.tulip ? pigments(throat) : tones;
      shape(
        c,
        foot.concat(back),
        sheet(c, pt(0, 0), pt(peak, 0), [accent.shadow, accent.body, accent.bright, accent.light]),
      );
      lines.push(foot);
    }
  }
  for (const line of lines) shape(c, line, came, 1, width * 0.84);
  if (!rose) {
    const { spots } = petalPigment(o, g);
    for (const [t, u, size] of spots) dot(c, ...pt(t, u), size * width * 0.42, deep, 0.78);
  }
}

export function glassPanes(c, o, g, r, throat) {
  const { pt, edge, len, w, color, mark } = g;
  const width =
    clamp(Math.min(len * 0.039, len * w * 0.165), 1.45, 14.6) * leadScale(o);
  const tones = pigments(color);
  const { deep, shadow, body, bright, light } = tones;
  shape(
    c,
    edge,
    sheet(c, pt(0.08, 0.22), pt(0.94, -0.25), [deep, shadow, body, bright, mix(body, light, 0.36)]),
  );
  if (!g.shaft && len * w > 14 && len > 54) {
    if (mark === 'leaf') leafPanes(c, g, r, width, tones);
    else petalPanes(c, o, g, r, width, throat, tones);
  }
  shape(c, edge.concat([edge[0]]), came, 1, g.shaft ? Math.min(len * w * 0.95, width * 2.16) : width * 2.16);
}
