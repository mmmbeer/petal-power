import { readShadow } from '../model/shadows.js';
import { clamp, mix } from '../core/math.js';

// Sliders express a percentage of the original rendering strength.
export const controls = [
  { granulation: 'Granulation', pooling: 'Edge pooling' },
  { grain: 'Paper grain', pressure: 'Pencil pressure' },
  { saturation: 'Color saturation', tint: 'Fill lightness' },
  { relief: 'Paint thickness', gloss: 'Gloss' },
  { carving: 'Wood grain', ink: 'Ink load' },
  { load: 'Ink saturation', bleed: 'Edge bleed' },
  { hatch: 'Crosshatching', nib: 'Line weight' },
  { tooth: 'Paper grain', softness: 'Lead softness' },
  { leading: 'Lead weight', glow: 'Glass glow' },
  { graffiti: 'Graffiti', mist: 'Overspray', spatter: 'Droplets' },
];

export function readOptions(raw) {
  const result = {};
  if (raw?.shadow) result.shadow = readShadow(raw.shadow);
  controls.forEach((fields, mode) => {
    for (const key of Object.keys(fields)) {
      const value = raw?.[mode]?.[key];
      if (Number.isFinite(value)) (result[mode] ??= {})[key] = clamp(Math.round(value), 0, 200);
    }
  });
  return result;
}

// Recolor the path before constructing vector facets so the SVG stays editable.
export function vectorInk(color, { saturation = 100, tint = 100 } = {}) {
  if (saturation === 100 && tint === 100) return color;
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const gray = Math.round(channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722);
  const neutral = '#' + gray.toString(16).padStart(2, '0').repeat(3);
  const pigment = mix(neutral, color, saturation / 100);
  return mix(pigment, tint > 100 ? '#ffffff' : '#000000', Math.abs(tint - 100) / 175);
}
