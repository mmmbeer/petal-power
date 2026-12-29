import { clamp, interpolate, mix } from '../../core/math.js';
import { dot, shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { paintThroat } from '../pigment.js';
import { closed, ground, level, offset, palette, pointOn, trace, track, veins } from './paths.js';

export function pressed(c,o,g,r,draft) {
  const dry = level(o,'dryness');
  const { base, leaf, root, pale, dark, width } = palette(g,o);
  const brown = mix(dark,'#793e12',.32*dry);
  const edge = g.edge.map(([x,y],i) => {
    const d = Math.min(2.7,width*.036)*dry;
    return [x+d*(.5-r()+.47*Math.sin(i*.6)),y+d*(.5-r()+.47*Math.sin(i*.53))];
  });
  ground(c,g,[[0,root],[.28,base],[.63,mix(base,pale,leaf ? .28 : .65)],[.91,base],[1,dark]],edge);
  if (!leaf && !g.rose) paintThroat(c,o,g,root,pale);
  const {veins: ribs,spots} = veins(g,o);
  const w = clamp(width*.016,.65,2.9);
  for (const {points,major} of ribs) {
    const path = pointOn(g,points);
    const size = w*(major ? 1 : .42);
    sweepMark(c,path,size,brown,.75,12);
    sweepMark(c,offset(path,-size*.73,-size*.55),size*.85,pale,.81,12);
    if (draft || g.shaft) continue;
    // Fork a finer branch off the parent. The last fork runs along the
    // adjacent vein to suggest the mesh visible through the flattened blade.
    for(let j=2;j<points.length-3;j+=2) {
      const [a,b] = points[j], [d,e] = points[j+3];
      const sign = j%4 ? -1 : 1;
      const branch = trace(9,t => {
        const k = .67*t + .33*t*t;
        return g.pt(clamp(a+(d-a)*k+sign*t*.026),b+(e-b)*k+sign*t*(.15-.044*t));
      });
      sweepMark(c,branch,w*.46,brown,.49,12);
    }
  }
  const creases = g.shaft ? 4 : clamp(Math.round(width*.38),8,draft ? 16 : 88);
  for(let j=0;j<creases;j++) {
    const side = 2*r()-1, start = r()*.93, n = g.shaft ? 22 : 14;
    const end = Math.min(1,start+.12+r()*.42);
    const path = trace(n,t => g.pt(start+t*(end-start),side+.047*Math.sin(6*t+j)+.014*r()));
    shape(c,offset(path,1.1,.8),brown,dry*(.055+r()*.18),w*(1+2*r()));
    shape(c,path,'#fff8d2',dry*(.08+r()*.15),w*(1+r()));
  }
  if (g.shaft) shape(c,track(g,-.63),brown,.53,w);
  for (const [t,u,d] of spots) dot(c,...g.pt(t,u),width*.05*d,root,.82);
  for(let i=0;i<edge.length;i+=7) {
    const p = interpolate(edge[i],edge[(i+1)%edge.length],r());
    dot(c,...p,w*2.6*r(),brown,.23*dry);
  }
  shape(c,closed(edge),brown,.31*dry,w*4.4);
  shape(c,closed(edge),dark,.79,w*1.55);
}
