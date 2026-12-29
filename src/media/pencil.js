import { contrast, grain, light, paperNoise, unit } from './fields.js';

function pencil(p, out, w, h, pad, x0, y0, { grain: texture = 100, pressure: force = 100 } = {}) {
  const l = light(p);
  for (let y = pad; y < h - pad; y++)
    for (let x = pad; x < w - pad; x++) {
      const i = y * w + x,
        k = i * 4;
      if (!p[k + 3]) continue;
      const X = x + x0 - pad,
        Y = y + y0 - pad,
        j = 4 * ((y - pad) * (w - 2 * pad) + x - pad);
      // The drawing already has directional lead strokes. Model the tooth
      // and burnishing here without imposing a second direction on the page.
      const tone = 1 - l[i] / 255,
        edge = unit((contrast(l, i, w, 1) + contrast(l, i, w, 2) * 0.48) / 115);
      // Fixed pulp and finer fibres. A crossing stroke fills the same
      // depressions as the previous pass. Light pressure skips the valleys.
      const tooth = .5 + texture / 100 * (
        .39 * grain(X,Y,22) + .45 * paperNoise(X/2.1,Y/2.1,876)
        + .16 * paperNoise((X+.26*Y)/5.8,Y/1.1,61) - .5);
      const local = (l[i-2]+l[i+2]+l[i-2*w]+l[i+2*w]-4*l[i])/255;
      const track = Math.max(-.42, Math.min(.42, local));
      const pressure = unit(
        (force / 100) * (0.18 + tone * 0.9 + edge * 0.17 + .47*track + 0.13 * (paperNoise(X / 9, Y / 9, 781) - 0.5)),
      );
      const gap = unit((tooth - .35 - .39 * pressure) * 3.6);
      const density = Math.max(.42 + .34*pressure, unit(.75 + .28 * pressure - (.40 - .23*pressure)*gap - .12*(tooth-.5)));
      // Bind like pigments together in the heavily worked areas. Do not
      // pull color from a different surface or transparent paper.
      let rr = 0,
        gg = 0,
        bb = 0,
        total = 0;
      for (const z of [i - 1, i + 1, i - w, i + w]) {
        const weight = p[4 * z + 3] / (255 + (l[z] - l[i]) ** 2 * 0.29);
        rr += weight * p[4 * z];
        gg += weight * p[4 * z + 1];
        bb += weight * p[4 * z + 2];
        total += weight;
      }
      const amount = (0.36 * pressure**2 * (1 - edge)) / (total || 1);
      const value = 1.018 - .054*edge - .07*pressure - .14*track + (.34-.21*pressure)*(tooth-.5);
      for (let c = 0; c < 3; c++) {
        const channel = p[k + c],
          adjacent = c === 0 ? rr : c === 1 ? gg : bb;
        out[j + c] = (channel + amount * (adjacent - total * channel) + (.09+.15*pressure) * (channel - l[i])) * value;
      }
      out[j + 3] = p[k + 3] * density;
    }
}

export { pencil };
