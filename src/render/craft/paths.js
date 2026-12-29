import { clamp, mix, pi } from '../../core/math.js';
import { throats } from '../../catalog/species.js';
import { gradient, shape } from '../canvas.js';
import { petalPigment } from '../pigment.js';

export const level = (o, key) => (o[key] ?? 100) / 100;
export const trace = (n, point) => Array.from({ length: n + 1 }, (_, i) => point(i / n));
export const closed = points => points.concat([points[0]]);
export const offset = (points, x, y) => points.map(([u,v]) => [u + x, v + y]);
export const track = (g, side, a = 0, b = 1) =>
  trace(Math.max(16, Math.ceil((g.steps || 56) * Math.abs(b - a))),
    u => g.pt(a + (b - a) * u, side));

export function palette(g, o) {
  const leaf = g.mark === 'leaf', base = g.color;
  const dark = mix(base, leaf ? '#0e2631' : '#40112d', .57);
  const pale = mix(base, leaf ? '#f5ffb7' : '#fff8e9', .62);
  let root = throats[g.mark] || dark;
  if (o.tulip || g.rose || leaf) root = dark;
  if (o.bloom?.form === 'face') root = '#261036';
  const reach = clamp(g.form?.reach || .28, .18, .61);
  return { leaf, base, dark, pale, root, reach, width: Math.max(.3, g.w*g.len) };
}

export function ground(c, g, stops, edge = g.edge) {
  const fill = c.createLinearGradient ?
    gradient(c, g.pt(0,0), g.pt(1,0), stops) : g.color;
  shape(c, edge, fill);
  c.clip();
}

// The leaf catalog distinguishes parallel ribs, palmate fans and pinnate blades.
// Keep each path in blade coordinates so it bends with the original stroke.
export function veins(g, o) {
  if (g.mark !== 'leaf') return petalPigment(o, g);
  const paths = [];
  function rib(fn, major = false) { paths.push({ points: trace(16, fn), major }); }
  rib(t => [t,0], true);
  const kind = g.spec?.[5];
  if (g.shaft) return {veins: paths, spots: []};
  const parallel = ['strap','sword','parallel','stripe'].includes(kind);
  for (const sign of [-1,1]) {
    const n = parallel || kind === 'radial' ? 4 : kind === 'fine' ? 12 : 7;
    for (let i=0; i<n; i++) {
      const k = (i+1)/(n+1);
      if (parallel) rib(t => [t, sign*k]);
      else if (kind === 'radial') rib(t => [t*(1-.75*k), sign*t]);
      else rib(t => [.8*k + (.32-.17*k)*t, sign*t*(1.34-.34*t)]);
    }
  }
  return {veins: paths, spots: []};
}

export const pointOn = (g, path) => path.map(([t,u]) => g.pt(t,u));

// Shared by the open coils and the thread knots, in the local frame of a floret.
export function spiral(point, turns, radius = 1) {
  return trace(Math.ceil(24*turns), t => {
    const a = 2*pi*turns*t;
    return point(radius*t*Math.cos(a), radius*t*Math.sin(a));
  });
}
