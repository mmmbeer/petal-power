import { clamp, mix } from '../core/math.js';

// Keep the local colour in the middle. Turn the hue towards cool shadows
// and warm light so a shaded peach can pass through coral instead of brown.
export function pigments(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const high = Math.max(r, g, b),
    range = high - Math.min(r, g, b);
  const s = range / (high || 1);
  const h =
    range === 0
      ? 0
      : 60 *
        ((high === r
          ? (g - b) / range + 6
          : high === g
            ? (b - r) / range + 2
            : (r - g) / range + 4) %
          6);
  function tone(hue, sat, v) {
    const k = (n) => (n + (hue + 360) / 60) % 6;
    return (
      '#' +
      [5, 3, 1]
        .map((n) =>
          Math.round(255 * clamp(v) * (1 - clamp(sat) * clamp(Math.min(k(n), 4 - k(n)))))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
  const swing = h >= 70 && h < 224 ? 1 : -1;
  const chroma = clamp(s * 5);
  const shade = h + swing * chroma * 24;
  const shadow = tone(shade, s * 1.28 + 0.31 * chroma, high * (h < 65 || h > 320 ? 0.88 : 0.74));
  const bright = tone(h - swing * chroma * 15, s * 0.75, high + 0.33);
  const body = tone(h, s * 1.25 + 0.06 * chroma, high + 0.075);
  return {
    deep: mix(shadow, '#130934', 0.42),
    shadow,
    body,
    bright,
    light: mix(bright, '#fffeef', 0.68),
  };
}
