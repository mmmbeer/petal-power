import { satinFill } from './satin.js';
import { stemStitch } from './stem-stitch.js';
import { clamp, mix, pi } from '../../core/math.js';
import { gradient, shape } from '../canvas.js';
import { ground, level, offset, palette, trace, veins } from './paths.js';

function thread(c, path, width, ink, shine, draft) {
  if (!draft) shape(c, path, mix(ink, '#201328', .65), .88, width*1.13);
  shape(c, path, ink, 1, width*.96);
  if (draft || !shine) return;
  shape(c, offset(path, -width*.15, -width*.12), '#ffffe6', shine*.28, width*.23);
  shape(c, path.slice(1,-1), '#fff9d5', shine*.14, width*.15);
}

// A French knot has a tucked entry and a raised wrap across the front.
// Work in the floret's local axes to preserve the tilt of the pollen head.
export function knot(c, o, point, size, color) {
  const gauge = size*(.46+.18*level(o,'threadWidth'));
  const shade = mix(color,'#311328',.68), shine = level(o,'sheen');
  const high = mix(color,'#ffffce',.45*shine);
  const base = trace(16,u=>point(.91*Math.cos(2*pi*u),.86*Math.sin(2*pi*u)+.06));
  shape(c,base,shade);
  // At less than one paper unit per ply only the silhouette is resolvable.
  if (gauge < 1.4) {
    shape(c,trace(7,t=>point(.56*Math.cos(5.8*t),.57*Math.sin(5.8*t))),color,1,gauge);
    if (shine) shape(c,[point(-.4,-.4),point(.08,-.53)],high,1,gauge*.5);
    return;
  }
  function wrap(path, width) {
    const floss = gradient(c,path[1],path[9],[
      [0,mix(shade,color,.58)],[.39,color],[.65,high],[1,mix(shade,color,.49)],
    ]);
    shape(c,path,shade,.98,width*1.1);
    shape(c,path,floss,1,width);
    if (!shine) return;
    for (const sign of [-1,1]) {
      const fiber = path.map(([x,y],i)=>{
        const a = path[Math.max(i-1,0)], b = path[Math.min(i+1,10)];
        const d = sign*.17*width / (Math.hypot(b[0]-a[0],b[1]-a[1]) || 1);
        return [x+(a[1]-b[1])*d, y+(b[0]-a[0])*d];
      });
      shape(c,fiber.slice(2,9),'#fff9d5',shine*.38,width*.098);
    }
  }
  wrap(trace(10,t=>point(-.67+1.19*t,.22-.75*Math.sin(t*pi))),gauge*.91);
  wrap(trace(10,t=>point(-.63+1.06*t,.03+.46*Math.sin(t*pi)-.29*t)),gauge);
  wrap(trace(10,t=>point(.17+.28*t+.17*Math.sin(t*pi),.48-.92*t)),gauge*1.03);
}

function foliage(c, g, colors, gauge, span, shine, r, draft) {
  const {base,dark,pale,width} = colors;
  const rows = clamp(Math.ceil(g.len/(gauge*.76)),6,draft ? 90 : 1450);
  const angle = Math.min(.28,span*Math.min(.22,width/g.len*1.16));
  const cross = Math.min(.12,gauge*1.32/width);
  const sides = g.shaft ? [1] : [1,-1];
  // Fishbone is worked tip first, alternating sides and crossing the midrib.
  // Satin wraps on narrow shafts use the local normal through every bend.
  for (let j=0; j<rows; j++) {
    for (const sign of sides) {
      const t = 1-(j+.5-sign*.22)/rows;
      const rise = angle*(g.shaft ? 1 : Math.sin(pi*t));
      const path = trace(8, u => g.pt(clamp(t+rise*(u-.48)),
        g.shaft ? 2.1*u-1.05 : sign*(u*(1.07+cross)-cross)));
      const ink = mix(base,sign===1 && !g.shaft ? dark : pale,.12+r()*.46);
      // The row spacing increases at one end of a turning leaf. Carry
      // enough floss to cover that end without losing the central overlap.
      const spread = g.shaft ? 1 : 1 + .37*angle*pi*Math.abs(Math.cos(pi*t));
      thread(c,path,g.len/rows*1.15*spread,ink,shine,draft);
    }
  }
}

export function embroidery(c, o, g, r, draft) {
  const colors = palette(g,o);
  const {leaf,base,dark,pale,root,width} = colors;
  const shine = level(o,'sheen');
  const gauge = clamp(Math.sqrt(width)*.53,2.4,7.4)*(.43+.57*level(o,'threadWidth'));
  const span = .43+.57*level(o,'stitchLength');
  c.save();
  ground(c,g,[[0,root],[.45,base],[.9,pale],[1,base]]);
  if (g.shaft || leaf) foliage(c,g,colors,gauge,span,shine,r,draft);
  else {
    satinFill(c,g,colors,gauge,span,shine,r,draft);
    for (const [t,u,d] of veins(g,o).spots) {
      const [x,y] = g.pt(t,u), radius = gauge*d;
      knot(c,o,(a,b)=>[x+a*radius,y+b*radius],radius,dark);
    }
  }
  c.restore();
  // Work the surface line last, straddling the edge of the clipped fill.
  const weight = Math.min(gauge*(leaf ? 1.25 : 1.54),width*(g.shaft ? .44 : .24),g.len*.07);
  stemStitch(c,o,g.edge,mix(base,dark,.50),weight,draft);
}
