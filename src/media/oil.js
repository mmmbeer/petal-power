import { box, grain, integrate, light, paperNoise } from './fields.js';

function oil(p, out, w, h, pad, x0, y0, { relief: depth = 100, gloss = 100, angle = 45 } = {}) {
  const lx = Math.cos(angle * Math.PI / 180), ly = Math.sin(angle * Math.PI / 180);
  const l = light(p),
    n = l.length;
  const xx = new Float64Array(n),
    xy = new Float64Array(n),
    yy = new Float64Array(n);
  const dx = new Float32Array(n),
    dy = new Float32Array(n),
    relief = new Float32Array(n);
  const fleck = new Float32Array(n);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = Math.round(
        2 * (l[i + 1] - l[i - 1]) + l[i - w + 1] - l[i - w - 1] + l[i + w + 1] - l[i + w - 1],
      );
      const gy = Math.round(
        2 * (l[i + w] - l[i - w]) + l[i + w + 1] - l[i - w + 1] + l[i + w - 1] - l[i - w - 1],
      );
      xx[i] = gx * gx;
      xy[i] = gx * gy;
      yy[i] = gy * gy;
      const X = x + x0 - pad,
        Y = y + y0 - pad;
      fleck[i] = .32 * (paperNoise(X / 2.4, Y / 2.4, 174) - .5)
        + .35 * (paperNoise(X / 5.4, Y / 5.4, 922) - .5) + .065 * (grain(X, Y, 341) - .5);
    }
  for (const field of [xx, xy, yy]) integrate(field, w);
  // Principal axes of a local structure tensor. Blend in a gentle curving
  // direction only in flat regions where the local signal has no orientation.
  for (let y = 6; y < h - 6; y++)
    for (let x = 6; x < w - 6; x++) {
      const i = y * w + x,
        end = i + 4 * w + 4;
      const a = box(xx, end, 9, 9 * w) - box(yy, end, 9, 9 * w),
        b = 2 * box(xy, end, 9, 9 * w);
      const bias = paperNoise((x + x0 - pad) / 68, (y + y0 - pad) / 68, 87);
      const theta = 0.5 * Math.atan2(-b - 1400, -a + 4700 * (bias - 0.5));
      dx[i] = Math.cos(theta);
      dy[i] = Math.sin(theta);
    }
  const width = w - 2 * pad;
  for (let y = pad - 1; y <= h - pad; y++)
    for (let x = pad - 1; x <= w - pad; x++) {
      const i = y * w + x,
        k = i * 4;
      if (!p[k + 3]) continue;
      // Integrate pigment and bristle height along both halves of the same
      // streamline. Reject samples across a boundary or off the painted area.
      let R = 2 * p[k],
        G = 2 * p[k + 1],
        B = 2 * p[k + 2],
        z = 2 * fleck[i],
        weight = 2;
      for (let sign = -1; sign <= 1; sign += 2) {
        // Advance relative to the pixel. Absolute floating-point accumulation
        // would round half-pixel samples differently on adjacent tiles.
        let u = 0,
          v = 0,
          vx = dx[i] * sign,
          vy = dy[i] * sign;
        for (let step = 1; step <= 6; step++) {
          u += vx * 1.3;
          v += vy * 1.3;
          const t = i + Math.round(v) * w + Math.round(u),
            s = t * 4;
          if (!p[s + 3]) break;
          // A yellow and a green can have equal luminance. Reject a
          // different pigment even when its brightness happens to match.
          const delta = ((p[s]-p[k])**2 + (p[s+1]-p[k+1])**2 + (p[s+2]-p[k+2])**2) / 4900;
          if (delta > 3.5) break;
          const f = ((1 - step * 0.13) * p[s + 3]) / 255 / (1 + delta);
          R += p[s] * f;
          G += p[s + 1] * f;
          B += p[s + 2] * f;
          z += fleck[t] * f;
          weight += f;
          const dir = dx[t] * vx + dy[t] * vy < 0 ? -1 : 1;
          vx = dx[t] * dir;
          vy = dy[t] * dir;
        }
      }
      R /= weight;
      G /= weight;
      B /= weight;
      z /= weight;
      // Local contrast across, rather than along, the pull measures
      // strands laid over the underpainting. Crown the brighter deposits.
      const normal = Math.round(dx[i]*2)*w - Math.round(dy[i]*2);
      const ridge = (2*l[i] - l[i-normal] - l[i+normal]) / 255;
      // Short steep ridges on top of a wider bead of wet paint.
      const shoulder = (2*l[i]-l[i-2*normal]-l[i+2*normal])/510;
      const body = .31 + .57*z + (R+G+B)/1510
        + .49*Math.max(-.3, Math.min(.42, ridge)) + .48*Math.max(-.24,shoulder);
      relief[i] = depth / 100 * Math.max(.06, body) * p[k+3]/255;
      if (x < pad || x >= w - pad || y < pad || y >= h - pad) continue;
      const j = 4 * ((y - pad) * width + x - pad);
      out[j] = R;
      out[j + 1] = G;
      out[j + 2] = B;
      out[j + 3] = p[k + 3];
    }
  // Directional light on the paint surface, including a narrow specular lobe.
  for (let y = pad; y < h - pad; y++)
    for (let x = pad; x < w - pad; x++) {
      const i = y * w + x,
        j = 4 * ((y - pad) * width + x - pad);
      if (!out[j + 3]) continue;
      const u = relief[i + 1] - relief[i - 1],
        v = relief[i + w] - relief[i - w];
      const inv = 1 / Math.sqrt(1 + u * u + v * v);
      const d = lx * u + ly * v,
        light = (1 + 0.92 * d) * inv;
      const shine = (gloss / 100) * 86 * Math.max(0, (.922 + .387 * d) * inv) ** 48;
      for (let c = 0; c < 3; c++) out[j + c] = out[j + c] * (0.29 + 0.70 * light) + shine;
    }
}

export { oil };
