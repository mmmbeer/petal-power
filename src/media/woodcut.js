import { contrast, grain, light, paperNoise, unit } from './fields.js';

// Model contact between the raised block and damp paper. Long fibres
// follow the plank across the whole impression, including adjacent petals.
export function woodblock(p, out, w, h, pad, x0, y0, { carving = 100, ink = 100 } = {}) {
  const l = light(p),
    load = ink / 100;
  for (let y = pad; y < h - pad; y++) {
    let i = y * w + pad,
      j = 4 * (y - pad) * (w - 2 * pad);
    for (let x = pad; x < w - pad; x++, i++, j += 4) {
      const k = i * 4;
      if (!p[k + 3]) continue;
      const X = x + x0 - pad,
        Y = y + y0 - pad;
      const bend =
        Y + 0.066 * X + 19 * paperNoise(X / 178, Y / 94, 35) + 2.7 * paperNoise(X / 44, Y / 16, 39);
      const fibre = paperNoise(X / 31, bend / 1.48, 86);
      const split = paperNoise(X / 8, bend / 0.9, 422);
      const pulp = grain(X, Y, 901);
      const pressure = 0.22 * (paperNoise(X / 55, Y / 65, 83) - 0.5) + 0.38 * (pulp - 0.5);
      const tooth = ((fibre * 0.67 + split * 0.33 - 0.51) * carving) / 100;
      const edge = unit(contrast(l, i, w, 1) / 135);
      const skip = unit((tooth + pressure - 0.21 - 0.15 * load + 0.07 * edge) * 5.7);
      const contact = unit(0.66 + 0.31 * load - 0.17 * tooth - 0.21 * pressure - 0.76 * skip);
      // The light carved marks carry no key ink. Do not threshold an
      // entire pale petal away or outline a cut by its image gradient.
      const spread = unit(edge * (0.19 + 0.21 * load));
      const dark = Math.min(l[i - 1], l[i + 1], l[i - w], l[i + w]);
      const bite = spread * unit((l[i] - dark) / 175);
      for (let c = 0; c < 3; c++) {
        const pigment = p[k + c];
        const density = (1.04 - 0.13 * load + 0.24 * tooth + 0.13 * pressure) * (1 - bite);
        out[j + c] = pigment * density + 7 * skip;
      }
      out[j + 3] = Math.max(1, p[k + 3] * contact);
    }
  }
}
