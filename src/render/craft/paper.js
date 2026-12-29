import { clamp, dist, mix, pi } from '../../core/math.js';
import { stockOf } from '../../media/paper-stock.js';
import { gradient, shape } from '../canvas.js';
import { smoothContour } from '../ink-contour.js';
import { paperGrain } from './paper-grain.js';
import { level, offset, palette, trace, veins } from './paths.js';

function direction(o) {
  const a = (o.paperLight ?? 45)*pi/180;
  return [Math.cos(a),Math.sin(a)];
}

// A scissor cut smooths out the small ripples of a living petal. Keep the
// larger notches and lobes, and avoid rounding the end of a thin runner.
function outline(g,stock,roughness,width,r) {
  const points = g.shaft ? g.edge : smoothContour(g.edge);
  const fuzz = stock.fuzz * roughness * Math.min(1,width*.17);
  return points.map(([x,y]) => [x + (r()-.5)*fuzz, y + (r()-.5)*fuzz]);
}

function shadow(c,edge,fill,dx,dy,blur,strength) {
  c.save();
  // Canvas shadow measurements are in device pixels, even on scaled stamps.
  const scale = c.getTransform?.().a ?? 1;
  c.shadowColor = 'rgba(27,16,18,' + strength + ')';
  c.shadowOffsetX = dx*scale;
  c.shadowOffsetY = dy*scale;
  c.shadowBlur = blur*scale;
  shape(c,edge,fill);
  c.restore();
}

// A glued base makes a tight shadow. Only the free end casts the broader
// shadow. The displaced edge is the dyed cross section of the same sheet.
function mount(c,o,edge,ink,width,lift,start,end) {
  const [dx,dy] = direction(o);
  const depth = Math.min(stockOf(o).thickness,width*.35)*level(o,'paperThickness');
  if (!depth) return;
  if (lift && c.createLinearGradient && dist(start,end)>1) {
    const mask = gradient(c,start,end,[
      [0,'rgba(0,0,0,0)'],[.62,'rgba(0,0,0,.75)'],[1,'#000000'],
    ]);
    const high = Math.min(8,depth+lift);
    shadow(c,edge,mask,dx*high,dy*high,high*1.16,.40);
  }
  const side = offset(edge,dx*depth,dy*depth);
  const color = mix(ink,'#160e13',.36);
  if (width>6) shadow(c,side,color,dx*depth,dy*depth,depth*1.9,.36);
  else shape(c,side,color);
}

// Punches, paper stamens and tiny inset pieces use the same stock as the
// flower. Skip blurred shadows on the many small pollen grains.
export function paperPiece(c,o,rim,ink,width,alpha=1) {
  const [dx,dy] = direction(o);
  const caliper = stockOf(o).thickness;
  const h = Math.min(width*.22,.84)*caliper*level(o,'paperThickness');
  if (h) shape(c,offset(rim,dx*h,dy*h),mix(ink,'#120a10',.29+.09*caliper),alpha);
  shape(c,rim,ink,alpha);
  if (width>9) paperGrain(c,o,rim,rim[0],rim[Math.floor(rim.length/2)],.36,alpha);
}

// A crease changes how the sheet faces the light. A leaf has one firm
// midfold. Petals have a short pinch that relaxes toward the outside.
function score(c,g,side,position,length,amount,width) {
  if (!amount || !c.createLinearGradient) return;
  const spine = s => trace(36,t=>g.pt(t*length,position+side*s*(.35+t*.65)));
  const ridge = spine(0), start = ridge[0], end = ridge.at(-1);
  if (dist(start,end)<1) return;
  const shade = (dark,opacity) => {
    const rgb = dark ? '19,8,15' : '255,251,242';
    return gradient(c,start,end,[[0,'rgba('+rgb+','+opacity+')'],
      [.48,'rgba('+rgb+','+opacity*.8+')'],[1,'rgba('+rgb+',0)']]);
  };
  const half = (s,dark,weight) => {
    const band = ridge.concat(spine(s).reverse());
    shape(c,band,shade(dark,weight),amount);
  };
  if (g.mark==='leaf') {
    half(1.7,true,.23);
    half(-1.7,false,.12);
  } else {
    // Several tapered bands distribute the bend around a narrow score.
    for (const span of [.06,.14,.25,.41,.67,1.1]) {
      half(span,true,.034);
      half(-span,false,.019);
    }
  }
  shape(c,ridge,shade(false,.28),amount,clamp(width*.012,.5,1.25));
}

