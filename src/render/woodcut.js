import { clamp, mix, pi, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { blockInks, keyInk, unprinted } from './block-ink.js';
import { petalPigment } from './pigment.js';
import { linePoints, sweepMark } from './marks.js';

// Lay a gouge into the curved surface. The cutting edge rocks from side
// to side, bites more deeply under pressure and takes a chip as it lifts.
// A null ink removes only the current stamp, revealing any layer underneath.
function gouge(c, pt, r, ink, start, end, from, to, radius, arc = 0) {
  const left = [], right = [];
  const n = Math.ceil(10 + 47 * Math.abs(end - start));
  const bite = 0.08 + 0.46 * r(), chip = 0.58 + 0.32 * r();
  const tilt = (r() - 0.5) * 0.75;
  let drift = 0;
  for (let i = 0; i <= n; i++) {
    const f = i / n, t = start + (end - start) * f;
    const lift = f < bite ? Math.sqrt(f / bite) : ((1 - f) / (1 - bite)) ** 0.84;
    drift = 0.8 * drift + (r() - 0.5) * 0.21;
    const snag = Math.max(0, 1 - Math.abs(f - 0.84 + chip * 0.58) * 11);
    const span = radius * lift * (0.94 + 0.17 * Math.cos(12 * f + tilt * 11) - 0.56 * snag);
    const side = from + (to - from) * f + arc * Math.sin(pi * f) + span * (tilt * f + drift);
    const nick = Math.max(0, 1 - Math.abs(f - chip) * 17);
    left.push(pt(t, side - span * (0.91 + r() * 0.15 + nick * 0.48)));
    right.push(pt(t, side + span * (1 + drift + r() * 0.12)));
  }
  if (!ink) c.globalCompositeOperation = 'destination-out';
  shape(c, left.concat(right.reverse()), ink || unprinted);
  if (!ink) c.globalCompositeOperation = 'source-over';
}

// Split a colour block along a shifting fold. The return path hugs the
// actual margin, including the split and scalloped ends of broad petals.
function printPlanes(c, g, r, inks, sign, weight) {
  const { pt, edge, left, right, shaft } = g;
  shape(c, edge, inks.body);
  const base = 0.02 + 0.38 * r(), lip = 0.23 + 0.63 * r();
  const bow = (r() - 0.6) * 0.58;
  const division = [];
  let drift = 0;
  for (let i = 0; i <= 58; i++) {
    const t = i / 58;
    drift = drift * 0.88 + (r() - 0.5) * 0.048;
    division.push(pt(t, sign * (base + t * (lip - base) + bow * Math.sin(pi * t) + drift)));
  }
  const rim = (sign > 0 ? right : left) || linePoints(pt, 0, 1, sign, 0, 0, 64);
  c.save();
  c.translate((r() - 0.5) * weight, (r() - 0.5) * weight);
  shape(c, division.concat(rim.slice().reverse()), inks.shade);
  if (!shaft) {
    const start = r() * 0.38, depth = 0.085 + r() * 0.18;
    gouge(c, pt, r, inks.light, 0.99, start, -sign * (0.32 + r() * 0.51),
      -sign * 0.29, depth, -sign * 0.16);
  }
  c.restore();
}

function petalCuts(c, o, g, r, sign, throat, breadth, draft) {
  const { pt, form } = g;
  const reach = clamp(form.reach * (0.88 + r() * 0.47), 0, 0.56);
  if (reach && throat !== g.color) {
    const ink = blockInks(throat).body;
    const crest = [];
    for (let i = 0; i <= 44; i++) {
      const u = i / 22 - 1;
      const height = reach * (1 - u * u) * (0.88 + 0.12 * Math.cos(12 * u + form.phase));
      crest.push(pt(height, u * 0.91));
    }
    shape(c, crest.concat([pt(0, 0)]), ink);
    gouge(c, pt, r, ink, 0.04, reach * 1.32, 0, -sign * 0.25, 0.16);
  }

  // The raised key block fans out of the throat. Leave the face open.
  const root = sign * (0.1 + r() * 0.34);
  gouge(c, pt, r, keyInk, 0, 0.4 + r() * 0.39, root, sign * (0.54 + r() * 0.4),
    0.11 + 0.13 * r(), sign * (r() - 0.5) * 0.22);
  const count = clamp(Math.round(breadth / 36 + r()), 1, 5);
  for (let i = 0; i < count; i++) {
    const u = (r() - 0.48) * 1.77;
    gouge(c, pt, r, keyInk, r() * 0.11, 0.19 + 0.44 * r(), u * 0.57, u,
      0.024 + r() * 0.063, (r() - 0.5) * 0.19);
  }

  // Trade a single broad scoop for a cluster of shorter cuts on some lips.
  const u = -sign * (0.34 + r() * 0.49), bow = (r() - 0.55) * 0.25;
  const start = 0.78 + r() * 0.219;
  const stop = 0.09 + 0.52 * r();
  const wide = r() > 0.45;
  // The broad scoop leaves the pale ground block visible. Narrower cuts
  // below go through both blocks to the actual paper.
  const ground = mix(g.color, unprinted, 0.85);
  gouge(c, pt, r, ground, start, stop, u, 0.63 * u, wide ? 0.096 : 0.044, bow);
  if (breadth < 18 || draft) return;
  const chips = (wide ? 1 : 3) + Math.floor(r() * 3);
  for (let i = 0; i < chips; i++) {
    const side = u + sign * (0.09 + r() * 0.47);
    const at = 0.57 + r() * 0.43;
    gouge(c, pt, r, i % 2 ? ground : null, at, at - 0.09 - r() * 0.4, side, side * 0.64,
      0.013 + r() * 0.038, bow * r());
  }
  if (r() < 0.74)
    gouge(c, pt, r, null, 0.27 + r() * 0.35, 0.78 + r() * 0.21, sign * 0.47, sign * 0.84,
      0.017 + r() * 0.036, 0.078 * sign);
  // Short chips break out of the shoulder. Keep these distinct from the
  // long scoops and leave occasional islands of ink between them.
  const shoulder = r() < 0.64 ? -sign : sign;
  const center = 0.48 + r() * 0.45;
  const marks = 3 + Math.floor(7 * r());
  for (let i = 0; i < marks; i++) {
    const at = center + 0.13 * (r() - 0.5);
    const side = shoulder * (0.74 + 0.26 * r());
    const size = 0.022 + r() * 0.107;
    gouge(c, pt, r, r() < 0.24 ? keyInk : null, at, at - size,
      side, side - shoulder * size * (0.25 + r()), 0.009 + 0.019 * r());
  }
  const { spots, veins } = petalPigment(o, g);
  for (const { points, major } of veins) {
    if (!major || r() < 0.63) continue;
    const path = points.slice(Math.floor(r() * 7), 11 + Math.floor(r() * 6));
    sweepMark(c, path.map(([t, s]) => pt(t, s)), clamp(breadth * 0.014, 0.6, 2.5), keyInk, 1, 4);
  }
  for (const [t, s, size] of spots) {
    if (r() < 0.51) continue;
    gouge(c, pt, r, keyInk, t, t + 0.038 * size, s, s + 0.027, 0.021 * size);
  }
}

function foliage(c, g, r, sign, breadth) {
  const { pt, shaft, spec } = g;
  if (shaft || breadth < 12) {
    gouge(c, pt, r, null, r() * 0.42, 0.67 + r() * 0.3, -0.48, -0.29, 0.14, 0.05);
    return;
  }
  const parallel = ['parallel', 'strap', 'sword', 'stripe'].includes(spec?.[5]);
  const fan = ['radial', 'fan'].includes(spec?.[5]);
  const n = clamp(Math.round(g.len / 67), 2, 7);
  for (const side of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.26 + r() * 0.58) / n;
      const base = parallel || fan ? 0.03 + 0.13 * r() : u * 0.74;
      const end = parallel ? 0.69 + r() * 0.29 : fan ? 0.91 - u * 0.53 : base + 0.16 + r() * 0.13;
      const tip = side * (parallel || fan ? u : 0.73 + 0.32 * r());
      const ink = side === sign && r() < 0.67 ? keyInk : null;
      gouge(c, pt, r, ink, base, end, parallel ? tip * 0.57 : side * 0.02,
        tip, 0.02 + r() * 0.061, side * (0.04 + r() * 0.09));
    }
  }
  gouge(c, pt, r, keyInk, 0, 0.97, 0, 0, 0.06, 0.023);
  gouge(c, pt, r, null, 0.07, 0.67 + r() * 0.29, -0.1, -0.043, 0.042);
}

