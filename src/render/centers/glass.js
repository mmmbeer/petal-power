import { clamp, mix, pi, TAU } from '../../core/math.js';
import { shape } from '../canvas.js';
import { came, leadScale, sheet } from '../glass.js';
import { pigments } from '../palette.js';

const trace = (fn, n = 32) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

// Paint only opaque pieces and actual lead. The same paths handle picking,
// previews and PNGs. The tile pass lights the metal after layers overlap.
function glassTools({ c, o, R, shift }) {
  const weight = clamp(R * 0.094, 1.25, 10.5) * leadScale(o);
  function seam(path, scale = 1) {
    shape(c, path, came, 1, Math.max(0.55, weight * scale));
  }
  function pane(path, tint, scale = 1) {
    const { shadow, body, bright, light } = pigments(tint);
    const diagonal = ([x, y]) => x * 0.67 + y;
    let a = path[0],
      b = a;
    for (const p of path) {
      if (diagonal(p) < diagonal(a)) a = p;
      if (diagonal(p) > diagonal(b)) b = p;
    }
    // The path recorder for selection has no gradient or bitmap methods.
    shape(c, path, c.createLinearGradient ? sheet(c, a, b, [bright, light, body, shadow]) : body);
    seam(path.concat([path[0]]), scale);
  }
  function jewel(p, angle, w, h, color, scale = 1) {
    const rim = trace((t) =>
      shift(shift(p, angle, w * Math.cos(TAU * t)), angle + pi / 2, h * Math.sin(TAU * t)),
    );
    pane(rim, color, Math.min(scale, (0.55 * R * Math.min(h, w)) / weight));
  }
  return { pane, seam, jewel };
}

// Adjacent pieces share one curved cut from the eye to the outer scallop.
// Use fewer, larger facets for small centers and for thick leading.
function rosette(b, tools, n, lobe, eye, twist, reach = 1) {
  const { O, at, rot, R, col, accent, wobble, o } = b;
  const { pane, jewel } = tools;
  if (b.type !== 'throat' && b.type !== 'eye')
    n = Math.min(n, Math.max(3, Math.floor(R / (4.6 * leadScale(o)))));
  const pitch = TAU / n;
  const heights = Array.from({ length: n }, () => reach + wobble(0.075));
  const ribs = heights.map((_, i) =>
    trace((t) => at(rot + pitch * (i - 0.5 + twist * (1 - t) ** 1.6), reach * (1 - lobe) * t)),
  );
  for (let i = 0; i < n; i++) {
    const rim = trace((t) =>
      at(
        rot + pitch * (i + t - 0.5),
        reach * (1 - lobe) + (heights[i] - reach * (1 - lobe)) * Math.sin(pi * t) ** 1.18,
      ),
    );
    pane(
      ribs[i].concat(rim, ribs[(i + 1) % n].slice().reverse()),
      mix(col, accent, clamp(0.14 + (i % 2) * 0.29 + wobble(0.16))),
      0.93,
    );
  }
  if (eye) jewel(O, rot, eye, eye, accent, 1.12);
}

function disk(b, tools) {
  const { type, rot, col, accent, O, at, R } = b;
  const { jewel } = tools;
  const seeds = type === 'seeds',
    pod = type === 'pod',
    halo = type === 'halo';
  const radius = pod ? 0.65 : halo ? 0.55 : seeds ? 0.73 : 0.48;
  rosette(b, tools, seeds ? 16 : pod ? 8 : 12, halo ? 0.32 : 0.12, 0, 0.28);
  jewel(O, rot, radius, radius, pod ? col : mix(col, accent, halo ? 0.12 : 0.47));
  if (R < 32) return;
  const n = seeds ? 10 : pod ? 7 : 6;
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n;
    jewel(at(a, radius * 0.66), a, radius * 0.19, radius * 0.15, i % 2 ? col : accent, 0.54);
  }
  jewel(O, rot, radius * 0.31, radius * 0.31, seeds ? col : accent, 0.75);
}

