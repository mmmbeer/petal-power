import { clamp, dist, interpolate, mix } from '../../core/math.js';
import { shape } from '../canvas.js';
import { closed, level } from './paths.js';

// Each station is a needle hole. Work from one hole to the one two ahead,
// then come up beside the intervening hole. The final stitch wraps the join.
export function stations(points, step, tolerance) {
  if (points.length < 2 || !(step > 0)) return [];
  const path = closed(points);
  const lengths = [0];
  for (let i = 1; i < path.length; i++)
    lengths.push(lengths[i-1] + dist(path[i-1], path[i]));
  const length = lengths.at(-1);
  if (!length) return [];
  function sample(d) {
    let lo = 0, hi = path.length - 1;
    while (hi - lo > 1) {
      const i = (lo + hi) >> 1;
      if (lengths[i] < d) lo = i;
      else hi = i;
    }
    return interpolate(path[lo], path[hi], (d-lengths[lo]) / (lengths[hi]-lengths[lo] || 1));
  }
  const count = clamp(Math.round(length / step), 4, 1600);
  const holes = [path[0]];
  // Test the arc against the chord so tight lobes and notches get shorter
  // stitches. Spacing is independent of the density of the source vertices.
  function advance(a, b, end, depth) {
    const mid = (a + b) / 2;
    const p = sample(mid);
    if (depth && dist(p, interpolate(holes.at(-1), end, .5)) > tolerance) {
      advance(a, mid, p, depth-1);
      advance(mid, b, end, depth-1);
    } else holes.push(end);
  }
  for (let i = 1; i <= count; i++) {
    const a = length*(i-1)/count, b = length*i/count;
    advance(a, b, i === count ? path.at(-1) : sample(b), 2);
  }
  holes.pop();
  return holes;
}

export function stemStitch(c, o, edge, ink, weight, draft = false, alpha = 1) {
  const width = Math.min(24, weight * level(o, 'outlineWidth'));
  if (width <= 0 || edge.length < 2) return;
  const path = closed(edge);
  const dark = mix(ink, '#241022', .56);
  const light = mix(ink, '#fffada', .65);
  const sheen = level(o, 'sheen');
  // The foundation sits below the overlapping lengths of floss.
  if (!draft && width > 1) shape(c, path, dark, alpha*.15, width*1.46);
  shape(c, path, dark, alpha*.80, width*1.13);
  if (draft || width < .55) {
    shape(c, path, ink, alpha, width*.84);
    return;
  }
  const step = Math.max(1.8, weight*1.58) * (.43 + .57*level(o, 'stitchLength'));
  const holes = stations(edge, step, width*.15);
  if (holes.length < 3) return;
  const count = holes.length;
  const shade = mix(dark,ink,.48);
  const high = mix(ink,light,.52*sheen);
  for (let i = 0; i < count; i++) {
    const a = holes[i], b = holes[(i+1)%count];
    const d = holes[(i+2)%count];
    const len = dist(a,d);
    if (len < 1e-6) continue;
    const nx = (a[1]-d[1])/len, ny = (d[0]-a[0])/len;
    const lean = Math.min(len*.17,width*.36);
    // A tapered bundle emerges beside the preceding strand, crosses the
    // crest, then narrows where it dives under the next turn of floss.
    const rails = [[],[],[],[],[],[]];
    for (let j=0; j<=8; j++) {
      const t = j/8, swell = Math.sin(Math.PI*t);
      const [x,y] = t < .5 ? interpolate(a,b,t*2) : interpolate(b,d,t*2-1);
      const bias = lean*(t*2-1) + width*swell*.06;
      const radius = width*(.075+.355*Math.sqrt(swell));
      const positions = [-1,1,-.83,.73,-.50+.24*t,.07+.24*t];
      for (let k=0; k<rails.length; k++) {
        const z = bias + positions[k]*radius;
        rails[k].push([x+nx*z,y+ny*z]);
      }
    }
    const [back,front,left,right,ply,crest] = rails;
    shape(c,back.concat(front.reverse()),shade,alpha);
    shape(c,left.concat(right.reverse()),ink,alpha);
    if (sheen) {
      shape(c,ply.concat(crest.reverse()),high,alpha);
      shape(c,ply.slice(3,6),light,alpha*.47*sheen,width*.095);
    }
  }
}
