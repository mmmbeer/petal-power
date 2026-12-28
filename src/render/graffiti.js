import { clamp, mix, pi, randomSource } from '../core/math.js';
import { shape, dot } from './canvas.js';
import { linePoints, sweepMark } from './marks.js';
import { pigments } from './palette.js';

const ink = '#160c2b';
export const sprayMargin = 64,
  dripMargin = 154;
export const amount = (o) => clamp((o.graffiti ?? 100) / 100, 0, 2);

// A run begins where wet paint gathers against a low edge. Always let
// gravity act in page coordinates even when the petal points sideways.
function run(c, x, y, radius, length, color, r, alpha) {
  const tip = y + length,
    lean = (r() - 0.5) * radius * 0.7;
  const path = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 24; i++) {
      const t = side < 0 ? i / 24 : 1 - i / 24;
      const width = radius * (0.53 + 0.06 * Math.sin(20 * t) + 1.4 * (1 - t) ** 14 + 0.4 * t ** 10);
      path.push([x + width * side + t * lean, y + length * t]);
    }
  }
  shape(c, path, color, alpha);
  dot(c, x + lean, tip, radius, color, alpha);
  dot(c, x + lean - radius * 0.29, tip - radius * 0.37, radius * 0.26, '#fffbea', 0.85 * alpha);
}

// Dark built-up edge under the fill. Small spatters follow the last flick
// of the cap and stay with the originating layer on move, hide and undo.
export function underpaint(c, o, g, draft) {
  const strength = amount(o);
  if (!strength) return;
  const { len, w, edge, color, mark, pt } = g;
  const leaf = mark === 'leaf',
    size = len * w;
  const weight = clamp(Math.min(0.03 * len, 0.135 * size), 0.75, 14) * Math.sqrt(strength);
  const alpha = Math.min(1, strength);
  const r = randomSource((g.detailSeed ?? o.seed) ^ 0x8b734);
  const closed = edge.concat([edge[0]]);
  const key = mix(ink, color, 0.045);
  c.save();
  c.translate(0.58 * weight, weight * 0.85);
  shape(c, closed, key, alpha, weight * 1.83);
  c.restore();
  shape(c, closed, key, alpha, weight * 1.22);
  if (draft || size < 26) return;
  const { body, shadow } = pigments(color);
  const load = clamp((o.spatter ?? 100) / 100, 0, 2);
  const mist = clamp((o.mist ?? 100) / 100, 0, 2);
  if (!mist || !load) return;
  // Cluster flecks near one end, leaving open space elsewhere.
  const side = r() < 0.5 ? -1 : 1;
  if (r() < 0.64) {
    const end = 0.48 + r() * 0.47;
    const anchor = pt(end, side);
    const origin = edge.reduce((a, b) =>
      Math.hypot(a[0] - anchor[0], a[1] - anchor[1]) <
      Math.hypot(b[0] - anchor[0], b[1] - anchor[1])
        ? a
        : b,
    );
    for (let j = 0; j < Math.round(39 * load); j++) {
      const a = 2 * pi * r(),
        d = (0.43 + 0.86 * r() ** 2) * Math.min(43, len * 0.17) * Math.min(1, mist);
      const rad = Math.min(7, weight * 0.85) * (0.14 + r() ** 3);
      dot(
        c,
        origin[0] + d * Math.cos(a),
        origin[1] + d * Math.sin(a),
        rad,
        r() < 0.42 ? key : body,
        alpha * (0.65 + 0.35 * r()),
      );
    }
  }
  if (size < 47 || len < 145 || r() > (leaf ? 0.3 : 0.56) * Math.min(1.4, load)) return;
  const [x, y] = edge.reduce((p, q) => (q[1] > p[1] ? q : p));
  const scale = Math.min(1.18, len / 320) * Math.min(1.15, mist) * Math.sqrt(strength);
  const length = Math.min(130, (44 + r() * 103) * scale);
  const radius = clamp(weight * (0.38 + r() * 0.28), 1.8, 8);
  run(c, x, y - radius, radius, length, key, r, alpha);
  if (length > 44) {
    const anchor = edge
      .filter(
        ([u, v]) =>
          Math.abs(u - x) > radius * 2.2 && Math.abs(u - x) < radius * 4.5 && v > y - length * 0.26,
      )
      .sort((a, b) => b[1] - a[1])[0];
    if (anchor)
      run(c, anchor[0], anchor[1] - radius, radius * 0.64, length * 0.55, shadow, r, alpha);
    dot(c, x, y + length + radius * 1.9, radius * 0.44, body, alpha);
  }
}

