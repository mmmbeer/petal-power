import { clamp, mix } from '../core/math.js';

export const keyInk = '#110f12';
export const unprinted = '#fffcf2';

// Hue stops pair a colour block with the darker ink printed over its folds.
// Interpolate between neighbours so small colour edits stay continuous.
const inks = [
  [0, '#cf4134', '#862a30'],
  [22, '#dd6935', '#a43823'],
  [46, '#e5ad35', '#ae5f26'],
  [65, '#c4b447', '#826928'],
  [96, '#89a34f', '#3e603f'],
  [139, '#4c9362', '#1a5248'],
  [174, '#328c80', '#184952'],
  [202, '#4085a6', '#1a4161'],
  [224, '#466c9a', '#223961'],
  [254, '#70629a', '#3c365e'],
  [288, '#9c5895', '#5d345e'],
  [328, '#be4568', '#792a49'],
  [360, '#cf4134', '#862a30'],
];

export function blockInks(color) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const top = Math.max(r, g, b), low = Math.min(r, g, b), range = top - low;
  const sector = top === r ? g - b : top === g ? b - r + 2 * range : r - g + 4 * range;
  const hue = (360 + 60 * sector / (range || 1)) % 360;
  const next = inks.findIndex(row => row[0] > hue);
  const a = inks[next - 1], bInk = inks[next];
  const fraction = (hue - a[0]) / (bInk[0] - a[0]);
  const amount = clamp(range * 2.45);
  const value = clamp((top - 0.09) / 0.91);
  const neutral = mix('#18191c', '#fcf7e9', value);
  const pigment = i => mix(a[i], bInk[i], fraction);
  const strength = clamp((0.66 - top) * 1.05);
  const body = mix(neutral, mix(pigment(1), '#161a23', strength), amount);
  const shade = mix(mix(neutral, '#141c25', 0.32), mix(pigment(2), keyInk, strength), amount);
  return {
    body: mix(body, color, 0.22),
    shade: mix(shade, body, 0.13),
    light: mix(body, unprinted, 0.43),
  };
}
