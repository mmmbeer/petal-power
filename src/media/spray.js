import { defaultValue } from './options.js';
import { grain, paperNoise, unit } from './fields.js';

// Three box convolutions approximate a normal nozzle profile. Keep integer
// sums and round after each pass so a cropped repaint reproduces every dot.
function blur(a, b, w, h, r) {
  const d = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let k = y * w,
      sum = 0;
    for (let i = 0; i < d; i++) sum += a[k + i];
    for (let x = r; x < w - r; x++) {
      b[k + x] = Math.round(sum / d);
      if (x + 1 < w - r) sum += a[k + x + r + 1] - a[k + x - r];
    }
  }
  for (let x = r; x < w - r; x++) {
    let sum = 0;
    for (let i = 0; i < d; i++) sum += b[x + i * w];
    for (let y = r; y < h - r; y++) {
      const k = x + y * w;
      a[k] = Math.round(sum / d);
      if (y + 1 < h - r) sum += b[k + (r + 1) * w] - b[k - r * w];
    }
  }
}

function plume(p, w, h, r) {
  const a = new Uint16Array(w * h),
    b = new Uint16Array(w * h);
  const fields = [];
  for (let c = 3; c >= 0; c--) {
    for (let i = 0; i < a.length; i++) a[i] = (c === 3 ? 255 : p[4 * i + c]) * p[4 * i + 3];
    for (let n = 0; n < 3; n++) blur(a, b, w, h, r);
    fields[c] = a.slice();
  }
  return fields;
}

// Occasional heavy drops have a coherent circular footprint. Cell centres
// stay far enough from cell edges to include each drop's antialiased fringe.
function bead(x, y, s, seed, density) {
  const a = Math.floor(x / s),
    b = Math.floor(y / s);
  if (grain(a, b, seed) > density) return 0;
  const dx = x - s * (a + 0.29 + 0.42 * grain(a, b, seed + 1));
  const dy = y - s * (b + 0.29 + 0.42 * grain(a, b, seed + 2));
  return unit(s * (0.068 + 0.17 * grain(a, b, seed + 3)) + 0.52 - Math.sqrt(dx * dx + dy * dy));
}

export function spray(
  p,
  out,
  w,
  h,
  pad,
  x0,
  y0,
  { mist = 100, spatter = 100, graffiti = 100, overpaint = defaultValue('overpaint') } = {},
) {
  const style = graffiti / 100;
  // Retain the original turquoise's green variation on older drawings.
  // Custom hues vary in brightness so neutral choices stay neutral.
  const custom = overpaint === defaultValue('overpaint') ? null
    : [1, 3, 5].map(i => parseInt(overpaint.slice(i, i + 2), 16));
  const radius = Math.round(mist * 0.065);
  const fields = plume(p, w, h, Math.max(1, radius));
  const flecks = spatter * 0.01;
  for (let y = pad; y < h - pad; y++) {
    let i = y * w + pad,
      j = 4 * (y - pad) * (w - 2 * pad);
    for (let x = pad; x < w - pad; x++, i++, j += 4) {
      const k = i * 4,
        alpha = p[k + 3],
        mass = fields[3][i];
      if (!alpha && (!radius || !mass)) continue;
      const X = x + x0 - pad,
        Y = y + y0 - pad;
      const density = mass / 65025;
      const mistLoad = 1 - Math.exp(-2.15 * density);
      const dot = grain(X, Y, 799);
      const spray = unit((mistLoad * 0.47 - dot) * 13);
      const coarse = flecks ? Math.max(bead(X, Y, 6, 308, 0.25), bead(X, Y, 14, 374, 0.11)) : 0;
      const impact = unit(flecks * (0.73 * spray + coarse) * unit(24 * mistLoad));
      const blend = alpha
        ? (1 - 0.72 * unit(style)) * unit(0.04 + 0.0012 * mist + 0.61 * impact) * unit(4 * density)
        : 1;

      const plumeEdge = unit(1.4 - density * 1.34);
      const breakup = paperNoise(X / 42, Y / 48, 74);
      const lightDrop = bead(X, Y, 10, 498, 0.05) + bead(X, Y, 21, 87, 0.022);
      const darkDrop = bead(X, Y, 16, 185, 0.032);
      const scatter = grain(X, Y, 784) - 0.5;
      const dust = unit(flecks * (0.16 + breakup * 0.73));
      const fleck = unit((0.095 - dot) * 11);
      const variation =
        1 + dust * (scatter * 0.245 - 0.3 * coarse - 0.12 * spray - 0.38 * darkDrop);
      const pale = unit(dust * (1.28 * lightDrop + 0.46 * fleck));
      const mean = (p[k] + p[k + 1] + p[k + 2]) / 3;
      // A fluorescent outer keyline sits beyond the dark fat-cap edge.
      const aura = unit(3.6 * flecks) * unit(style) * unit(mist * 0.016);
      const band = alpha
        ? 0
        : unit((density - 0.018) * 12) *
          unit((0.44 - density) * 16) *
          aura *
          unit(0.11 + breakup * 1.55 + scatter * 0.48);
      for (let c = 0; c < 3; c++) {
        const carried = (fields[c][i] * 255) / (mass || 1);
        const wet = (p[k + c] + blend * (carried - p[k + c])) * variation;
        const tone = wet + (wet - mean) * style * 0.39 + (wet - 128) * style * 0.155;
        const halo = custom
          ? Math.min(255, custom[c] * (0.84 + breakup * 0.32))
          : c === 0 ? 24 : c === 1 ? 194 + breakup * 78 : 237;
        out[j + c] = alpha
          ? tone + (255 - tone) * pale
          : carried * (1 - dust * 0.3) * (1 - band) + halo * band;
      }
      if (alpha) {
        const coat = 1 - 0.0039 * mist * plumeEdge * (1 - 0.85 * unit(style));
        out[j + 3] = Math.max(1, alpha * unit(coat + 0.28 * impact - 0.035 * dust * (1 - dot)));
      } else {
        const bloom = unit((breakup - 0.38) * 2.45);
        const drop = bead(X, Y, 19, 577, 0.18) * unit(84 * mistLoad);
        out[j + 3] =
          255 *
          unit(
            band * 0.9 + 0.39 * mistLoad + impact * (1 - 0.23 * mistLoad) + drop * bloom * flecks,
          );
      }
    }
  }
}
