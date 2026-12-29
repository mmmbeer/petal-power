// Lay overlapping pulls of a loaded brush in blade coordinates. The wash
// widens as the tuft opens. Separated hairs leave broken ends as it lifts.
import { TAU, clamp, mix, pi, randomSource } from '../core/math.js';
import { gradient, shape } from './canvas.js';
import { lead, loadedBrush, sweepMark } from './marks.js';
import { Watercolor } from '../wash/dry.js';

function pullWash(c, o, g, base, dark, draft) {
  const { pt, color } = g,
    water = Watercolor.amount(o);
  const r = randomSource((o.variation ? o.seed : 632) ^ 0x41c8);
  const n = draft ? 5 : 9;
  const steps = g.steps ? Math.max(25, Math.ceil(g.steps / 2)) : 25;
  for (let j = 0; j < n; j++) {
    const lane = ((j + 0.35 + 0.3 * r()) / n) * 2 - 1,
      half = (1.2 + 0.9 * r() + water) / n;
    const start = 0.003 + r() * 0.094,
      end = 0.93 + r() * 0.15;
    const bow = (r() - 0.5) * 0.23,
      phase = r() * TAU;
    function path(offset, stop = end) {
      const points = [];
      for (let k = 0; k <= steps; k++) {
        const t = k / steps,
          s = start + t * (stop - start);
        const drift = bow * Math.sin(t * pi) + 0.035 * Math.sin(5 * t + phase);
        const width =
          half * (0.12 + 0.85 * Math.sin(pi * t) ** 0.42 + 0.096 * Math.sin(19 * t + offset + phase));
        points.push(pt(s, lane + drift + width * offset));
      }
      return points;
    }
    const tint = j === 1 || j === 4 ? mix(color, '#fffdf3', 0.75) : mix(color, dark, r() * 0.84);
    const at = g.form.reach || 0.16;
    const paint = gradient(c, pt(start, lane), pt(end, lane), [
      [0, base],
      [at, tint],
      [1, color],
    ]);
    shape(c, path(-1).concat(path(1, end - 0.056 * r()).reverse()), paint, 0.23 + 0.18 * r());
    if (!draft) {
      const sign = j % 2 ? -1 : 1;
      shape(c, path(sign * 0.97, end - 0.055), dark, 0.055 + 0.12 * water, Math.min(2.2, g.len * 0.005));
      for (let k = 0; k < 5; k++) {
        const tip = path(r() * 2 - 1, end - r() * 0.25).slice(7 + Math.floor(r() * 6));
        lead(c, tip, k % 3 ? dark : '#fffdf5', 0.64 + r() * 1.58, (1 - water) ** 2 * 0.59 + 0.035, r);
      }
    }
  }
}
function petalMarks(c, g, base, dark, white, mode, draft) {
  const {
    pt,
    len: L,
    color,
    r,
    w,
    form: { reach, phase, pleats },
  } = g;
  const pencil = mode === 1,
    oil = mode === 3;
  const breadth = L * w;
  const count = pencil
    ? clamp(Math.round(breadth * 1.45), 25, 365)
    : clamp(Math.round(breadth * .18), 14, 43);
  const n = Math.ceil(count * (draft ? 0.31 : 1));
  // Work in bands of related hue. A second pass deepens the attachment,
  // leaving the convex face lighter and the rolled edge in half shadow.
  for (let i = 0; i < n; i++) {
    const pass = i % 3,
      u = ((i * 0.618034 + r() * 0.036) % 1) * 2 - 1;
    const start = pass === 0 ? 0.02 + r() * 0.17 : pass === 1 ? 0.22 + r() * 0.47 : 0.57 + r() * 0.32;
    const end = Math.min(0.998, start + (pass === 2 ? 0.25 : 0.38) + r() * 0.27);
    const bow = (r() - .5) * (oil ? .25 : .07);
    const turn = (r() - .5) * (oil ? .36 : .074);
    const path = (t, offset = 0) =>
      pt(start + (end - start) * t, u + turn * t + bow * Math.sin(pi * t) + offset);
    const fold = Math.sin(phase + u * (4 + pleats) * 2.82) * 0.11;
    const highlight = 0.25 + fold + 0.39 * Math.exp(-((u + 0.39) ** 2) / 0.12) - 0.22 * Math.abs(u);
    const tint = pass === 0 && reach ? mix(base, color, clamp(0.33 + start / reach)) : color;
    const high = r() < highlight;
    const pigment = high
      ? mix(tint, white, (oil ? 0.18 : 0.33) + r() * (oil ? 0.43 : 0.49))
      : mix(tint, dark, 0.09 + r() * 0.67);
    if (oil) {
      // Broad, skewed brush faces pick up warm highlights on the
      // convex side and the darker underpainting at each turn.
      const width = .12 + r() * .23;
      const skew = (r() - .5) * .18;
      const load = mix(pigment, high ? '#ffebbd' : '#481532', .04 + .15 * r());
      loadedBrush(
        c,
        (t, s) => path(clamp(t + skew*s), width * s),
        width * breadth,
        load,
        mix(load, mix(dark, '#481532', .35), .65),
        mix(load, white, .4),
        r,
        draft,
      );
    } else if (pencil) {
      const steps = draft ? 9 : 21;
      const drift = (r() - 0.5) * 0.034;
      const pts = Array.from(
        {
          length: steps + 1,
        },
        (_, k) => path(k / steps, drift * Math.sin(((pi * k) / steps) * 1.8)),
      );
      const pressure = clamp(.25 + .34*r() + .19*u*u + (pass === 0 ? .16 : 0));
      const pencilInk = high ? pigment : mix(pigment, '#5c193b', pressure*.25);
      lead(c, pts, pencilInk, .42 + .94 * r(), pressure, r);
    }
  }
}

export { petalMarks, pullWash };

// A drying edge leaves broken deposits where the wash meets the paper.
export function washEdge(c, o, pts, ink, L, r) {
  const wet = Watercolor.amount(o);
  const pooling = (o.pooling ?? 100) / 100;
  for (let k = 0; k < 4; k++) {
    const begin = Math.floor(((k + 0.39 * r()) * pts.length) / 4);
    const segment = pts.slice(begin, begin + 19 + Math.floor(25 * r()));
    sweepMark(
      c,
      segment,
      Math.min(2.5, L * 0.004) * (0.56 + 0.75 * r()),
      ink,
      pooling * (0.19 + 0.29 * wet) * (0.63 + 0.47 * r()),
      0,
    );
  }
}
