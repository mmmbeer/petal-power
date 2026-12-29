import { clamp, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { closed, ground, level, offset, palette, pointOn, trace, track, veins } from './paths.js';

function cut(c, o, outline, color, depth, r) {
  const tooth = level(o,'roughness') * Math.min(2,depth*.65+.52);
  const edge = outline.map(([x,y]) => [x+tooth*(r()-.5), y+tooth*(r()-.5)]);
  if (depth > 0) {
    for (const k of [1.96,1.65,1.47,1.27,1.1,.88,.62])
      shape(c, offset(edge, depth*k*.69, depth*k), '#27132b', .09);
    shape(c, offset(edge, depth*.42, depth*.61), mix(color,'#29132a',.59));
  }
  return edge;
}

export function cutPaper(c, o, g, r) {
  const { leaf, base, dark, pale, root, width, reach } = palette(g,o);
  const curl = level(o,'edgeCurl');
  const depth = level(o,'paperThickness')*clamp(width*.14,1,4.7);
  const edge = cut(c,o,g.edge,base,depth,r);
  ground(c,g,[[0,dark],[.31,mix(base,dark,.31)],
    [.67,base],[.94,mix(base,pale,.72*curl)],[1,mix(base,pale,.3*curl)]],edge);
  // Score the sheet along a bowed crease. On the raised side, fold a
  // second sliver back over the face to expose the lighter reverse stock.
  const crease = trace(g.steps || 72,t => g.pt(t, leaf ? 0 : .14*Math.sin(pi*t)));
  const sign = g.rose?.side || 1;
  shape(c, crease.concat(track(g,sign*1.18,1,0)), dark, .39*curl);
  shape(c, crease.concat(track(g,-sign*1.18,1,0)), pale, .19*curl);
  shape(c, crease, '#fff9d9', .27*curl, clamp(width*.018,.55,2.1));
  if (g.shaft) return;
  const lip = trace(54,t => g.pt(t,sign*(1-.26*curl*Math.sin(pi*t)**1.7)));
  // Bend the stock toward the crease. Each increasingly narrow plane
  // catches a little more light, falling off on the opposite face.
  for (let i=1;i<=12;i++) {
    const a = i/13;
    const raised = trace(38,t=>g.pt(t,sign*(1-a*.85)*Math.sin(pi*t)**.55));
    const dipped = trace(38,t=>g.pt(t,-sign*(1-a*.8)*Math.sin(pi*t)**.58));
    shape(c,raised.concat(crease.slice().reverse()),dark,curl*.036);
    shape(c,dipped.concat(crease.slice().reverse()),'#fffad8',curl*.041);
  }
  const turn = lip.concat(track(g,sign*1.2,1,0));
  shape(c, offset(turn,-depth*.5,depth*.5),dark,.47*curl);
  shape(c, turn,pale,.84*curl);
  const {veins: ribs, spots} = veins(g,o);
  if (leaf) {
    for (const vein of ribs) {
      if (vein.major) continue;
      const path = pointOn(g,vein.points);
      sweepMark(c,path,width*.027,dark,.58,11);
      sweepMark(c,offset(path,-.8,-1),width*.018,pale,.8,11);
    }
  } else if (g.form?.reach && !g.rose && !o.tulip) {
    const patch = trace(58,t => {
      const v = 2*t-1;
      const height = reach * (1-v*v)**.57 * (.91+.09*Math.sin(v*15));
      return g.pt(height,v*.91);
    });
    shape(c,offset(patch,0,depth),dark,.62);
    shape(c,patch,root);
  }
  for (const [t,u,d] of spots) {
    const [x,y] = g.pt(t,u);
    const disk = trace(8,a => [x+d*width*.042*Math.cos(a*2*pi),y+d*width*.061*Math.sin(a*2*pi)]);
    shape(c,offset(disk,.5,.9),dark,.7);
    shape(c,disk,root);
  }
  shape(c,closed(edge),'#fff3d2',.7,depth*.65+.36);
}
