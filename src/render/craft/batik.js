import { clamp, mix } from '../../core/math.js';
import { dot, shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { paintThroat } from '../pigment.js';
import { closed, ground, level, palette, pointOn, track, veins } from './paths.js';

export const resist = '#fff1c6';

export function batik(c,o,g,r) {
  const { leaf, base, pale, root, dark, width } = palette(g,o);
  const flow = level(o,'wax');
  const nib = Math.min(width*.31,clamp(g.len*.011,1.42,6.5))*flow;
  const bath = mix(base,leaf ? '#005869' : '#661451',.28);
  ground(c,g,[[0,root],[.28,dark],[.51,bath],[.83,base],[1,pale]]);
  if (!leaf && !g.rose) paintThroat(c,o,g,root,pale);
  const {veins: ribs, spots} = veins(g,o);
  for (const {points,major} of ribs) {
    const path = g.shaft ? track(g,-.38) : pointOn(g,points);
    const w = nib*(major ? .62 : .31);
    sweepMark(c,path,w*2.65,bath,.76,14);
    if (!w) continue;
    // A loaded canting leaves a round pool where each wax line starts.
    if (g.shaft) {
      shape(c,path,resist,.79,w);
      continue;
    }
    const drawn = leaf ? path : path.slice(2,Math.floor(path.length*(.7+r()*.3)));
    sweepMark(c,drawn,w,resist,.99,14);
    dot(c,...drawn[0],w*1.32,resist);
    if (major && !spots.length) {
      for (let j=0;j<3;j++) {
        const p = points[points.length-1-j];
        dot(c,...g.pt(p[0],p[1]+.057),w*(1.08-.23*j),resist,.97);
      }
    }
  }
  for (const [t,u,d] of spots) {
    const p = g.pt(t,u);
    if (nib) dot(c,...p,d*width*.043+nib*.5,resist);
    dot(c,...p,d*width*.043,root);
  }
  if (!nib) return;
  shape(c,closed(g.edge),dark,.56,nib*3.8);
  shape(c,closed(g.edge),resist,1,nib*2);
  for (let j=0;j<g.edge.length-7;j+=9)
    shape(c,g.edge.slice(j,j+8),resist,.95,nib*(1.85+.91*r()));
}
