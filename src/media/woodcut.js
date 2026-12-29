import { grainSampler } from './wood-grain.js';
import { contrast, grain, light, paperNoise, unit } from './fields.js';

// A rubbed impression has two distinct sources of variation. The pigment
// left on the block varies in density, even where it contacts every fibre.
// Where pressure falls off the surface of the paper also shows through.
export function woodblock(p, out, w, h, pad, x0, y0, options = {}) {
  const { carving = 100, ink = 100 } = options;
  const woodGrain = grainSampler(options);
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

      const dry = 0.6 * pressure + 0.4 * patch;
      const ridge = strength ? woodGrain(X, Y) : 0;
      const tooth = (0.25 * (pulp - 0.5) + ridge) * strength;
      const edge = unit(contrast(l, i, w, 1) / 126);
      // Limit dropouts on deep cuts. The key block holds more ink than the colour plates.
      const relief = tooth / (1 + 0.38 * Math.abs(tooth));
      const gap = (dry - 0.5) * 0.86 + relief + 0.13 * edge - load * 0.21;
      const loss = unit((gap - 0.15) * 3.75);
      const black = unit((68 - l[i]) / 42);
      const contact = unit(0.947 + 0.098 * load - 0.186 * dry - 0.37 * relief * (1 - 0.52 * black)
        + 0.055 * black - (0.65 - 0.44 * black) * loss);

      // Rich deposits darken midtones. Preserve the paper in highlights
      // and the carbon black of the key. Pick up ink at rough colour joins.
      const dark = Math.min(l[i - 1], l[i + 1], l[i - w], l[i + w]);
      const bite = edge * unit((l[i] - dark) / 154) * (0.12 + 0.27 * load);
      const deposit = 0.33 * (dry - 0.5) + strength * (0.42 * ridge + 0.085 * (pulp - 0.5));
      const depth = (1 - unit(l[i] / 255)) * (1 - black);
      const density = (0.98 - load * 0.113 + deposit * depth * 1.65) * (1 - bite);
      const transfer = density + 0.11 * unit((l[i] - 186) / 65);
      for (let c = 0; c < 3; c++) out[j + c] = p[k + c] * transfer;
      out[j + 3] = Math.max(1, p[k + 3] * contact);
    }
  }
}
