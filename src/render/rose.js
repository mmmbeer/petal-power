import { came, leadScale, sheet } from './glass.js';
import { dryEdge, hatchSurface } from './dry-media.js';
import { mix, pi, randomSource } from '../core/math.js';
import { gradient, shape } from './canvas.js';
import { contour, linePoints, sweepMark } from './marks.js';
import { petalMarks, pullWash } from './petal-detail.js';

// Project a rolled edge into the shallow ellipse visible inside the bud.
export function coil(c, o, point, length) {
  const shadow = mix(o.color, '#200019', .75);
  const high = mix(o.color, '#ffb8a3', .63);
  const phase = .6 + (randomSource(o.seed)() - .5) * (o.variation ?? 0) * .013;
  const turn = (t, d) => {
    const angle = 4.7 * pi * t + phase;
    const radius = .018 + .168 * t;
    return point(Math.cos(angle) * radius, .93 + Math.sin(angle) * radius * .365 - d);
  };
  const spiral = (d) => Array.from({length:101}, (_, i) => turn(i / 100, d));
  if (o.mode === 8) {
    const width=Math.min(length*.014*leadScale(o),8);
    // Both the guided bud and a separately painted coil use the same cut.
    for(const scale of [1,.55]){
      const oval=Array.from({length:65},(_,i)=>{
        const a=2*pi*i/64;
        return point(.184*scale*Math.cos(a),.926+.067*scale*Math.sin(a));
      });
      const colors=scale===1?[shadow,o.color,high]:[high,o.color,shadow];
      shape(c,oval,c.createLinearGradient?sheet(c,oval[6],oval[40],colors):o.color);
      shape(c,oval,came,1,width);
    }
    shape(c,spiral(0),came,1,width*.65);
    return;
  }
  shape(c, spiral(0).concat(spiral(.044).reverse()), shadow, .91);
  shape(c, spiral(0).concat(spiral(.016).reverse()), o.color);
  sweepMark(c, spiral(0).reverse(), .005 * length, high, .94, o.mode);
}

export function roseCenter(c, o) {
  const [x, y] = o.points[0], a = o.angle ?? -pi / 2;
  const dx = Math.cos(a) * o.radius, dy = Math.sin(a) * o.radius;
  const point = (u, v) => [x + v * dx - u * dy, y + v * dy + u * dx];
  coil(c, o, point, o.radius);
}

export function paintRose(c, o, g, draft) {
  const { edge, pt, origin, tip, color, len, rose: { side } } = g;
  const dark = mix(color, '#310018', .68), high = mix(color, '#ffb199', .59);
  if (o.mode === 2) contour(c, edge, color);
  else shape(c, edge, gradient(c, origin, tip, [
    [0, dark], [.36, color], [.78, mix(color, high, .22)], [1, color],
  ]), o.mode === 0 ? .94 : 1);
  c.save();
  c.clip();
  const band = (a, b, hue, strength) => shape(c,
    linePoints(pt, 0, 1, a, 0, .04, 45).concat(linePoints(pt, 1, 0, b, 0, .04, 45)), hue, strength);
  band(-1, -.67, dark, .35);
  band(.36, 1, dark, .23);
  band(-.62, -.22, high, .18);
  if (o.mode === 0) pullWash(c, o, g, dark, dark, draft);
  if (o.mode === 1 || o.mode === 3) petalMarks(c, g, dark, dark, high, o.mode, draft);
  if (o.mode === 1) hatchSurface(c, g, o.variation ? o.seed : 632, o.mode, draft);
  if (!side) coil(c, o, g.project, len);
  else {
    // The facing margin crosses the bud. Turn the lip out, leaving a
    // narrow highlight over a deeper red shadow below it.
    const lip = (depth) => linePoints(pt, .31, 1, -side, 0, side * depth, 46);
    shape(c, lip(0).concat(lip(.32).reverse()), dark, .52);
    shape(c, lip(0).concat(lip(.21).reverse()), mix(color, high, .58), .97);
    shape(c, lip(.02).concat(lip(.082).reverse()), high, .98);
    sweepMark(c, lip(.2).slice(9), len * .006, dark, .79, o.mode);
  }
  c.restore();
  if (o.mode === 1) dryEdge(c, edge, dark, len, g.r);
  else if (o.mode !== 3) shape(c, edge, dark, .68, Math.min(2.2, len * .005));
}
