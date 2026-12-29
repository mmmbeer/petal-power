// Each face is visited once per step. Flux sent across a face is
// subtracted from the donor and added to the receiver before drying.
import { clamp } from '../core/math.js';

function settle(fields, w, h, steps, paperBleed = 100) {
  // On less absorbent paper pigment stays closer to the loaded brush.
  // Extra wicking above 100% happens on the sheet after the washes meet.
  const mobility = clamp(paperBleed / 100);
  const { mask, flowX, flowY, water, mobile, front } = fields;
  const n = w * h,
    delta = new Float32Array(n * 3),
    stain = new Float32Array(n * 3),
    change = new Float32Array(n);
  function exchange(i, j, velocity) {
    if (!mask[j]) return;
    const a = water[i],
      b = water[j],
      wet = Math.min(1, (a + b) * 0.5);
    // A wetter patch pushes mobile color toward a drying front. Once
    // deposited there it no longer travels back with the receding water.
    const pull = clamp(front[j]-front[i],-1,1);
    const transfer = (a-b)*.19 + wet*(velocity*.058+pull*.13);
    const flux = Math.max(-b * 0.18, Math.min(a * 0.18, transfer));
    change[i] -= flux;
    change[j] += flux;
    const diffuse = 0.061 * wet;
    const out = diffuse + Math.max(0, flux) / (a + 0.065),
      back = diffuse + Math.max(0, -flux) / (b + 0.065);
    for (let c = 0; c < 3; c++) {
      const from = i * 3 + c,
        to = j * 3 + c,
        quantity = mobility * (out * mobile[from] - back * mobile[to]);
      delta[from] -= quantity;
      delta[to] += quantity;
    }
  }
  for (let step = 0; step < steps; step++) {
    change.fill(0);
    delta.fill(0);
    for (let i = 0; i < n; i++)
      if (mask[i]) {
        if (i % w < w - 1) exchange(i, i + 1, flowX[i]);
        if (i + w < n) exchange(i, i + w, flowY[i]);
      }
    for (let i = 0; i < n; i++)
      if (mask[i]) {
        const rim =
          i < w || i >= n - w || i % w === 0 || i % w === w - 1
            ? 1
            : 1 - Math.min(mask[i - 1], mask[i + 1], mask[i - w], mask[i + w]);
        const moisture = (water[i] = Math.max(
          0,
          water[i] + change[i] - 0.058 - 0.34 * rim - 0.32 * front[i],
        ));
        const deposit =
          step === steps - 1
            ? 1
            : clamp(0.066 + 0.34 * rim + 0.52 * front[i] + 0.33 * (1 - Math.min(1, moisture * 1.6)));
        for (let c = i * 3; c < i * 3 + 3; c++) {
          const ink = mobile[c] + delta[c];
          stain[c] += ink * deposit;
          mobile[c] = ink * (1 - deposit);
        }
      }
  }
  return stain;
}

export { settle };
