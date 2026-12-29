import { petalForms } from '../catalog/forms.js';
import { clamp, mix, pi } from '../core/math.js';

function easePetal(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}

// Fit the part of the gesture the original single-arch fit loses. Integrate
// over forward distance instead of weighting slow pointer events more heavily.
// The two cubic basis functions vanish at both anchors.
function petalBend(points, { dx, dy, len }) {
  if (!len || points.length < 3) return 0;
  const a = points[0];
  let last = 0,
    prior = 0,
    projection = 0;
  for (let i = 1; i < points.length; i++) {
    const x = points[i][0] - a[0],
      y = points[i][1] - a[1];
    const u = clamp((x * dx + y * dy) / len);
    if (u <= last) continue;
    const cross = dx * y - dy * x;
    // Two-point Gauss quadrature of linear segments against the odd cubic.
    for (const f of [0.211324865405187, 0.788675134594813]) {
      const t = last + (u - last) * f;
      projection += 0.5 * (u - last) * (prior + (cross - prior) * f) * 4 * t * (1 - t) * (1 - 2 * t);
    }
    prior = cross;
    last = u;
    if (u === 1) break;
  }
  return clamp((projection * 105) / 8, -0.49 * len, 0.49 * len);
}
export const overlapsThroat = mode => mode === 1 || mode === 3 || mode === 11 || mode === 14 || mode === 15 || mode === 16;

