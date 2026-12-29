import { clamp, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { closed, ground, level, offset, palette, pointOn, spiral, trace, track, veins } from './paths.js';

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

export function strip(c, o, path, width, ink) {
  // The paper edge catches light above the darker vertical wall.
  const h = level(o,'paperHeight')*Math.min(4.1,width*1.08);
  const w = width*(.45+.55*level(o,'stripWidth'));
  if (h) {
    shape(c, offset(path,h*.87,h*1.3),'#432335',.18,w+h*.77);
    shape(c, offset(path,h*.43,h*.72),mix(ink,'#311631',.56),.95,w+h*.59);
  }
  shape(c,path,ink,1,w);
  shape(c,offset(path,-w*.12,-w*.17),'#fff6ce',.56,w*.26);
}

export function quill(c, o, g, r, draft) {
  const { leaf, base, dark, pale, root, width } = palette(g,o);
  const w = clamp(Math.min(width*.094,g.len*.016),1.75,6.3);
  if (g.shaft) {
    strip(c,o,track(g,0),clamp(width*.92,1.4,7.5),base);
    if (width>4) strip(c,o,track(g,-.64),clamp(width*.42,1.5,5),pale);
    if (o.kind==='stem') strip(c,o,closed(g.edge),clamp(width*.23,1.1,3),base);
    return;
  }
  // A loose roll pinched toward the root. Move the eye off center while
  // keeping each turn inside the next. Leaves get two pointed ends.
  const density = level(o,'turns');
  const turns = clamp(1 + density*clamp(width/(w*2.65),1.5,10),1,16);
  const shift = leaf ? .035 : .155+r()*.12;
  const lean = (r()-.5)*.43;
  const steps = Math.ceil(turns*(draft ? 22 : 52));
  const roll = trace(steps, f => {
    const a = 2*pi*turns*f - pi/2;
    const theta = a + (leaf ? 0 : 1.14*f);
    const x = Math.cos(theta)*f, y = Math.sin(theta)*f;
    const t = .5 + shift*(1-f) + .48*y + .08*x*(1-f);
    const s = .9*x/Math.sqrt(1-.88*y*y) + lean*(1-f) + .21*y*(1-f);
    return g.pt(t,s);
  });
  c.save();
  shape(c,g.edge,base,0);
  c.clip();
  const inner = leaf ? pale : mix(pale,root,.38);
  const split = Math.ceil(steps*.48);
  strip(c,o,roll.slice(0,split+1),w,inner);
  strip(c,o,roll.slice(split),w,mix(base,pale,.19));
  const pinch = g.rose?.side || 1;
  const fold = trace(52,t=>g.pt(t,pinch*(.61+.27*Math.sin(pi*t))));
  strip(c,o,fold,w*.8,dark);
  if (leaf) strip(c,o,track(g,0),w*.62,base);
  if (!leaf) for (const [t,u,d] of veins(g,o).spots.slice(0,9)) {
    const [x,y] = g.pt(t,u);
    strip(c,o,spiral((a,b)=>[x+w*d*a,y+w*d*b],1.2),w*.51,root);
  }
  c.restore();
  strip(c,o,closed(g.edge),w*1.27,mix(base,dark,.25));
}
