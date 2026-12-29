import { clamp, dist, interpolate, pi } from '../core/math.js';

// Work in the frame from the root to the flower. Only lateral displacement
// varies, so even a retraced stroke or an extreme handle drag moves forward.
function frame(points) {
  const a = points[0], b = points.at(-1), length = dist(a, b);
  const u = (b[0] - a[0]) / (length || 1), v = (b[1] - a[1]) / (length || 1);
  const offset = ([x, y]) => (y - a[1]) * u - (x - a[0]) * v;
  function point(t, h) {
    if (t === 0) return a;
    if (t === 1) return b;
    return [a[0] + length * t * u - h * v, a[1] + length * t * v + h * u];
  }
  return { length, offset, point };
}

// A few sine terms describe a bow, an S and the slower bends of long
// stalks. Each term vanishes at both ends. Bound its amplitude by 1/k²
// to limit curvature even after editing or applying maximum curl.
function coefficients(offsets, count, length) {
  const n = offsets.length - 1;
  return Array.from({ length: count }, (_, i) => {
    const k = i + 1;
    let sum = 0;
    for (let j = 1; j < n; j++) sum += offsets[j] * Math.sin(pi * k * j / n);
    const limit = length * .38 / (k * k);
    return clamp(2 * sum / n, -limit, limit);
  });
}

function curve(axis, terms) {
  return t => {
    let h = 0;
    for (let i = 0; i < terms.length; i++) h += terms[i] * Math.sin((i + 1) * pi * t);
    return axis.point(t, h);
  };
}

function handles(axis, terms) {
  const point = curve(axis, terms);
  return Array.from({ length: terms.length + 2 }, (_, i) => point(i / (terms.length + 1)));
}

// Resample by distance so a pause or extra pointer events cannot weight a
// corner more heavily. The number of handles depends on span, never travel.
export function fitStem(samples) {
  const axis = frame(samples), { length } = axis;
  if (length < 3) return [samples[0], samples.at(-1)];
  const travel = [0];
  for (let i = 1; i < samples.length; i++)
    travel.push(travel[i - 1] + dist(samples[i - 1], samples[i]));
  const n = 96, offsets = [0];
  let j = 1;
  for (let i = 1; i < n; i++) {
    const d = travel.at(-1) * i / n;
    while (travel[j] < d) j++;
    const fraction = (d - travel[j - 1]) / (travel[j] - travel[j - 1]);
    offsets.push(axis.offset(interpolate(samples[j - 1], samples[j], fraction)));
  }
  offsets.push(0);
  const thresholds = [0, 270, 980, 1520];
  const count = thresholds.filter(min => length > min).length;
  const terms = coefficients(offsets, count, length);
  // Fade in each extra bend to avoid a jump as the preview grows.
  for (let i = 1; i < count; i++)
    terms[i] *= clamp((length - thresholds[i]) / 220) * [1, .83, .49, .27][i];
  return handles(axis, terms);
}

export function bendStem(o, index, delta) {
  if (index <= 0 || index >= o.points.length - 1 || !Number.isInteger(index)) return o;
  const axis = frame(o.points);
  const offsets = o.points.map(axis.offset);
  const [x, y] = o.points[index];
  offsets[index] = axis.offset([x + delta[0], y + delta[1]]);
  const terms = coefficients(offsets, o.points.length - 2, axis.length);
  return { ...o, points: handles(axis, terms) };
}

export function smoothPath(o) {
  const axis = frame(o.points);
  const terms = coefficients(o.points.map(axis.offset), o.points.length - 2, axis.length);
  if (terms.length && o.curl) {
    const i = terms.length > 1 ? 1 : 0;
    const limit = axis.length * .38 / (i + 1) ** 2;
    terms[i] = clamp(terms[i] + limit * o.curl / 100, -limit, limit);
  }
  const point = curve(axis, terms);
  const spans = terms.length + 1;
  const steps = spans * Math.max(8, Math.ceil(axis.length / (3 * spans)));
  return {
    controls: handles(axis, terms),
    path: Array.from({ length: steps + 1 }, (_, i) => point(i / steps)),
  };
}

// Preserve saved artwork until the user chooses to simplify an old path.
export function canSmooth(o) {
  return o?.kind === 'stem' && !o.smoothStem && dist(o.points[0], o.points.at(-1)) >= 3;
}
