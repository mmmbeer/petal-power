import { grain, paperNoise, unit } from './fields.js';

// Each glaze has already dried in the coordinates of its brush path.
// Paper tooth stays fixed to the sheet. No sheet-wide clouds or pooling
// on unrelated color boundaries. Preserve transparent export coverage.
function watercolor(p, out, w, h, pad, x0, y0, { granulation = 100, pooling = 100 } = {}) {
  const width = w - 2 * pad;
  for (let y = pad; y < h - pad; y++)
    for (let x = pad; x < w - pad; x++) {
      const i = y * w + x,
        k = i * 4,
        alpha = p[k + 3];
      if (!alpha) continue;
      const X = x0 + x - pad,
        Y = y0 + y - pad,
        j = ((y - pad) * width + x - pad) * 4;
      const fiber = grain(X, Y, 822) - 0.5,
        valley = paperNoise(X / 3.4, Y / 3.4, 701) - 0.5;
      const tooth = (granulation / 100) * (0.18 * fiber + 0.21 * valley);
      // Sparse granulation in paper depressions. Slightly deeper deposits
      // along exposed edges, independent of underlying pigment colors.
      const rim = (pooling / 100) * unit(
        (4 * alpha - p[k - 4 + 3] - p[k + 4 + 3] - p[k - 4 * w + 3] - p[k + 4 * w + 3]) / 510,
      );
      const load = 1 + tooth + 0.26 * rim;
      for (let c = 0; c < 3; c++) {
        // A fiber can wick a little color from contiguous painted pixels.
        const transfer =
          (p[k + c - 4] - p[k + c]) * p[k - 1] +
          (p[k + c + 4] - p[k + c]) * p[k + 7] +
          (p[k + c - 4 * w] - p[k + c]) * p[k + 3 - 4 * w] +
          (p[k + c + 4 * w] - p[k + c]) * p[k + 3 + 4 * w];
        const v = (p[k + c] + ((0.042 + 0.025 * valley) * transfer) / 255) / 255;
        out[j + c] = (255 * v) / (v + load * (1 - v)) - rim * 9;
      }
      out[j + 3] = alpha * Math.min(1, 0.985 + 0.24 * tooth + 0.18 * rim);
    }
}

export { watercolor };
