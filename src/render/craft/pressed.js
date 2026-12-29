import { clamp, dist, interpolate, mix, pi, randomSource } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { paintThroat } from '../pigment.js';
import { closed, ground, level, offset, palette, pointOn, trace, track, veins } from './paths.js';

const independent = r => randomSource(Math.floor(r()*4294967296));
const tissue = (ink, loss) => ink + Math.round(255*clamp(1-loss)).toString(16).padStart(2,'0');

// A pressed blade shrinks unevenly. Keep neighboring edge points together
// and fold short sections inward instead of scattering independent dots.
function margin(g,width,dry,r) {
  const amount=Math.min(width*.045,3.4)*dry;
  const n=g.edge.length;
  let pull=0;
  return g.edge.map(([x,y],i)=>{
    const a=g.edge[(i+n-1)%n], b=g.edge[(i+1)%n];
    const scale=amount/(dist(a,b)||1);
    pull=.79*pull+.72*(r()-.5);
    const d=(pull+.29*(r()-.5))*scale;
    return [x+(a[1]-b[1])*d,y+(b[0]-a[0])*d];
  });
}

// Chlorophyll dulls toward olive. Light enters through the middle of a
// thin petal while the overlapping folds near its tip retain more color.
function membrane(c,o,g,p,r,dry,edge) {
  const transmission=level(o,'translucency');
  const {leaf,base,root,dark}=p;
  if (leaf) {
    const green=mix(base,'#796927',.27*dry);
    const straw=mix(green,'#d8bd60',.1+.19*dry);
    ground(c,g,[[0,mix(dark,'#64481e',.38*dry)],[.34,green],
      [.72,tissue(straw,.09*transmission)],[1,mix(green,dark,.53)]],edge);
    return;
  }
  const thin=.15+.18*r();
  const middle=mix(base,'#fff3da',(.31+.29*r())*Math.min(dry,1.4));
  ground(c,g,[[0,mix(root,dark,.51)],[.19,base],
    [.45,tissue(middle,thin*transmission*.71)],
    [.72,tissue(middle,thin*transmission)],[.94,mix(base,dark,.14)],[1,dark]],edge);
  if (!g.rose) paintThroat(c,o,g,root,p.pale);
}

// Daughter veins share the parent's tangent at the fork. Carry color
// farther toward the rim on petals, across the midrib on leaves.
function vascular(c,g,ribs,p,r,ink,w,draft) {
  if (p.leaf && !g.shaft && !draft && p.width>15) {
    // Short, bowed cross veins join adjacent secondaries. Never bridge the
    // two halves of the blade or cross a gap between compound leaflets.
    for (let i=2;i<ribs.length;i++) {
      const a=ribs[i-1].points, b=ribs[i].points;
      if (a[8][1]*b[8][1]<=0) continue;
      for (let j=2+Math.floor(3*r());j<14;j+=2+Math.floor(3*r())) {
        const [t,u]=a[j], [x,y]=b[j+Math.floor(3*r())-1];
        const bow=.045+.068*r();
        const arc=trace(8,v=>g.pt(t+(x-t)*v,u+(y-u)*v+bow*Math.sin(pi*v)*Math.sign(u)));
        sweepMark(c,arc,w*.37,ink,.24,12,.37);
        sweepMark(c,offset(arc,-w*.36,-w*.19),w*.29,p.pale,.35,12,.32);
      }
    }
  }
  for (const {points,major} of ribs) {
    const path=pointOn(g,points);
    const midrib=p.leaf && major;
    const size=w*(midrib ? 1.51 : major ? .62 : .53)*(.73+.48*r());
    sweepMark(c,path,size*1.74,ink,midrib ? .43 : .17,12);
    sweepMark(c,path,size,ink,.58,12,.22);
    sweepMark(c,offset(path,-size*.61,-size*.49),size*.76,p.pale,midrib ? .89 : .57,12);
    if (draft || g.shaft || midrib || p.width<9) continue;
    const parallel=Math.abs(points[0][1])>.01 && p.leaf;
    for (let j=1+Math.floor(3*r());j<points.length-3;j+=2+Math.floor(3*r())) {
      const [a,b]=points[j], [d,e]=points[j+3];
      const turn=(r()<.5 ? -1 : 1)*(.048+.12*r());
      const reach=.73+.56*r();
      const branch=trace(9,t=>{
        const s=t*reach, bend=turn*t*t*(2-t);
        return g.pt(clamp(a+(d-a)*s+(p.leaf && !parallel ? bend*.58 : 0)),
          b+(e-b)*s+(p.leaf && !parallel ? 0 : bend));
      });
      sweepMark(c,branch,w*(.23+.21*r()),ink,.24+.28*r(),12);
    }
  }
}

