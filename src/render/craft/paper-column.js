import { mix, pi, TAU } from '../../core/math.js';
import { paperPiece } from './paper.js';
import { trace } from './paths.js';

// A hibiscus has a single projecting column. Cut its base from a small
// scalloped disk and fringe a folded strip for the anthers.
export function paperColumn({c,o,R,col,accent,rot,at,shift,wobble}) {
  const cut = (rim,color,width) => paperPiece(c,o,rim,color,width*R);
  const circle = (p,r,color) => cut(trace(20,t=>shift(p,t*TAU,r)),color,r);
  const base = mix(col,'#510b35',.62);
  const disk = trace(40,t => at(rot+t*TAU, .21 + .048*Math.cos(t*10*TAU)));
  cut(disk,base,.24);
  const point = (u,t) => shift(at(rot,t),rot+pi/2,u+.068*Math.sin(t*pi));
  const rail = (s,a,b) => trace(16,t=>point(s,a+t*(b-a)));
  const strip = (u,v,a,b,color) => cut(rail(u,a,b).concat(rail(v,b,a)),color,v-u);
  strip(-.065,.065,-.04,.91,col);
  strip(-.065,-.008,-.04,.8,mix(col,accent,.38));
  const tops = [];
  for (let i=-2;i<=2;i++) {
    const x = i*.076, y = .99-.023*Math.abs(i)+wobble(.027);
    cut([point(i*.019-.014,.76),point(x-.013,y),point(x+.013,y),point(i*.019+.014,.76)],col,.028);
    tops.push(point(x,y));
  }
  for (const p of tops) circle(p,.046,mix(col,base,.36));
  for (let i=0;i<6;i++) for (const side of [-1,1]) {
    const t = .72-i*.061+side*.009, x = side*(.145+wobble(.057));
    const end = t+.076+wobble(.042);
    cut([point(.021*side,t),point(x,end-.018),point(x,end+.014),point(.021*side,t+.038)],accent,.03);
    circle(point(x,end),.033+wobble(.009),mix(accent,'#ffef88',.23));
  }
}
