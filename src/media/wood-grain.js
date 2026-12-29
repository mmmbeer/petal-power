import { defaultValue, minValue, maxValue } from './options.js';
import { clamp } from '../core/math.js';
import { grain, paperNoise, unit } from './fields.js';

// Sample the board in reverse so positive angles turn clockwise on screen.
// Every tile pivots around the same point on the 1800 px drawing.
export function grainSampler({
  grainAngle = defaultValue('grainAngle'), grainScale = defaultValue('grainScale'),
} = {}) {
  if (grainAngle === 0 && grainScale === 100) return woodGrain;
  const center = 900;
  const radians = grainAngle * Math.PI / 180;
  const zoom = clamp(grainScale, minValue('grainScale'), maxValue('grainScale')) / 100;
  const c = Math.cos(radians) / zoom, s = Math.sin(radians) / zoom;
  return (x, y) => {
    const dx = x - center, dy = y - center;
    return woodGrain(center + c * dx + s * dy, center - s * dx + c * dy);
  };
}

// An oblique slice past a branch reveals a few nested arches. Limit the
// deflection to a tapered oval. Both the offset and its slope vanish at
// the rim so the surrounding grain flows through without a seam.
function knotDeflection(x, y) {
  const row = Math.floor(y / 460);
  const along = x + 317 * (row & 1);
  const col = Math.floor(along / 640);
  const seed = grain(col, row, 378);
  if (seed < 0.25) return 0;
  const center = 262 + 116 * grain(col, row, 961);
  const u = (along - col * 640 - center) / (155 + 105 * seed);
  const v = (y - row * 460 - 137 - 180 * grain(col, row, 573)) / (79 + 42 * seed);
  const falloff = Math.max(0, 1 - u * u - v * v);
  return (seed < 0.61 ? -1 : 1) * (64 + 40 * seed) * falloff * falloff * falloff;
}

// Follow a single board across the whole print. Fine fibres share the
// annual rings' curvature but break up at shorter intervals along the grain.
function woodGrain(x, y) {
  const sweep = y + x * 0.085 + 62 * paperNoise(x / 238, y / 177, 47)
    + 9 * paperNoise(x / 88, y / 67, 125);
  const cut = sweep + knotDeflection(x, sweep);
  const band = cut + 13 * paperNoise(x / 176, cut / 21, 58)
    + 2.35 * paperNoise(x / 38, cut / 12, 83);
  const phase = band / 15, ring = Math.floor(phase);
  const t = phase - ring;
  const growth = paperNoise(x / 91, ring, 72);
  const fibre = paperNoise(x / 49, band / 2.15, 86);
  const pore = paperNoise(x / 9, band / 1.36, 35);
  // Dense latewood leaves a narrow dark impression beside a wider,
  // porous streak. The streak fades or splits as pressure changes.
  const dark = unit(1 - Math.abs(t - 0.26) / (0.09 + 0.12 * growth));
  const pale = unit(1 - Math.abs(t - 0.5) / (0.14 + 0.18 * fibre));
  const rings = (0.27 * pale - 0.34 * dark) * (0.12 + 1.04 * growth);
  return rings + 0.36 * (fibre - 0.5) + 0.22 * (pore - 0.5);
}