function gleam(c, p, d, alpha) {
  const [x, y] = p;
  const rays = [];
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16;
    const radius = d * (0.15 + 0.85 * Math.abs(Math.cos(2 * a)) ** 8);
    rays.push([x + radius * Math.cos(a - 0.21) * 0.84, y + radius * Math.sin(a - 0.21)]);
  }
  shape(c, rays, '#fffef4', alpha);
}

// Use a fine cap for a bright cutback inside the fat purple outline.
// Accent strokes echo the bend of the brush instead of following the screen.
export function graffiti(c, o, g, draft) {
  const strength = amount(o);
  if (!strength) return;
  const { len, w, pt, edge, color, mark } = g;
  const leaf = mark === 'leaf',
    size = len * w;
  const r = randomSource((g.detailSeed ?? o.seed) ^ 0x32209);
  const weight = clamp(Math.min(len * 0.024, size * 0.12), 0.6, 11) * Math.sqrt(strength);
  const alpha = Math.min(1, strength);
  const key = mix(ink, color, 0.045);
  const flash = leaf ? '#bfff30' : '#fff689';
  const accent = leaf ? '#00f9dc' : '#ff267b';
  const { deep } = pigments(color);
  function line(a, b, u, du, bow, thick, tone, opacity = 1) {
    sweepMark(c, linePoints(pt, a, b, u, du, bow, 56), weight * thick, tone, alpha * opacity, 9);
  }
  if (g.shaft) {
    line(0.13, 0.86, -0.61, 0.07, -0.08, 0.84, flash);
    line(0.64, 0.11, 0.66, -0.14, 0.07, 0.57, accent);
  } else if (size > 18) {
    if (leaf) {
      line(0.02, 0.99, 0, 0, 0, 0.68, key);
      line(0.39, 0.98, -0.08, 0.04, 0, 0.46, flash);
      line(0.75, 0.13, -0.79, 0.1, -0.052, 0.45, accent);
    } else {
      // A sharp shadow and a second colour create a three-dimensional fold.
      line(0.015, 0.89, 0.38, 0.5, -0.22, 2.35, deep, 0.84);
      line(0.04, 0.86, 0.36, 0.51, -0.215, 1.33, key, 0.97);
      line(0.04, 0.71, 0.18, 0.29, -0.15, 0.55, accent);
      line(0.04, 0.36, -0.31, 0.11, 0.09, 0.66, key);
      line(0.95, 0.16, -0.8, 0.03, -0.05, 1.44, flash, 0.95);
      line(0.76, 0.24, -0.72, 0.29, -0.05, 0.9, '#ffffff');
      line(0.94, 0.47, 0.81, -0.045, 0.05, 0.8, accent);
      if (!draft && size > 45) {
        const t = 0.63 + 0.18 * r();
        dot(c, ...pt(t, -0.49), weight * 0.84, '#ffffff', alpha);
        dot(c, ...pt(t + 0.06, -0.44), weight * 0.38, '#ffffff', alpha);
        if (r() < 0.26) gleam(c, pt(0.78, 0.08), weight * 2.32, alpha);
        const at = 0.36 + 0.28 * r();
        for (let j = 0; j < 3; j++)
          line(
            at + 0.042 * j,
            at + 0.11 + 0.038 * j,
            0.92,
            -0.27 - j * 0.04,
            0.02,
            0.43,
            key,
            0.87,
          );
      }
    }
  }
  shape(c, edge.concat([edge[0]]), key, alpha, weight * 1.07);
}
