import { TAU, clamp, dist, interpolate, pi } from '../core/math.js';
import { shape } from './canvas.js';

// Taper pressure along a bent stroke. Use the same boundary for dry pencil
// lines, wet washes and the cut edge of a vector shape.
function sweepMark(c, points, width, color, alpha, mode, tip = 0.08) {
  const l = [],
    r = [];
  for (let j = 0; j < points.length; j++) {
    const t = j / (points.length - 1),
      p = points[j],
      a = points[j - 1] || p,
      b = points[j + 1] || p;
    const size = (width * (tip + (1 - tip) * (1 - t) ** 0.72)) / (dist(a, b) || 1);
    const x = (a[1] - b[1]) * size,
      y = (b[0] - a[0]) * size;
    l.push([p[0] + x, p[1] + y]);
    r.push([p[0] - x, p[1] - y]);
  }
  const outline = l.concat(r.reverse());
  if (mode === 2) contour(c, outline, color, alpha);
  else shape(c, outline, color, alpha);
}
function linePoints(pt, start, end, side, shift = 0, wave = 0, n = 22) {
  return Array.from(
    {
      length: n + 1,
    },
    (_, i) => {
      let u = i / n;
      return pt(start + u * (end - start), side + shift * u + wave * Math.sin(u * pi));
    },
  );
}
// Fit editable cubic segments to the sampled silhouettes. Split at the
// largest deviation, keeping tight notches and serrations as separate spans.
function contour(c, points, color, alpha = 1) {
  if (!c.bezierCurveTo) {
    shape(c, points, color, alpha);
    return;
  }
  function span(lo, hi) {
    const a = points[lo],
      b = points[hi];
    if (hi - lo < 3) {
      for (let i = lo + 1; i <= hi; i++) c.lineTo(...points[i]);
      return;
    }
    const stride = Math.max(1, Math.floor((hi - lo) / 5));
    const u = interpolate(a, points[lo + stride], (hi - lo) / (3 * stride));
    const v = interpolate(b, points[hi - stride], (hi - lo) / (3 * stride));
    let split = 0,
      err = 0.32 * 0.32;
    for (let i = lo + 1; i < hi; i++) {
      const f = (i - lo) / (hi - lo),
        g = 1 - f;
      const dx =
        g * g * g * a[0] + 3 * f * g * g * u[0] + 3 * f * f * g * v[0] + f * f * f * b[0] - points[i][0];
      const dy =
        g * g * g * a[1] + 3 * f * g * g * u[1] + 3 * f * f * g * v[1] + f * f * f * b[1] - points[i][1];
      if (dx * dx + dy * dy > err) {
        split = i;
        err = dx * dx + dy * dy;
      }
    }
    if (split) {
      span(lo, split);
      span(split, hi);
    } else c.bezierCurveTo(...u, ...v, ...b);
  }
  c.beginPath();
  c.moveTo(...points[0]);
  span(0, points.length - 1);
  c.closePath();
  c.fillStyle = color;
  c.globalAlpha = alpha;
  c.fill();
}
// Paper-space lead size. Lift the tip at both ends of a pass, and let
// adjacent passes overlap. Each pass follows the surface, including folds.
function lead(c, pts, ink, size, pressure, r) {
  const a = [],
    b = [],
    phase = r() * TAU;
  const radius = Math.min(1.48, size) * (0.73 + 0.42 * r());
  for (let i = 0; i < pts.length; i++) {
    const t = i / (pts.length - 1),
      p = pts[i],
      prev = pts[i - 1] || p,
      next = pts[i + 1] || p;
    const d = dist(prev, next) || 1,
      dx = (next[1] - prev[1]) / d,
      dy = (prev[0] - next[0]) / d;
    const lift = Math.sin(pi * t) ** 0.48;
    const w = radius * lift * (0.85 + 0.16 * Math.cos(6 * t + phase) + 0.18 * r());
    const drift = radius * (0.35 * Math.sin(9 * t + phase) + 0.16 * (r() - 0.5)) * lift;
    a.push([p[0] + dx * (drift + w), p[1] + dy * (drift + w)]);
    b.push([p[0] + dx * (drift - w), p[1] + dy * (drift - w)]);
  }
  shape(c, a.concat(b.reverse()), ink, pressure);
}
// A filbert fans out on contact. Its outer hairs touch later and travel
// less far. The tufts keep their positions across the brush as it turns.
function loadedBrush(c, sample, width, ink, shade, glint, r, draft, opacity = 1) {
  const phase = r()*TAU, n = draft ? 7 : 16;
  const drag = .04+.19*r(), load = .45+.42*r(), slant = .17*(r()-.5);
  const track = (u,start,end) => {
    const points = [];
    const last = start===end ? 0 : n;
    const startAt = .008+.085*u*u+.012*Math.sin(19*u+phase);
    const stopAt = 1-drag*(.51+.43*u*u+.23*Math.sin(9*u+phase)+.12*Math.sin(33*u));
    for (let j=0; j<=last; j++) {
      const t = start+(end-start)*j/n;
      const a = clamp(startAt+(stopAt-startAt)*t+slant*u);
      const spread = load*(1-t)+.17*t+(.95-load*.65)*Math.sin(pi*t)**.57;
      const drift = .059*Math.sin(t*6+phase)+.018*Math.sin(16*t+phase+u*4);
      points.push(sample(a,spread*u+drift));
    }
    return points;
  };
  function ribbon(u,v,tone,strength,start=0,end=1) {
    const steps = Math.max(2,Math.ceil((v-u)*7));
    const points = track(u,start,end);
    // Sample the rounded contact and the ragged, unloaded tail too.
    for (let j=1; j<steps; j++) points.push(track(u+(v-u)*j/steps,end,end)[0]);
    points.push(...track(v,end,start));
    for (let j=1; j<steps; j++) points.push(track(v-(v-u)*j/steps,start,start)[0]);
    shape(c,points,tone,opacity*strength);
  }
  ribbon(-1,1,ink,.94);
  if (draft) return;
  const split = r()-.5;
  ribbon(-.99,split,glint,.16+.26*r(),0,.78+.22*r());
  ribbon(split+.11,.99,shade,.14+.22*r(),.06*r());
  // A thick bead at one edge, a broken run of pigment at the other.
  sweepMark(c,track(-.94,.01,.55+.44*r()),clamp(width*.092,.43,2.4),glint,.74*opacity,3);
  sweepMark(c,track(.93,0,.65+.35*r()),clamp(width*.072,.32,1.9),shade,.71*opacity,3);
  const strands = clamp(Math.round(width/3.8),2,9);
  for (let j=0; j<strands; j++) {
    const u = ((j+.12+.76*r())/strands)*2-1;
    const start = r()**2*.44, end = .58+.42*r();
    const size = clamp(width*(.018+.054*r()),.24,1.66);
    const pigment = r()<.49 ? shade : glint;
    sweepMark(c,track(u,start,end),size,pigment,opacity*(.23+.42*r()),3);
    if (j%2) {
      sweepMark(c,track(u+.22/strands,start,.99),size*.43,pigment,.58*opacity,3);
    }
  }
}

export { contour, lead, linePoints, loadedBrush, sweepMark };
