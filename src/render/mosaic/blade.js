import { clamp, dist, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { palette } from '../craft/paths.js';
import { tiler } from './tile.js';
import { course } from './rows.js';

function dye(g,p,t,u,r) {
  const { leaf, base, dark, pale, root, reach } = p;
  const edge = Math.abs(u);
  const throat = clamp(1-t/(reach+.14)+.24*(r()-.5));
  const fold = Math.cos(10*u+3*t+(g.form?.phase ?? 0));
  let tone = .19+fold*.21-.69*edge**3-.21*u+.19*(r()-.5);
  if (leaf) tone = .05-.42*u-.21*edge+(edge<.1 ? .48 : 0);
  if (g.shaft) tone = .03-.34*u;
  if (g.rose && g.rose.side*u<-.65) tone+=.46*t;
  let shade = mix(base,tone>0?pale:dark,clamp(Math.abs(tone)));
  if (!leaf) {
    shade = mix(shade,root,throat*(1-.56*edge));
    if (g.mark==='amber') shade=mix(shade,t<.7?'#e14f04':'#fff97b',r()**2*.49);
    if (g.mark==='spots' && t>.24 && t<.65 && r()<.11) shade = '#95234b';
  }
  return shade;
}

// Inset each successive pair of contours along the stroke as well as
// across it. Successive rows end sooner instead of all meeting at one tip.
export function mosaic(c,o,g,r,draft) {
  const kit = tiler(c,o,g.detailSeed ?? (o.variation?o.seed:632),draft);
  const { size, tile, joint, grout } = kit;
  const p = palette(g,o);
  let span=0;
  for (let i=0;i<=24;i++) span=Math.max(span,dist(g.pt(i/24,-1),g.pt(i/24,1)));
  // Bound live previews and extremely large, off-sheet strokes.
  const pitch = Math.max(size,Math.sqrt(span*g.len/18500),draft ? g.len/38 : 0);
  const rows = clamp(Math.round(span/pitch),1,120);
  const shorten = g.shaft ? 0 : Math.min(.91,span/g.len);
  const steps = clamp(Math.max(g.steps || 0,Math.ceil(Math.max(g.len,span)*1.42/pitch)),8,4096);
  // Only the shaft has extra silhouettes, such as the hooks on a rose.
  shape(c,g.edge,g.shaft ? p.dark : grout);
  c.save();
  c.clip();
  if (g.shaft) {
    shape(c,Array.from({length:2*steps+2},(_,i)=>
      i<=steps ? g.pt(i/steps,-1) : g.pt((2*steps+1-i)/steps,1)),grout);
  }
  const rail = (u) => {
    const f = (1-Math.abs(u))*shorten;
    const shift = (r()-.5)*.29/rows;
    return Array.from({length:steps+1},(_,i)=>{
      const s=i/steps;
      const t=g.shaft?s:(1-Math.cos(s*pi))*.5;
      const wobble = i && i<steps ? (r()-.5)*.43/rows : 0;
      const side = Math.abs(u)===1 ? u*1.012 : u+wobble+shift;
      const [x,y] = g.pt(t,side);
      if (!f) return [x,y];
      const from = g.pt(t,0), to = g.pt(.5*f+(1-f)*t,0);
      return [x+to[0]-from[0], y+to[1]-from[1]];
    });
  };
  let a = rail(-1);
  for (let i=0;i<rows;i++) {
    const b=rail(2*(i+1)/rows-1);
    const u=(2*i+1)/rows-1;
    course(a,b,pitch*(g.shaft?1.15:1.04),r,(path,v,w)=>{
      const t = g.shaft ? v : .5-.5*Math.cos(pi*v)*(1-(1-Math.abs(u))*shorten);
      tile(path,dye(g,p,t,u,r),w);
    });
    a=b;
  }
  c.restore();
  const rim = Math.min(span*.19,joint);
  if (rim > .01) shape(c,[...g.edge,g.edge[0]],grout,1,rim);
}
