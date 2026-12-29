import { contrast, grain, light, paperNoise, unit } from './fields.js';

// Grain belongs to the plank, not the petal. Bend the growth lines over
// broad changes in the wood and break them locally along shorter fibres.
function contactAt(x, y, strength, load, edge) {
  const pressure = paperNoise(x / 107, y / 83, 13);
  const patch = paperNoise(x / 29, y / 23, 51);
  const dry = 0.65 * pressure + 0.35 * patch;
  const bend = y + x * 0.073 + 32 * paperNoise(x / 212, y / 153, 47)
    + 3.8 * paperNoise(x / 53, y / 32, 125);
  const growth = paperNoise(x / 91, bend / 6.1, 58);
  const vein = paperNoise(x / 37, (bend + 2.1 * growth) / 1.58, 86);
  const pore = paperNoise(x / 5.3, bend / 1.28, 35);
  const pulp = grain(x, y, 901);
  // Long splits collect in dry patches. Damp areas print nearly solid
  // except where a coarse paper fibre catches on the edge of the block.
  const split = unit((vein - 0.61) * 3.4) * unit((growth + dry - 0.88) * 2.8);
  const ridge = 0.23 * split + 0.26 * (pore - 0.5) + 0.19 * (growth - 0.5)
    + 0.14 * (vein - 0.5);
  const tooth = (0.4 * (pulp - 0.5) + ridge) * strength;
  const gap = (dry - 0.5) * 0.83 + tooth + 0.14 * edge - load * 0.25;
  const loss = unit((gap - 0.19) * 3.45);
  return unit(0.981 + 0.089 * load - 0.178 * dry - 0.34 * tooth - 0.71 * loss);
}

export function woodblock(p, out, w, h, pad, x0, y0, { carving = 100, ink = 100 } = {}) {
  const l = light(p), load = ink / 100, strength = carving / 100;
  for (let y = pad; y < h - pad; y++) {
    let i = y * w + pad, j = 4 * (y - pad) * (w - 2 * pad);
    for (let x = pad; x < w - pad; x++, i++, j += 4) {
      const k = i * 4;
      if (!p[k + 3]) continue;
      const X = x + x0 - pad, Y = y + y0 - pad;
      const edge = unit(contrast(l, i, w, 1) / 126);
      const contact = contactAt(X, Y, strength, load, edge);
      // Ink squeezes into the lighter side of a join. A rough key edge
      // should not produce a generic black halo around pale petals.
      const dark = Math.min(l[i - 1], l[i + 1], l[i - w], l[i + w]);
      const bite = edge * unit((l[i] - dark) / 154) * (0.12 + 0.27 * load);
      const density = (1.015 - load * 0.085 + 0.29 * (1 - contact)) * (1 - bite);
      for (let c = 0; c < 3; c++) out[j + c] = p[k + c] * density;
      out[j + 3] = Math.max(1, p[k + 3] * contact);
    }
  }
}
