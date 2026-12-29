import { contrast, grain, light, paperNoise, unit } from './fields.js';

// A rubbed impression has two distinct sources of variation. The pigment
// left on the block varies in density, even where it contacts every fibre.
// Where pressure falls off the surface of the paper also shows through.
export function woodblock(p, out, w, h, pad, x0, y0, { carving = 100, ink = 100 } = {}) {
  const l = light(p), load = ink / 100, strength = carving / 100;
  for (let y = pad; y < h - pad; y++) {
    let i = y * w + pad, j = 4 * (y - pad) * (w - 2 * pad);
    for (let x = pad; x < w - pad; x++, i++, j += 4) {
      const k = i * 4;
      if (!p[k + 3]) continue;
      const X = x + x0 - pad, Y = y + y0 - pad;
      const pressure = paperNoise(X / 103, Y / 87, 13);
      const patch = paperNoise(X / 31, Y / 23, 51);
      const pulp = grain(X, Y, 901);

      // Growth rings split into finer strands and drift across strokes.
      const bend = Y + X * 0.073 + 32 * paperNoise(X / 212, Y / 153, 47)
        + 3.8 * paperNoise(X / 53, Y / 32, 125);
      const clump = paperNoise((X + 5 * patch) / 12.4, bend / 4.8, 215);
      const dry = 0.52 * pressure + 0.32 * patch + 0.16 * clump;
      const growth = paperNoise(X / 91, bend / 6.1, 58);
      const vein = paperNoise(X / 37, (bend + 2.1 * growth) / 1.58, 86);
      const pore = paperNoise(X / 5.3, bend / 1.28, 35);
      const split = unit((vein - 0.61) * 3.4) * unit((growth + dry - 0.88) * 2.8);
      const ridge = 0.17 * split + 0.26 * (pore - 0.5) + 0.19 * (growth - 0.5)
        + 0.22 * (vein - 0.5);
      const tooth = (0.45 * (pulp - 0.5) + ridge) * strength;
      const edge = unit(contrast(l, i, w, 1) / 126);
      const gap = (dry - 0.5) * 0.86 + tooth + 0.13 * edge - load * 0.21;
      const loss = unit((gap - 0.15) * 3.75);
      const black = unit((68 - l[i]) / 42);
      const contact = unit(0.947 + 0.098 * load - 0.186 * dry - 0.34 * tooth
        + 0.055 * black - (0.7 - 0.29 * black) * loss);

      // Rich deposits darken midtones. Preserve the paper in highlights
      // and the carbon black of the key. Pick up ink at rough colour joins.
      const dark = Math.min(l[i - 1], l[i + 1], l[i - w], l[i + w]);
      const bite = edge * unit((l[i] - dark) / 154) * (0.12 + 0.27 * load);
      const deposit = 0.41 * (dry - 0.5) + strength * (0.115 * (clump - 0.5)
        + 0.31 * ridge + 0.116 * (pulp - 0.5));
      const depth = (1 - unit(l[i] / 255)) * (1 - black);
      const density = (0.98 - load * 0.113 + deposit * depth * 1.65) * (1 - bite);
      const transfer = density + 0.11 * unit((l[i] - 186) / 65);
      for (let c = 0; c < 3; c++) out[j + c] = p[k + c] * transfer;
      out[j + 3] = Math.max(1, p[k + 3] * contact);
    }
  }
}