// Vary the inside of the key line independently of the outer silhouette.
// Short runs of thicker ink follow the knife around the perimeter.
function keyLine(c, edge, weight, r) {
  const rim = edge.concat([edge[0]]);
  shape(c, rim, keyInk, 1, weight * 0.87);
  let i = 0;
  while (i < edge.length) {
    const end = Math.min(edge.length, i + 8 + Math.floor(29 * r()));
    const run = rim.slice(i, end + 1);
    if (r() < 0.5) run.reverse();
    sweepMark(c, run, weight * (0.71 + r() * 1.35), keyInk, 1, 4, 0.34);
    i = end;
  }
}

export function woodcut(c, o, g, r, draft, throat) {
  const breadth = g.len * g.w;
  const weight = clamp(Math.min(g.len * 0.012, breadth * 0.13), 0.54, 6.2);
  const rim = randomSource((g.detailSeed ?? (o.variation ? o.seed : 632)) ^ 0x554a);
  const sign = g.rose?.side || (r() < 0.62 ? 1 : -1);
  const color = g.rose || o.bloom || g.mark === 'leaf' ? g.color : mix(g.color, o.color, 0.57);
  printPlanes(c, g, r, blockInks(color), sign, weight);
  if (g.mark === 'leaf') foliage(c, g, r, sign, breadth);
  else petalCuts(c, o, g, r, sign, throat, breadth, draft);
  keyLine(c, g.edge, weight, rim);
}