function petalSurface(o, axisData, profile, r, w, A, B, normal, skew, phase, curl, color) {
  let [name, , , , , , frill, cleft, mark] = profile;
  const { width: span = 1, tone = 0, bend: curve = 0, form: role = '' } = o.bloom || {};
  // Overlap the five guided petals through the throat to close white gaps.
  // Taper the template into the individual gesture near the shoulders.
  const tab = overlapsThroat(o.mode) && o.bloom && name === 'Hibiscus';
  const bell = role === 'bell',
    rollPetal = role === 'roll';
  w *= span;
  if (tone) color = mix(color, tone > 0 ? '#fffbed' : '#440f45', Math.abs(tone));
  if (bell) {
    cleft = 0;
    frill = 0.006;
    skew *= 0.2;
    curl *= 0.23;
  }
  if (role === 'fall' || role === 'standard') {
    skew *= 0.45;
    curl *= 0.45;
    A = role === 'fall' ? 1.19 : 1.07;
    const peak = A / (A + B);
    normal = peak ** A * (1 - peak) ** B;
  }
  if (rollPetal) {
    cleft *= 0.15;
    frill *= 0.55;
    skew *= 0.4;
  }
  const tulip = name === 'Tulip' && o.tulip;
  const side = tulip?.side || 0,
    delta = tulip?.delta || 0;
  if (tulip) {
    cleft = 0;
    frill = 0.004;
    skew *= 0.34;
    curl *= 0.28;
    w = (((side ? 0.292 : 0.308) * o.size) / 100) * (1 + 0.28 * (w / ((profile[2] * o.size) / 100) - 1));
    if (tulip.role === 'back') color = mix(color, '#781333', 0.18);
    if (tulip.role === 'front') color = mix(color, '#fff9dc', 0.12);
  }
  const [cup, turn, opening, pleats, reach, pattern] = petalForms[name];
  const { sample, len, dx, dy } = axisData;
  const v = o.variation / 100,
    twist = turn + (r() - 0.5) * 0.48 * v;
  const bend = petalBend(o.points, axisData);
  const origin = sample(0),
    tip = sample(1),
    N = 120,
    rows = [];
  // Sample the two sides of a curved section, then project after twisting it
  // about the spine. Keep sections transverse to forward motion on tight turns.
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      mid = sample(t),
      arch = 4 * t * (1 - t),
      rim = easePetal((t - 0.46) / 0.54);
    const freedom = tab ? easePetal((t-.22)/.64) : 1;
    const sway =
      freedom * len * (curl * Math.sin(t * pi) * Math.cos(t * 2.4) + skew * Math.sin(pi * t)) +
      bend * arch * (1 - 2 * t);
    // The outer petals share a horizontal footing in the flower frame.
    // Their inside seams sweep across one another and taper at the lip.
    let width = bell
      ? w * len * (1 - (1 - t) ** 12) ** 0.54 * (0.9 + 0.42 * t) * (1 - t ** 8) ** 0.86
      : rollPetal
        ? w * len * (1 - (1 - t) ** 3) ** 0.92 * (1 - t ** 5) ** 0.47
        : !tulip
          ? (w * len * t ** A * (1 - t) ** B) / normal
          : side
            ? w * len * (1 - (1 - t) ** 10) ** 0.5 * (1 - t ** 2.4) ** 0.79
            : w * len * (1 - (1 - t) ** 6) ** 0.5 * (1 - t ** 6) ** 0.49;
    if (tab) {
      const tabWidth = len*(o.size/100)*(.052 + .98*t);
      width = Math.max(width, (1-freedom)*tabWidth + freedom*width);
    }
    const bow =
      len * (side * (0.052 - 0.115 * t) + curve * (rollPetal ? 0.52 + t : 1)) * Math.sin(pi * t);
    const angle = twist * (1.7 * t - 0.55),
      camber = cup * (1.08 - 0.38 * t) - opening * rim * 1.55;
    const roll = camber * Math.sin(angle),
      foreshorten = Math.cos(angle) * (1 - 0.18 * camber * camber);
    const crease = frill * (0.1 + 0.9 * rim);
    // Excess edge length appears as broad ruffles with smaller ripples.
    // The two margins have different phases. The central vein stays smooth.
    const wave = (sign) => {
      const p = phase + sign * 1.83 + t * (20 + pleats * 1.2) + 5 * t * t;
      return crease * (Math.sin(p) + 0.5 * Math.sin(2.37 * p + phase) + 0.21 * Math.cos(4.4 * p));
    };
    rows.push([
      mid[0] - dy * (sway + bow),
      mid[1] + dx * (sway + bow),
      width * foreshorten,
      width * roll,
      width * wave(-1),
      width * wave(1),
      camber,
      angle,
    ]);
  }
  function pt(t, s) {
    t = clamp(t);
    const i = Math.min(N - 1, Math.floor(t * N)),
      q = t * N - i,
      a = rows[i],
      b = rows[i + 1];
    const at = (k) => a[k] + q * (b[k] - a[k]);
    const side = Math.abs(s),
      border = side * side,
      edgeWave = at(s < 0 ? 4 : 5);
    const offset = s * at(2) - 0.62 * border * at(3) + border * s * edgeWave;
    // A split tip has two shoulders converging at one inset endpoint.
    const notch =
      cleft * len * easePetal((t - 0.68) / 0.32) * (1 - border * (1 - Math.exp(-64 * (1 - t))));
    // Broad distal ends need ruffles across the tip as well as down
    // each side. Use an angular parameter to resolve the last few percent.
    const scallop =
      t > 0.64 && frill > 0.012
        ? frill *
          len *
          border *
          easePetal((t - 0.64) / 0.36) *
          Math.min(1, 90 * (1 - t)) *
          (0.22 * Math.sin(phase + s * (13 + pleats) * Math.acos(t)) +
            0.12 * Math.cos(phase + s * (31 + pleats * 2) * Math.acos(t)))
        : 0;
    const flare = border * t * t * (edgeWave * 0.43 + at(3) * s * 0.22) + scallop;
    if (bell) {
      // A narrow shared neck opens into a bell with recurved lobes.
      const tilt = o.bloom.index === 0 ? 0 : ([0, -26, 26, -15, 15, 0][o.bloom.index] * pi) / 180;
      const lift = Math.sin(tilt) * len * (t ** 5 - t) * 0.46;
      const c = Math.cos(tilt),
        d = Math.sin(tilt);
      return [at(0) + (dx * d - dy * c) * (offset + lift), at(1) + (dy * d + dx * c) * (offset + lift)];
    }
    if (delta) {
      const c = Math.cos(delta),
        d = Math.sin(delta);
      return [
        at(0) + (dx * d - dy * c) * offset + dx * flare,
        at(1) + (dy * d + dx * c) * offset + dy * flare,
      ];
    }
    return [at(0) - dy * offset + dx * (flare - notch), at(1) + dx * offset + dy * (flare - notch)];
  }
  function marginPoints(sign) {
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = (1 - Math.cos((i / N) * pi)) / 2,
        p = pt(t, sign);
      const rough =
        (o.mode === 2 || o.mode === 5 || o.mode === 6 || o.mode === 8 || o.mode >= 10 ? 0 : o.mode === 3 ? 0.0014 : 0.0035) * len * Math.min(1, 30 * t, 30 * (1 - t));
      p[0] += (r() - 0.5) * rough;
      p[1] += (r() - 0.5) * rough;
      pts.push(p);
    }
    return pts;
  }
  const left = marginPoints(-1),
    right = marginPoints(1);
  return {
    pt,
    len,
    edge: left.concat(right.slice().reverse()),
    left,
    right,
    w,
    color,
    mark,
    origin,
    tip,
    r,
    form: {
      pattern,
      pleats,
      reach,
      phase,
      rows,
      twist,
      cup,
      opening,
    },
  };
}

export { easePetal, petalBend, petalSurface };
