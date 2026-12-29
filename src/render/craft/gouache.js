import { clamp, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { paintThroat } from '../pigment.js';
import { ground, level, palette, pointOn, trace, track, veins } from './paths.js';

// Paint a fan of separated bristle bundles. Pressure splays the tips on
// contact, then runs out unevenly as the painter lifts the brush.
function pull(c,point,color,w,r,texture,draft,steps) {
  const drag = r()*.68-.34;
  const rail = (u,start,end) => trace(steps,s=>{
    const t = start+s*(end-start);
    const spread = (.22+.85*Math.max(0,Math.sin(pi*(.06+.94*t)))**.6)*(1-.48*t);
    return point(t,u*spread + drag*t);
  });
  shape(c,rail(-1,0,1).concat(rail(1,1,0)),color,.93);
  if (!texture || draft) return;
  const bristles = clamp(Math.ceil(w*.48),4,16);
  const light = mix(color,'#fffada',.51), dark = mix(color,'#4c192f',.36);
  for(let j=0;j<bristles;j++) {
    const u = (j+.5)/bristles*2.56-1.28;
    const end = r()<.53 ? 1 : .4+.6*r();
    const path = rail(u,r()*.32,end);
    shape(c,path,r()<.54 ? light : dark,texture*(.23+.4*r()),w*(.026+.081*r()));
  }
}

export function gouache(c,o,g,r,draft) {
  const { leaf, base, pale, root, dark, width, reach } = palette(g,o);
  const texture = level(o,'bristles');
  const edge = g.edge.map(([x,y])=>[x+texture*(r()-.5)*2.3,y+texture*(r()-.5)*2.3]);
  ground(c,g,[[0,root],[.33,dark],[.66,base],[1,base]],edge);
  if (!leaf && !g.rose) paintThroat(c,o,g,root,pale);
  const count = g.shaft ? 4 : clamp(Math.round(width*.094),7,19);
  for (let pass=0;pass<(g.shaft ? 1 : 2);pass++) {
    for(let j=0;j<count;j++) {
      const side = -1+(j+r())*2/count;
      const half = (1.15+.85*r())/count;
      const k = Math.sin(pi*side*2.4+(g.form?.phase ?? 0));
      const start = g.shaft ? 0 : pass ? 1-.27*r()**2 : r()*.11;
      const end = g.shaft ? 1 : pass ? .22+.49*r() : .58+.41*r();
      const ink = pass ? mix(base,pale,.29+r()*.6) :
        mix(base,side<0 ? pale : dark,.11+.41*r());
      pull(c,(t,u) => g.pt(start+(end-start)*t, side+half*(u+k*Math.sin(pi*t)*1.1)),
        ink,half*width,r,texture,draft,g.steps || 16);
    }
  }
  if (!draft && !g.shaft) {
    for (let i=0;i<count*3;i++) {
      const u = r()*1.9-.95, t = .63+.37*r();
      const end = t-r()*.3;
      const path = trace(9,f => g.pt(t+(end-t)*f,u+.047*Math.sin(4*f+i)));
      sweepMark(c,path,width*(.007+.023*r()),i%3 ? pale : dark,.68*texture,15);
    }
  }
  if (g.shaft) {
    shape(c,track(g,.7),dark,.69,width*.18);
    return;
  }
  const {veins: ribs,spots} = veins(g,o);
  for(const {points,major} of ribs) {
    if (!major && !leaf) continue;
    const path = pointOn(g,points);
    const light = leaf ? pale : mix(root,pale,.32);
    if (leaf) {
      sweepMark(c,path,width*(major ? .041 : .021),light,.87,15);
    } else {
      const tip = clamp(Math.ceil((reach+.17*r())*path.length*1.54),3,path.length);
      sweepMark(c,path.slice(0,tip),width*(.026+.048*r()),root,.89,15);
      sweepMark(c,path.slice(1,tip+1),width*.018,light,.95,15);
    }
  }
  for (const [t,u,d] of spots) {
    sweepMark(c,[g.pt(t,u),g.pt(t+.063*d,u-.024)],d*width*.041,root,.98,15,.44);
  }
}