// Bundles of fine parallel fibers crease together. The paired dark fold
// and pale ridge meet at both ends, with a few deeper folds at the lip.
function pleats(c,g,p,r,ink,w,dry,draft) {
  const n=g.shaft ? 3 : clamp(Math.round(p.width*.31),6,draft ? 9 : 44);
  for (let i=0;i<n;i++) {
    const side=(i+r())/n*2-1;
    const lip=!p.leaf && r()<.51;
    // Start some creases on the side margin, where a petal can fold
    // over itself as the press closes, and others in the interior.
    const flank=lip && Math.abs(side)>.46;
    const start=flank ? .69+.29*r() : lip ? .88+.12*r() : r()*.75;
    const end=lip ? start-(.1+.38*r()) : Math.min(1,start+.17+.51*r());
    const bow=(r()-.5)*.17, phase=pi*2*r();
    const depth=(lip ? 1.35 : .77)*(.48+.91*r());
    const gap=Math.min(.079,depth*w/p.width);
    const line=s=>trace(19,t=>{
      const arch=Math.sin(t*pi);
      const lateral=side+(flank ? (Math.sign(side)-side)*(1-t)**2 : 0)+(bow+.016*Math.sin(phase+12*t)+gap*s)*arch;
      return g.pt(start+(end-start)*t,lateral);
    });
    const ridge=line(0);
    shape(c,ridge.concat(line(2.8).reverse()),ink,dry*.14*depth);
    shape(c,ridge.concat(line(-1.6).reverse()),p.pale,dry*.23*depth);
    sweepMark(c,ridge,w*.44*depth,ink,.32*dry,12);
    if (!draft && !g.shaft) {
      for (let j=0;j<4;j++)
        shape(c,line((r()-.5)*6.5),r()<.53 ? ink : p.pale,(.055+.095*r())*dry,w*(.28+.5*r()));
    }
  }
}

function curledEdge(c,edge,p,r,ink,w,dry) {
  const rim=closed(edge);
  // Concentrated color follows the actual silhouette, including clefts.
  for (const size of [13,8,4,2]) {
    shape(c,rim,ink,(p.leaf ? .058 : .107)*dry,w*size);
  }
  const n=edge.length;
  for (let i=0;i<n;) {
    const span=Math.min(n-i,4+Math.floor(r()*22));
    const arc=rim.slice(i,i+span+1);
    const depth=w*(.53+3.2*r())*dry;
    if (span>1 && depth>0) {
      sweepMark(c,arc,depth,ink,.28+.38*r(),12);
      if (r()<.62) {
        const start=arc[Math.floor(span*r())];
        const chord=interpolate(arc[0],arc.at(-1),.5);
        const end=interpolate(start,chord,.12+.28*r());
        sweepMark(c,[start,interpolate(start,end,.43),end],depth*.68,'#78391c',.28,12);
      }
    }
    i+=span+Math.floor(r()*7);
  }
  shape(c,rim,ink,.45+.19*dry,w*.96);
}

export function pressed(c,o,g,r,draft) {
  const dry=level(o,'dryness'), p=palette(g,o);
  const {leaf,width,dark}=p;
  const ink=mix(dark,leaf ? '#473511' : '#40142a',.22*dry);
  const w=clamp(width*.016,.63,2.6);
  const edge=margin(g,width,dry,independent(r));
  membrane(c,o,g,p,independent(r),dry,edge);
  const {veins:ribs,spots}=veins(g,o);
  vascular(c,g,ribs,p,independent(r),ink,w,draft);
  pleats(c,g,p,independent(r),ink,w,dry,draft);
  if (g.shaft) {
    shape(c,track(g,-.63),ink,.61,w);
    shape(c,track(g,.47),'#ba9b51',.46*dry,w*.64);
    return;
  }
  // Keep the freckles distinct from the lighter throat. Stretch them
  // with the petal so that a tilted or narrowed lily retains its markings.
  const freckle=mix(ink,'#511029',.64);
  for (const [t,u,d] of spots) {
    if (o.bloom && g.form.pattern==='spray' && o.bloom.form!=='speckled') continue;
    const blot=trace(12,s=>{
      const a=2*pi*s;
      return g.pt(t+.011*d*Math.cos(a),u+.034*d*Math.sin(a)+.008*Math.cos(2*a));
    });
    shape(c,blot,freckle,.76);
    shape(c,blot.slice(1,7),ink,.34*dry,.65*w);
  }
  curledEdge(c,edge,p,r,ink,w,dry);
}
