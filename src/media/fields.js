const unit = (v) => Math.min(1, Math.max(0, v));
function grain(x, y, s) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + s) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function paperNoise(x, y, s) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return (
    (1 - v) * ((1 - u) * grain(i, j, s) + u * grain(i + 1, j, s)) +
    v * ((1 - u) * grain(i, j + 1, s) + u * grain(i + 1, j + 1, s))
  );
}
// Weighted luminance on paper. Blank pixels never contribute black.
function light(p) {
  const l = new Float32Array(p.length / 4);
  for (let i = 0, k = 0; i < l.length; i++, k += 4)
    l[i] = 255 - ((255 - (p[k] * 0.25 + p[k + 1] * 0.62 + p[k + 2] * 0.13)) * p[k + 3]) / 255;
  return l;
}
function contrast(l, i, w, d) {
  return Math.max(
    Math.abs(l[i - d] - l[i + d]),
    Math.abs(l[i - d * w] - l[i + d * w]),
    0.7 * Math.abs(l[i - d * w - d] - l[i + d * w + d]),
    0.7 * Math.abs(l[i - d * w + d] - l[i + d * w - d]),
  );
}
// Summed-area tables. Integer-valued moments keep sums independent of tile origin.
function integrate(a, w) {
  for (let y = 0; y < a.length; y += w) {
    let sum = 0;
    for (let i = y; i < y + w; i++) {
      sum += a[i];
      a[i] = sum + (y ? a[i - w] : 0);
    }
  }
}
function box(a, i, dx, dy) {
  return a[i] - a[i - dx] - a[i - dy] + a[i - dx - dy];
}

export { box, contrast, grain, integrate, light, paperNoise, unit };
