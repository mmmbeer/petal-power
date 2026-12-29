import { clamp, dist, randomSource } from '../core/math.js';
import { paperNoise as noise } from '../media/fields.js';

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
  const liftOff = new Float32Array(n),
    front = new Float32Array(n),
    water = new Float32Array(n),
    mobile = new Float32Array(n * 3);
  const phase = r() * 6.283185,
    bead = 0.36 + 0.56 * r(),
    lane = r() * 1.46 - 0.73;
  const radius = (0.102 + 0.176 * level) * (0.69 + 0.55 * r()),
    spread = (0.31 + 0.49 * level) * (0.65 + 0.67 * r());
  const charge = 0.48 + 0.52 * r(),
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
      // Uneven moisture along a pull. Break the edge of a late charge of
      // water into lobes, with smaller intrusions between the brush hairs.
      const lift = (u - bead + .077*warp) / radius;
      const across = (v - lane + .21*band) / spread + tilt * lift;
      const d = lift*lift + across*across + warp*1.19 + tip*.49 + bristles*.18;
      const pool = charge * clamp(1.49-d);
      const wetEdge = charge * clamp(1-Math.abs(d-1.24)*2.58) * clamp(.77+band+.65*warp);
      // A second, oblique drying line marks the limit of a partial glaze.
      const stop = u-.53-.23*Math.cos(phase+v*2.3)-.13*warp-.072*tip;
      const glaze = clamp(.5-stop*14);
      const drying = clamp(1-Math.abs(stop)*31)*clamp(.5+band+.86*warp);
      const reserve = clamp((.53*pool-.61*band-.22*warp+.06)*level*2.16)*clamp(u*4);
      liftOff[i] = reserve * (center ? .12 : .225);
      front[i] = pooling * level * (1.06*wetEdge+.59*drying);
      const contact = clamp(alpha * 1.48);
      mask[i] = contact;
      flowX[i] = dx;
      flowY[i] = dy;
      water[i] = level * contact * (0.74 + 0.3 * u + 0.44 * band + 0.13 * bristles + pool * 0.94);
      const load =
        contact *
        clamp(
          1.31 - .4*level - .26*u + .21*glaze + .68*band + .39*warp +
            .13*tip*grain + .39*bristles*(1-level)*grain - .74*pool*level +
            .19*Math.sin(phase + v*3.2 + u*2),
          .07,
          1.94,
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
    liftOff,
    front,
  };
}

const amount = (o) => clamp((o.water ?? 58) / 100);

export { amount, load };
