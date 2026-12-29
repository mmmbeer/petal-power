import { blend } from './blend.js';
import { grain, paperNoise, unit } from './fields.js';

// Each glaze has already dried in the coordinates of its brush path.
// Paper tooth stays fixed to the sheet. No sheet-wide clouds or pooling
// on unrelated color boundaries. Only extra bleed extends the silhouette.
function watercolor(p, out, w, h, pad, x0, y0, { granulation = 100, pooling = 100, paperBleed = 100 } = {}) {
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
        const v = (p[k + c] + ((0.042 + 0.025 * valley) * (paperBleed / 100) * transfer) / 255) / 255;
        out[j + c] = (255 * v) / (v + load * (1 - v)) - rim * 9;
      }
      out[j + 3] = alpha * Math.min(1, 0.985 + 0.24 * tooth + 0.18 * rim);
    }
  if (paperBleed > 100) wick(p, out, w, h, pad, x0, y0, (paperBleed - 100) / 100);
}

export const watercolorReach = 9;

// Carry a little of each neighboring wash through paper fibers. Blending
// premultiplied pigment avoids black fringes in transparent PNGs.
function wick(p, out, w, h, pad, x0, y0, excess) {
  const radius = 1 + Math.round(excess * (watercolorReach - 1));
  const norm = (radius + 1) ** 4;
  const scratch = new Uint32Array(w*h), coverage = new Uint32Array(w*h);
  const pigment = new Uint32Array(w*h), amount = new Float32Array(w*h);
  for (let i = 0; i < coverage.length; i++) coverage[i] = p[i*4+3];
  blend(coverage, scratch, w, h, radius);
  let j = 0;
  for (let y = pad; y < h-pad; y++) {
    for (let x = pad; x < w-pad; x++, j+=4) {
      const i = y*w+x;
      if (!coverage[i]) continue;
      const X = x+x0-pad, Y = y+y0-pad;
      const fiber = .64*paperNoise(X/5.2,Y/4.4,198) + .36*paperNoise(X/2,Y/1.6,210);
      const wet = excess * (.18 + fiber) * coverage[i] / norm;
      const alpha = out[j+3];
      // Fibers wick at different rates along the advancing wash.
      const fringe = unit((coverage[i]/norm + 95*(fiber-.68)) / 30);
      out[j+3] = alpha + wet * (1-alpha/255) * fringe;
      if (out[j+3]) amount[i] = wet / (alpha + wet);
    }
  }
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < pigment.length; i++) pigment[i] = p[4*i+c] * p[4*i+3];
    blend(pigment, scratch, w, h, radius);
    j = c;
    for (let y = pad; y < h-pad; y++) {
      for (let i = y*w+pad; i < (y+1)*w-pad; i++, j+=4) {
        if (amount[i]) out[j] += amount[i] * (pigment[i] / coverage[i] - out[j]);
      }
    }
  }
}

export { watercolor };
