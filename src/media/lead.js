import { grain, paperNoise, unit } from './fields.js';

// Distance to the edge of the lead strip. Use subpixel coverage at the
// boundary and cap the distance so only the padded tile is required.
export function leadDepth(mask, w, h) {
  const d = new Float32Array(mask.length);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] > 0.94 ? 12 : mask[i];
  for (let i = w + 1; i < d.length - w - 1; i++) {
    if (d[i] > 1)
      d[i] = Math.min(d[i], 1 + d[i - 1], 1 + d[i - w], 1.414 + d[i - w - 1], 1.414 + d[i - w + 1]);
  }
  for (let i = d.length - w - 2; i > w; i--) {
    if (d[i] > 1)
      d[i] = Math.min(d[i], 1 + d[i + 1], 1 + d[i + w], 1.414 + d[i + w + 1], 1.414 + d[i + w - 1]);
  }
  return d;
}

// Blackened solder has dark feet, rounded shoulders and a narrow band of
// reflected light. Modulate it along the ridge to suggest a hand-soldered bead.
export function solder(d, i, w, x, y, lx, ly) {
  const depth = d[i];
  const nx = d[i + 1] - d[i - 1] + 0.48 * (d[i + 2] - d[i - 2]);
  const ny = d[i + w] - d[i - w] + 0.48 * (d[i + 2 * w] - d[i - 2 * w]);
  const len = Math.sqrt(nx * nx + ny * ny);
  const facing = (lx * nx + ly * ny) / Math.max(1.55, len);
  const flow = paperNoise(x / 27, y / 27, 112);
  const bump = paperNoise(x / 7, y / 7, 953);
  const crown = unit(depth * 0.4);
  const across = unit(len * 0.29);
  const light = unit(0.23 + 0.77 * facing);
  const line = depth - (2.85 + 1.24 * (flow - 0.5) + 0.52 * (bump - 0.5));
  const gleam = Math.exp(-0.77 * line * line) * light ** 1.4 * (87 + 134 * flow);
  const satin = light * (43 + 24 * bump) * Math.exp(-0.14 * (depth - 3) ** 2);
  const bounce = unit(-facing) * Math.exp(-1.9 * (depth - 1.65) ** 2) * 54;
  const join = (1 - across) * unit(0.83 - depth * 0.078) * 23;
  const polish = grain(x, y, 26) * 4 + flow * 4;
  return 3 + polish + 9 * crown + join + gleam + satin + bounce;
}