function accents(c,o,g,base,root,reach,width) {
  const pattern = g.form?.pattern;
  if (!(o.bloom && o.id===3) && g.form?.reach && !o.tulip && !g.rose && g.mark!=='fold' && o.bloom?.form!=='bell') {
    // Cut a small fan from contrasting stock. Use a few intentional points
    // instead of the rippled border of the painted throat.
    const fan = ['fan','guides','beard'].includes(pattern);
    const n = fan ? 10 : 22;
    const inset = trace(n,t => {
      const v = 2*t-1;
      const h = reach*(fan ? .79 : .71)*(1-v*v)**.5;
      return g.pt(h*(fan && Math.round(t*n)%2===0 ? .58 : 1),v*.88);
    });
    const color = mix(root,base,g.mark==='ruby' ? .33 : .17);
    paperPiece(c,o,inset,color,width*.64);
  }
  if (!['freckles','spray','chains'].includes(pattern)) return;
  for (const [t,u,d] of veins(g,o).spots) {
    const [x,y] = g.pt(t,u), size = d*width*.043;
    const disk = trace(9,a=>[x+size*Math.cos(a*2*pi),y+size*1.25*Math.sin(a*2*pi)]);
    paperPiece(c,o,disk,root,size);
  }
}

export function cutPaper(c,o,g,r) {
  const {leaf,width,root,reach} = palette(g,o);
  const stock = stockOf(o);
  const edge = outline(g,stock,level(o,'roughness'),width,r);
  // Keep the chosen sheet color. Limit the botanical pigment variations
  // and reserve stronger tonal steps for successive whorls of the rose.
  const base = mix(o.color,g.color,g.rose ? .67 : .24);
  const curl = level(o,'edgeCurl');
  const start = g.pt(0,0), end = g.pt(1,0);
  const [dx,dy] = direction(o);
  const lift = g.shaft ? 0 : Math.min(6,width*.11)*curl*stock.lift;
  mount(c,o,edge,base,width,lift,start,end);
  shape(c,edge,base);
  c.clip();
  if (curl && !g.shaft && dist(start,end)>1) {
    const middle = g.pt(.5,0), right = g.pt(.5,1);
    const incidence = ((right[0]-middle[0])*dx+(right[1]-middle[1])*dy) /
      Math.max(1,dist(right,middle));
    // A turned tip towards the lamp catches a little light. The opposite
    // tips shade themselves. Most of the surface remains a single color.
    const along = ((end[0]-start[0])*dx+(end[1]-start[1])*dy)/dist(start,end);
    if (c.createLinearGradient) {
      const turn = along>0 ? '255,250,243' : '22,10,12';
      shape(c,edge,gradient(c,start,end,[
        [0,'rgba(20,8,14,.18)'],[.43,'rgba(20,8,14,0)'],
        [.74,'rgba('+turn+',0)'],[1,'rgba('+turn+','+Math.abs(along)*.14+')'],
      ]),curl*.69);
    }
    const weight = stock.fold*curl*(.34+.66*Math.abs(incidence));
    const side = incidence>0 ? 1 : -1;
    if (leaf) score(c,g,side,0,1,weight,width);
    else if (!g.rose) {
      const spread = width/g.len;
      score(c,g,-side,(r()-.5)*.16,.64+r()*.24,weight*.84,width);
      if (spread>.35 && g.form?.pleats>=3) {
        for (const s of [-1,1]) score(c,g,-side,s*.46,.4+.17*r(),weight*.56,width);
      }
    }
  }
  paperGrain(c,o,edge,start,end,r());
  if (!leaf) accents(c,o,g,base,root,reach,width);
}
