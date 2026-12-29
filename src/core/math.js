const pi = Math.PI,
  TAU = 2 * pi,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function mix(a, b, t) {
  let v = '#';
  for (let i = 1; i < 7; i += 2)
    v += Math.round(
      clamp(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t, 0, 255),
    )
      .toString(16)
      .padStart(2, '0');
  return v;
}
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function interpolate(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export { TAU, clamp, dist, interpolate, mix, pi, randomSource };

// A long vine can have more outline vertices than a single JS call accepts.
export function pointBounds(points, pad = 0) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [x, y] of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return [Math.floor(left) - pad, Math.floor(top) - pad,
    Math.ceil(right) + pad, Math.ceil(bottom) + pad];
}
