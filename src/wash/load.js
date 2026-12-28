import { clamp, dist, randomSource } from '../core/math.js';

function noise(x, y, seed) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  function h(a, b) {
    let k = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + seed) | 0;
    k = Math.imul(k ^ (k >>> 13), 1274126177);
    return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
  }
  return (
    (1 - v) * (h(i, j) * (1 - u) + h(i + 1, j) * u) + v * (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u)
  );
}
// Tabulate the curved spine and its local tangent. Inverse projection
// uses the cross-sections of the actual blade, including S-shaped bends.
function frame(g) {
  const [x, y] = g.origin,
    L = g.len || 1,
    dx = (g.tip[0] - x) / L,
    dy = (g.tip[1] - y) / L;
  const rows = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64,
      p = g.pt(t, 0),
      a = g.pt(Math.max(0, t - 0.018), 0),
      b = g.pt(Math.min(1, t + 0.018), 0);
    const length = dist(a, b) || 1;
    rows.push([
      (p[1] - y) * dx - (p[0] - x) * dy,
      Math.max(1, dist(g.pt(t, -1), g.pt(t, 1)) * 0.5),
      (b[0] - a[0]) / length,
      (b[1] - a[1]) / length,
    ]);
  }
  return {
    x,
    y,
    L,
    dx,
    dy,
    rows,
  };
}
// Compute the initial water and pigment loads in brush coordinates.
// Water runs farther down a curved passage than across it. Local excess
// water pushes suspended pigment into the surrounding damp wash.
function load(p, w, h, o, g, left, top, sx, sy) {
  const n = w * h,
    seed = o.variation ? o.seed : 632,
    r = randomSource(seed ^ 0x4305);
  const grain = (o.granulation ?? 100) / 100;
  const pooling = (o.pooling ?? 100) / 100;
  const level = amount(o),
    center = !g,
    frames = center ? [] : (g.parts ? [g.shaft || g, ...g.parts] : [g]).map(frame);
  const mask = new Float32Array(n),
    flowX = new Float32Array(n),
    flowY = new Float32Array(n);
  const front = new Float32Array(n),
    water = new Float32Array(n),
    mobile = new Float32Array(n * 3);
  const phase = r() * 6.283185,
    bead = 0.42 + 0.41 * r(),
    lane = r() * 1.05 - 0.53;
  const radius = (0.087 + 0.112 * level) * (0.69 + 0.55 * r()),
    spread = (0.26 + 0.33 * level) * (0.65 + 0.67 * r());
  const charge = 0.32 + 0.68 * r(),
    tilt = (r() - 0.5) * 0.94;
  const [cx, cy] = o.points[0],
    angle = o.angle ?? -Math.PI / 2;
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i++) {
      const alpha = p[i * 4 + 3] / 255;
      if (alpha < 0.045) continue;
      const x = left + (k + 0.5) * sx,
        y = top + (j + 0.5) * sy;
      let u = 0,
        v = 0,
        dx = 0,
        dy = 0;
      if (center) {
        const length = Math.hypot(x - cx, y - cy) || 1;
        // Use continuous local axes on disks. A polar angle would leave a
        // seam at the wraparound point. Transport still radiates outward.
        u = 0.5 + ((x - cx) * Math.cos(angle) + (y - cy) * Math.sin(angle)) / (2 * o.radius);
        v = ((y - cy) * Math.cos(angle) - (x - cx) * Math.sin(angle)) / o.radius;
        dx = (x - cx) / length;
        dy = (y - cy) / length;
      } else {
        let best = Infinity;
        for (const f of frames) {
          const X = x - f.x,
            Y = y - f.y,
            t = (X * f.dx + Y * f.dy) / f.L;
          const index = clamp(t) * 64,
            m = Math.min(63, index | 0),
            a = f.rows[m],
            b = f.rows[m + 1],
            s = index - m;
          const side =
            (Y * f.dx - X * f.dy - a[0] - (b[0] - a[0]) * s) / Math.max(1, a[1] + (b[1] - a[1]) * s);
          const score = Math.abs(side) + Math.abs(t - clamp(t)) * 8;
          if (score >= best) continue;
          best = score;
          u = clamp(t);
          v = clamp(side, -1.2, 1.2);
          dx = a[2] + (b[2] - a[2]) * s;
          dy = a[3] + (b[3] - a[3]) * s;
        }
      }
      const warp = noise(u * 7, v * 4, seed ^ 654) - 0.5;
      const tip = noise(u * 26, v * 10, seed ^ 405) - 0.5;
      const bristles = noise(u * 2.7, (v + 0.055 * warp) * 13, seed ^ 132) - 0.5;
      const band = noise(u * 2.9, v * 3.4, seed ^ 93) - 0.5;
      const lift = (u - bead) / radius,
        across = (v - lane) / spread + tilt * lift;
      const distance = lift * lift + across * across + warp * 0.92 + bristles * 0.17 + tip * 0.4;
      const pool = charge * clamp(2.3 - distance * 2.2);
      // A late charge of clear water on damp paint. The edge of the
      // advancing bead catches pigment as it encounters drier fibers.
      const wetEdge =
        charge * clamp(1 - Math.abs(distance - 1.19) * 2.8) * clamp(0.69 + band * 1.4 + warp * 0.67);
      const drying = clamp(1 - Math.abs(band + 0.49 * warp + 0.23 * tip - 0.135) * 9);
      front[i] = pooling * level * (0.62 * wetEdge + 0.29 * drying);
      const contact = clamp(alpha * 1.48);
      mask[i] = contact;
      flowX[i] = dx;
      flowY[i] = dy;
      water[i] = level * contact * (0.74 + 0.3 * u + 0.44 * band + 0.13 * bristles + pool * 0.94);
      const load =
        contact *
        clamp(
          1.39 -
            0.43 * level -
            0.26 * u +
            0.42 * band +
            0.21 * warp +
            0.18 * tip * grain +
            0.44 * bristles * (1 - level) * grain -
            0.41 * pool * level +
            0.1 * Math.sin(phase + v * 4 + u * 2),
          0.23,
          1.68,
        );
      // Work in optical density, so transport of different pigments mixes
      // their absorptions. Leave the original alpha mask at full resolution.
      for (let c = 0; c < 3; c++) mobile[3 * i + c] = -Math.log((p[4 * i + c] + 5) / 260) * load;
    }
  return {
    mask,
    flowX,
    flowY,
    water,
    mobile,
    front,
  };
}

const amount = (o) => clamp((o.water ?? 58) / 100);

export { amount, load };
