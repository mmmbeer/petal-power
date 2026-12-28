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
      const tooth = 0.5 + (texture / 100) * (grain(X, Y, 22) * 0.65 + paperNoise(X / 2.1, Y / 2.1, 876) * 0.35 - 0.5);
      const pressure = unit(
        (force / 100) * (0.27 + tone * 0.79 + edge * 0.26 + 0.13 * (paperNoise(X / 9, Y / 9, 781) - 0.5)),
      );
      const gap = unit((tooth - 0.5 - 0.29 * pressure) * 3.4);
      const density = unit(0.84 + 0.185 * pressure - 0.31 * gap - 0.095 * (tooth - 0.5));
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
      const amount = (0.25 * pressure * (1 - edge)) / (total || 1);
      const value = 1 - 0.09 * edge - 0.038 * pressure + 0.147 * (tooth - 0.5);
      for (let c = 0; c < 3; c++) {
        const channel = p[k + c],
          adjacent = c === 0 ? rr : c === 1 ? gg : bb;
        out[j + c] = (channel + amount * (adjacent - total * channel) + 0.16 * (channel - l[i])) * value;
      }
      out[j + 3] = p[k + 3] * density;
    }
}

export { pencil };
