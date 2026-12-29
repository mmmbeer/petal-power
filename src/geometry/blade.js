import { roseSurface } from './rose.js';
import { profiles } from '../catalog/species.js';
import { TAU, clamp, mix, pi, randomSource } from '../core/math.js';
import { axis } from './axis.js';
import { petalSurface } from './petal.js';

function margin(style, t) {
  const wave = (n) => (1 - Math.cos(TAU * n * t)) * 0.5;
  switch (style) {
    case 'saw':
    case 'heartSaw':
      return 1 - 0.094 * ((t * 18) % 1);
    case 'tooth':
      return 1 - 0.153 * ((t * 11) % 1);
    case 'scallop':
    case 'heart':
      return 1 - 0.1 * wave(10);
    case 'cut':
      return 1 - 0.63 * wave(6) ** 1.55 - 0.13 * wave(17);
    case 'lobed':
      return 1 - 0.48 * wave(4) ** 2 - 0.11 * wave(13);
    case 'fork':
      return 1 - 0.44 * wave(2.65) ** 2 * t;
    case 'wavy':
      return 1 - 0.11 * wave(3);
    case 'fine':
      return 1 - 0.034 * wave(24);
    case 'round':
      return 1 - 0.027 * wave(9);
    default:
      return 1;
  }
}
function bladeGeometry(o, spec) {
  const profile = spec
    ? ['Leaf', spec[0], spec[1], spec[2], spec[3], spec[5] === 'radial' ? 0 : 0.028, 0.004, 0, 'leaf']
    : profiles[o.id];
  const r = randomSource(o.variation ? o.seed : 632),
    [, base, width, a, b, sweep, frill, cleft, mark] = profile,
    v = o.variation / 100;
  const frame = axis(o.points, o);
  let { sample, len, dx, dy } = frame,
    w = ((width * o.size) / 100) * (1 + (r() - 0.5) * 0.46 * v);
  let A = a * (1 + (r() - 0.5) * 0.45 * v),
    B = b * (1 + (r() - 0.5) * 0.5 * v),
    peak = A / (A + B),
    normal = peak ** A * (1 - peak) ** B;
  let skew = (r() - 0.5) * v * (spec ? Math.min(0.19, w * 0.66) : 0.19),
    phase = r() * TAU,
    curl = sweep * (1 + (r() - 0.5) * v);
  let color = spec
    ? mix(o.color, r() > 0.5 ? '#cee671' : '#0a473f', r() * v * 0.22)
    : mix(o.color, r() > 0.5 ? '#ffe78a' : '#a72370', r() * v * 0.18);
  if (profile[0] === 'Red Rose') return roseSurface(o, frame, color, r);
  if (mark !== 'leaf')
    return petalSurface(o, frame, profile, r, w, A, B, normal, skew, phase, curl, color);
  let tip = sample(1),
    origin = sample(0);
  let N = 120,
    spine = [];
  for (let i = 0; i <= N; i++) {
    let t = i / N,
      mid = sample(t);
    let span = (w * len * t ** A * (1 - t) ** B) / normal;
    let sway = (curl * Math.sin(t * pi) * Math.cos(t * 2.4) + skew * Math.sin(pi * t)) * len;
    spine.push([mid[0], mid[1], -dy, dx, span, sway]);
  }
  function pt(t, s) {
    t = clamp(t);
    let j = Math.min(N - 1, Math.floor(t * N)),
      q = t * N - j;
    let f = spine[j],
      g = spine[j + 1],
      get = (k) => f[k] + (g[k] - f[k]) * q;
    let wave =
      frill * (Math.sin(33 * t + phase + s) + 0.6 * Math.cos(67 * t + phase - s)) * (0.12 + 0.88 * t);
    // Model the roll separately from teeth and lobes. Interior veins
    // travel over a smooth blade even where the edge is deeply cut.
    const roll = spec ? 0.093 * Math.sin(t * 5 + phase) * s + 0.042 * Math.sin(14 * t + phase + s) : 0;
    let offset = get(5) + get(4) * s * (1 + wave + roll);
    let cut = cleft * len * Math.exp(-50 * (1 - t)) * (1 - 0.85 * Math.abs(s) * Math.sqrt(1 - t));
    if (spec?.[4].startsWith('heart'))
      cut += 0.185 * len * Math.abs(s) * Math.exp(-8 * t) * (1 - Math.exp(-55 * t));
    return [get(0) + get(2) * offset - dx * cut, get(1) + get(3) * offset - dy * cut];
  }
  function side(sign) {
    let pts = [];
    for (let i = 0; i <= N; i++) {
      let t = (1 - Math.cos((i / N) * pi)) / 2,
        drift = spec ? 0.014 * Math.sin(pi * t) * Math.sin(10 * t + phase + sign) : 0;
      const h = pt(t, sign * (spec ? margin(spec[4], t + drift) : 1));
      let ripples =
        frill * len * Math.sin(i * 0.65 + phase + sign * 3) * t ** 6 * 0.48 * Math.min(1, (1 - t) * 110);
      let rough =
        (o.mode === 2 || o.mode === 5 || o.mode === 6 || o.mode === 8 || o.mode >= 10 ? 0 : o.mode === 3 ? 0.0015 : 0.004) * len * Math.min(1, 30 * t, 30 * (1 - t));
      h[0] += dx * ripples + (r() - 0.5) * rough;
      h[1] += dy * ripples + (r() - 0.5) * rough;
      pts.push(h);
    }
    return pts;
  }
  let left = side(-1),
    right = side(1),
    edge = left.concat(right.slice().reverse());
  return {
    pt,
    len,
    edge,
    left,
    right,
    w,
    color,
    mark,
    origin,
    tip,
    r,
    spec,
    detailSeed: o.variation ? o.seed : 632,
  };
}

export { bladeGeometry };