// Keep open spaces between the stems. The terminal glass pieces sit on
// their wires rather than on a translucent circular underpainting.
function stamens(b, { jewel, seam }) {
  const { type, o, rot, O, at, col, accent, count, wobble, shift } = b;
  const fork = type === 'fork',
    azalea = o.species === 25;
  const tips = [];
  for (let i = 0; i < count; i++) {
    const a =
      rot + (fork ? (i - 1) * 0.49 : azalea ? (i - 3.5) * 0.344 : (i * TAU) / count) + wobble(0.13);
    const d = 0.84 + wobble(0.14);
    const stem = trace((t) => at(a + 0.21 * (1 - t), d * t));
    seam(stem, 0.72);
    tips.push([stem.at(-1), fork ? a : a + pi * 0.42, 0.159, 0.075, col, 0.58]);
  }
  for (const tip of tips) jewel(...tip);
  if (!fork) {
    const end = at(rot + 0.5, azalea ? 0.9 : 0.42);
    seam([O, end], 0.74);
    for (let j = 0; j < 3; j++)
      jewel(shift(end, rot + (j * TAU) / 3, 0.066), rot, 0.079, 0.072, accent, 0.48);
  }
  jewel(O, rot, 0.176, 0.176, accent);
}

function upright(b, { seam, jewel, pane }) {
  const { rot, o, col, accent, shift, at, type } = b;
  const cup = type === 'cup',
    foot = cup && o.inset ? 0.51 : 0;
  const local = (u, v) => shift(at(rot, foot + (1 - foot) * u), rot + pi / 2, v);
  const axis = (t) => (cup ? 0 : 0.084 * Math.sin(pi * t));
  if (!cup) {
    const side = (s) => trace((t) => local(0.89 * t, axis(t) + s * (0.075 - 0.04 * t)));
    pane(side(-1).concat(side(1).reverse()), col, 0.48);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < (cup ? 2 : 4); i++) {
      const h = cup ? 0.85 - 0.17 * i : 0.33 + i * 0.119;
      const dx = s * (cup ? 0.079 + 0.085 * i : 0.165 + 0.034 * (i % 2));
      const stem = trace((t) => local(cup ? h * t : h + 0.085 * t, axis(h) + dx * t ** 1.5));
      seam(stem, cup ? 0.29 : 0.36);
      jewel(
        stem.at(-1),
        rot + s * 0.33,
        cup ? 0.078 : 0.061,
        cup ? 0.039 : 0.049,
        cup ? col : accent,
        0.33,
      );
    }
  }
  seam([local(0, 0), local(0.934, 0)], cup ? 0.36 : 0.48);
  jewel(local(0.932, 0), rot, 0.065, 0.061, accent, 0.36);
}

function lip({ rot, at, col, accent }, { pane, jewel }) {
  for (const s of [-1, 1]) {
    const path = trace((t) => at(rot + pi + s * (0.32 + 0.34 * Math.sin(pi * t)), 0.98 * t));
    pane(path.concat(trace((t) => at(rot + pi + s * 0.32 * t, 0.98 * t)).reverse()), col);
  }
  jewel(at(rot + pi, 0.17), rot, 0.47, 0.17, accent);
}

export function glassCenter(b) {
  const tools = glassTools(b);
  switch (b.type) {
    case 'column':
    case 'cup':
      return upright(b, tools);
    case 'fork':
    case 'anthers':
      return stamens(b, tools);
    case 'lip':
      return lip(b, tools);
    case 'disk':
    case 'seeds':
    case 'pod':
    case 'halo':
    case 'ring':
      return disk(b, tools);
    case 'throat':
      return rosette(b, tools, b.count, 0.38, 0.245, 0.34, 0.92);
    case 'beard':
      return rosette(b, tools, 3, 0.68, 0.21, 0.05);
    case 'eye':
      return rosette(b, tools, 5, 0.51, 0.29, 0.04, 0.84);
    case 'trumpet':
      return rosette(b, tools, 9, 0.13, 0.57, 0.07);
    case 'spiral':
    case 'curls':
      return rosette(b, tools, Math.min(8, b.count), 0.19, 0.27, 1.18);
    case 'cone':
      return rosette(b, tools, 7, 0.28, 0.41, 0.48, 0.82);
    case 'crown':
      return rosette(b, tools, 8, 0.42, 0.46, 0.1);
    case 'stars':
      return rosette(b, tools, 10, 0.5, 0.33, 0.12);
    case 'tuft':
      return rosette(b, tools, b.count < 30 ? 8 : 12, 0.43, 0.25, 0.48);
  }
}
