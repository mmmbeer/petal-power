import { clamp, dist, mix, pi } from '../../core/math.js';
import { gradient, shape } from '../canvas.js';
import { trace } from './paths.js';

// Project into the petal's own crosswise (u) and lengthwise (v) frame.
// With a turn, each row is a straight line v = y + (slant + turn*y)*u.
// Limit convergence to keep rows in order even on very wide, folded petals.
export function satinRows({ origin, tip, edge }, gauge, draft = false, slant = 0, turn = 0) {
  const length = dist(origin, tip);
  if (!length) return [];
  const dx = (tip[0]-origin[0])/length, dy = (tip[1]-origin[1])/length;
  let extent = 0;
  const outline = edge.map(([x, y]) => {
    x -= origin[0];
    y -= origin[1];
    const u = y*dx - x*dy;
    extent = Math.max(extent, Math.abs(u));
    return [u, x*dx + y*dy];
  });
  const fan = clamp(turn / length, -.34 / (extent || 1), .34 / (extent || 1));
  let low = Infinity, high = -Infinity;
  for (const p of outline) {
    const y = (p[1] - slant*p[0]) / (1 + fan*p[0]);
    p.push(y);
    low = Math.min(low,y);
    high = Math.max(high,y);
  }
  const height = high - low;
  if (!height) return [];
  const count = clamp(Math.ceil(height / (gauge*.84)), 5, draft ? 80 : 720);
  const pitch = height / count;
  const hits = Array.from({length:count}, () => []);
  // Half-open intervals count a shared vertex once. Intersect the original
  // segment in the unwarped frame so split tips keep their exact gaps.
  let [a,b,h] = outline.at(-1);
  for (const [u,v,k] of outline) {
    const first = Math.ceil((Math.min(h,k)-low)/pitch-.5);
    const end = Math.ceil((Math.max(h,k)-low)/pitch-.5);
    for (let i=first; i<end; i++) {
      const y = low + (i+.5)*pitch, slope = slant + fan*y;
      const f = (y+slope*a-b) / (v-b-slope*(u-a));
      hits[i].push({ x: a + (u-a)*f, sign: k>h ? 1 : -1 });
    }
    a=u; b=v; h=k;
  }
  const rows = [];
  for (const [i,crossings] of hits.entries()) {
    const y = low + (i+.5)*pitch, slope = slant + fan*y;
    const point = x => {
      const v = y + x*slope;
      return [origin[0]+dx*v-dy*x, origin[1]+dy*v+dx*x];
    };
    let winding = 0, left;
    for (const { x, sign } of crossings.sort((p,q) => p.x-q.x)) {
      if (!winding) left=x;
      winding += sign;
      if (!winding && x > left + 1e-7) {
        const spacing = pitch * (1 + .5*fan*(left+x)) / Math.hypot(1,slope);
        rows.push({start:point(left),end:point(x),pitch:spacing,t:(i+.5)/count});
      }
    }
  }
  return rows;
}

export function satinFill(c, g, colors, gauge, span, shine, r, draft) {
  const {base,root,dark,pale,reach,width} = colors;
  const limit = Math.min(2.25*width, 560)*span;
  const phase = r()*2*pi;
  const lean = (r()-.5)*.24;
  const mid = g.pt(.5,0), [x,y] = g.origin;
  const bend = ((mid[0]-x)*(g.tip[1]-y) - (mid[1]-y)*(g.tip[0]-x)) / (g.len*g.len || 1);
  const turn = clamp(-3*bend + .16*Math.sin(phase),-.34,.34);
  const rows = satinRows(g,gauge,draft,lean-.52*turn,turn);
  for (const {start,end,pitch,t} of rows) {
    const length = dist(start,end);
    const dx = end[0]-start[0], dy = end[1]-start[1];
    const thickness = pitch*(1.16 + .14*r());
    const bow = Math.min(pitch*1.5,length*.09)*(.77*Math.sin(6*t+phase)+.25*(r()-.5));
    const wobble = (r()-.5)*.3;
    const point = (u, side=0) => {
      const drift = (bow*Math.sin(pi*u) + pitch*(side+wobble*(2*u-1))) / length;
      return [start[0]+u*dx-drift*dy,start[1]+u*dy+drift*dx];
    };
    // Adjacent strands share a dye shade, with a feathered change at the throat.
    const fade = clamp((t+.095*(r()-.5)) / (reach*1.22));
    const tint = mix(root,base,fade*fade*(3-2*fade));
    const band = .08*Math.sin(26*t+phase)+.05*Math.sin(71*t-phase);
    const value = (r()-.46)*.36 + band + .14*t*t;
    const ink = mix(tint,value<0 ? dark : pale,Math.abs(value));
    const row = trace(10,u=>point(u));
    if (draft) {
      shape(c,row,ink,1,thickness);
      continue;
    }
    const shadow = mix(ink,'#2d1228',.57);
    const crest = .47+.17*Math.sin(5*t+phase)+.14*(r()-.5);
    const glint = mix(ink,'#fffde4',.37*shine);
    const edge = mix(ink,shadow,.65);
    const floss = gradient(c,start,end,[
      [0,edge],[.095,ink],[crest,glint],[.91,ink],[1,edge],
    ]);
    shape(c,row,shadow,.91,thickness*1.15);
    shape(c,row,floss,1,thickness*.87);
    // A ply winds across the face of the thread. Vary its phase with each
    // needle pass instead of applying a screen-aligned texture to the flower.
    const twist = 2*pi*r(), turns = clamp(length / (pitch*15),.5,7);
    const ply = u => .22*Math.sin(twist+turns*2*pi*u);
    const fiber = trace(Math.ceil(6*turns),u=>point(u,ply(u)));
    shape(c,fiber,shadow,.39,pitch*.14);
    const glimmer = .19+.22*r();
    if (shine) {
      const high = trace(12,v=>{
        const u = clamp(crest+(v-.5)*(.24+.17*span));
        return point(u,ply(u)-.15);
      });
      shape(c,high,'#fffce6',shine*glimmer,pitch*.23);
    }
    const pieces = clamp(Math.ceil(length/(limit*(.88+.22*r()))),1,12);
    const stagger = r();
    for (let i=1; i<pieces; i++) {
      const u = (i + .83*((stagger+.618*i)%1-.5))/pieces;
      const step = Math.min(.2/pieces,thickness*.75/length);
      shape(c,[point(u-step),point(u)],edge,.63,thickness*.49);
      shape(c,[point(u),point(u+step)],pale,.35*shine,thickness*.25);
    }
  }
}
