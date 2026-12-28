import { leadDepth, solder } from './lead.js';
import { paperNoise, unit } from './fields.js';

// Recognize the neutral came ink, separately from dark jewel-coloured glass.
// Include the outer edge of small details such as stamens and stalks.
function metalField(p, w, h) {
  const mask = new Float32Array(w * h);
  for (let i = w + 1; i < mask.length - w - 1; i++) {
    const k = i * 4;
    if (!p[k + 3]) continue;
    const match = Math.abs(p[k] - 18) + Math.abs(p[k + 1] - 24) + Math.abs(p[k + 2] - 33);
    const rim = unit(
      (p[k + 3] - Math.min(p[k - 1], p[k + 7], p[k + 3 - w * 4], p[k + 3 + w * 4])) / 185,
    );
    mask[i] = Math.max(rim, unit(1 - match / 43));
  }
  return mask;
}

// Distort continuous veins of pale opal with two scales of rolled glass.
// The field stays fixed as a colour gradient crosses the piece.
function opal(x, y) {
  const u = x + 0.37 * y,
    v = y - 0.37 * x;
  const tide = paperNoise(u / 114, v / 138, 31);
  const x1 = u + 67 * paperNoise(u / 104, v / 79, 24);
  const y1 = v + 126 * tide + 15 * paperNoise(u / 34, v / 29, 52);
  const stream = paperNoise(x1 / 96, y1 / 29, 25);
  const ripple = paperNoise((x1 + y1 * 0.43) / 20, y1 / 13, 90);
  const thread = unit(1 - Math.abs(stream + 0.084 * ripple - 0.61) * 22);
  return 0.46 * (tide - 0.5) + 0.39 * (stream - 0.5) + 0.16 * (ripple - 0.5) + 0.12 * thread;
}

// Light reflected at the boundary of a rolled pane is strongest along
// the bevel. Sample across each seam at two scales to round the solder.
export function glass(p, out, w, h, pad, x0, y0, { leading = 100, glow = 100, angle = 45 } = {}) {
  const mask = metalField(p, w, h);
  const depth = leadDepth(mask, w, h);
  const lx = Math.cos((angle * Math.PI) / 180),
    ly = Math.sin((angle * Math.PI) / 180);
  const power = glow * 0.01;
  for (let y = pad; y < h - pad; y++) {
    let i = y * w + pad,
      j = 4 * (y - pad) * (w - 2 * pad);
    for (let x = pad; x < w - pad; x++, i++, j += 4) {
      const k = i * 4;
      if (!p[k + 3]) continue;
      const X = x + x0 - pad,
        Y = y + y0 - pad;

      const shoulder = lx * (mask[i + 4] - mask[i - 4]) + ly * (mask[i + 4 * w] - mask[i - 4 * w]);
      const close = Math.max(mask[i + 1], mask[i - 1], mask[i + w], mask[i - w]);
      const near = Math.max(mask[i + 3], mask[i - 3], mask[i + 3 * w], mask[i - 3 * w]);
      const metal = unit(mask[i] * 1.11);
      const shine = metal ? solder(depth, i, w, X, Y, lx, ly) : 0;
      if (metal === 1) {
        out[j] = shine * 0.94;
        out[j + 1] = shine;
        out[j + 2] = shine * 1.07 + 2;
        out[j + 3] = p[k + 3];
        continue;
      }
      // The raised metal blocks light on the far side of each seam.
      const dx = Math.round(6 * lx),
        dy = Math.round(6 * ly) * w;
      const shadow = 0.36 * mask[i - dx - dy] + 0.15 * mask[i - 2 * (dx + dy)];
      const texture = opal(X, Y);
      const fire = unit(0.5 + texture * 1.8);
      const bevel = unit(shoulder) * near * (1 - close);
      const glint = power * (bevel * (69 + 74 * fire) + unit(texture * 5 - 0.7) ** 2 * 96);
      const light =
        (0.53 + 0.52 * power) *
        (1 + 0.83 * texture) *
        (1 - 0.58 * close - 0.12 * near) *
        (1 - shadow);
      for (let ch = 0; ch < 3; ch++) {
        const tint = p[k + ch] / 255;
        const change =
          Math.max(
            Math.abs(p[k + ch] - p[k + 4 + ch]) * p[k + 7],
            Math.abs(p[k + ch] - p[k - 4 + ch]) * p[k - 1],
          ) / 65025;
        const transmitted = 255 * light * tint ** (1.25 - 0.36 * fire) + glint;
        out[j + ch] =
          transmitted * (1 - metal) * (1 - (0.11 * change * leading) / 100) +
          metal * (shine + ch * 3);
      }
      out[j + 3] = p[k + 3];
    }
  }
}
