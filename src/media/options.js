import { stocks } from './paper-stock.js';
import { readShadow } from '../model/shadows.js';
import { clamp, mix } from '../core/math.js';

// Most controls scale the original strength. Blackness measures the
// darkness of the key ink and overlap measures a fraction of the nib.
const defaults = { tileSize: 22, groutColor: '#92897c', paperType: 'cardstock', showThrough: 35, coverage: 96, grainAngle: 0, overlap: 14, borderBlackness: 94, overpaint: '#18e9ed' };
const limits = { tileSize: 60, groutWidth: 180, showThrough: 100, coverage: 100, grainAngle: 359, grainScale: 300, overlap: 40, borderBlackness: 100 };
export const defaultValue = key => defaults[key] ?? 100;
const minimum = { tileSize: 8, groutWidth: 35, grainScale: 50, coverage: 5, threadWidth: 25, stitchLength: 25, stripWidth: 25 };
export const minValue = key => minimum[key] ?? 0;
export const maxValue = key => limits[key] ?? 200;

export const controls = [
  { granulation: 'Granulation', pooling: 'Edge pooling', paperBleed: 'Paper bleed' },
  { grain: 'Paper grain', pressure: 'Pencil pressure' },
  { saturation: 'Color saturation', tint: 'Fill lightness' },
  { relief: 'Paint thickness', gloss: 'Gloss' },
  {
    carving: 'Wood grain', ink: 'Ink load',
    grainAngle: 'Grain direction', grainScale: 'Grain scale',
    borderBlackness: 'Border blackness', borderThickness: 'Border thickness',
  },
  { load: 'Ink saturation', bleed: 'Edge bleed', overlap: 'Stroke overlap' },
  { hatch: 'Crosshatching', nib: 'Line weight' },
  { tooth: 'Paper grain', softness: 'Lead softness' },
  { leading: 'Lead weight', glow: 'Glass glow' },
  { graffiti: 'Graffiti', mist: 'Overspray', spatter: 'Droplets', overpaint: 'Overpaint color' },
  { threadWidth: 'Thread thickness', stitchLength: 'Stitch length', outlineWidth: 'Outline weight', sheen: 'Thread sheen' },
  { paperType: 'Paper type', paperTexture: 'Paper texture', paperThickness: 'Paper thickness', edgeCurl: 'Edge curl', roughness: 'Edge roughness' },
  { dryness: 'Dryness', translucency: 'Translucency', fading: 'Color fading' },
  { stripWidth: 'Strip width', turns: 'Coil density', paperHeight: 'Paper height', showThrough: 'Lower layer visibility' },
  { wax: 'Wax thickness', waxDetail: 'Wax pattern density', cracks: 'Crack density', dye: 'Dye saturation' },
  { coverage: 'Paint opacity', bristles: 'Brush texture', pigment: 'Pigment density' },
  { tileSize: 'Tile size', groutWidth: 'Grout width', groutColor: 'Grout color' },
];

export function readOptions(raw) {
  const result = {};
  if (raw?.shadow) result.shadow = readShadow(raw.shadow);
  controls.forEach((fields, mode) => {
    for (const key of Object.keys(fields)) {
      const value = raw?.[mode]?.[key];
      if (key === 'paperType') {
        if (typeof value === 'string' && Object.hasOwn(stocks, value))
          (result[mode] ??= {})[key] = value;
      } else if (key === 'overpaint' || key === 'groutColor') {
        if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value))
          (result[mode] ??= {})[key] = value.toLowerCase();
      } else if (Number.isFinite(value)) {
        (result[mode] ??= {})[key] = clamp(Math.round(value), minValue(key), maxValue(key));
      }
    }
  });
  return result;
}

// Adjust individual path colors so the SVG stays editable.
export function vectorInk(color, { saturation = 100, tint = 100 } = {}) {
  if (saturation === 100 && tint === 100) return color;
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const gray = Math.round(channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722);
  const neutral = '#' + gray.toString(16).padStart(2, '0').repeat(3);
  const pigment = mix(neutral, color, saturation / 100);
  return mix(pigment, tint > 100 ? '#ffffff' : '#000000', Math.abs(tint - 100) / 175);
}

// A stroke and its sample use the same medium. Never bake settings into a saved path.
export function styledStroke(item, { mode, options }) {
  const settings = options[mode];
  return {
    ...item,
    ...settings,
    ...(mode === 16 ? { mosaicLight: options.shadow?.angle } : {}),
    ...(mode === 11 ? { paperLight: options.shadow?.angle } : {}),
    mode,
  };
}

// Settings that affect the painted layers require replay before the tile pass.
// Pure paper/lighting filters can still reuse an unfiltered composite.
const paintKeys = [
  ['granulation', 'pooling', 'paperBleed'], [], ['saturation', 'tint'], [],
  ['borderBlackness', 'borderThickness'], ['bleed', 'overlap'],
  ['hatch', 'nib'], [], ['leading'], ['graffiti', 'mist', 'spatter'],
  ['threadWidth', 'stitchLength', 'outlineWidth', 'sheen'], ['paperType', 'paperTexture', 'paperThickness', 'edgeCurl', 'roughness'],
  ['dryness', 'translucency'], ['stripWidth', 'turns', 'paperHeight', 'showThrough'],
  ['wax','waxDetail'], ['coverage', 'bristles'], ['tileSize', 'groutWidth', 'groutColor'],
];
export function samePaint(base, { mode, options }) {
  return base?.mode === mode && base.options.shadow === options.shadow &&
    paintKeys[mode].every(key => base.options[mode]?.[key] === options[mode]?.[key]);
}

// Apply the same color transform to every facet, including fixed accents,
// highlights and center details generated after the base color is chosen.
export function vectorPen(context, { saturation = 100, tint = 100 } = {}) {
  if (saturation === 100 && tint === 100) return context;
  const methods = new Map();
  return new Proxy(context, {
    get(target, key) {
      const value = target[key];
      if (typeof value !== 'function') return value;
      if (!methods.has(key)) methods.set(key, value.bind(target));
      return methods.get(key);
    },
    set(target, key, value) {
      if ((key === 'fillStyle' || key === 'strokeStyle') && /^#[\da-f]{6}$/i.test(value))
        value = vectorInk(value, { saturation, tint });
      target[key] = value;
      return true;
    },
  });
}
