import { TAU, clamp, dist, interpolate, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { closed, level, offset, palette, spiral, trace, track, veins } from './paths.js';

export function strip(c, o, path, width, ink) {
  // The paper edge catches light above the darker vertical wall.
  const h = level(o,'paperHeight')*Math.min(5.8,width*1.21);
  const w = width*(.45+.55*level(o,'stripWidth'));
  if (h) {
    shape(c, offset(path,h*.84,h*1.24),'#432335',.20,w+h*.88);
    shape(c, offset(path,h*.45,h*.75),mix(ink,'#311631',.47),.96,w+h*.72);
  }
  shape(c,path,ink,1,w);
  shape(c,offset(path,-w*.19,-w*.28),'#fff6ce',.59,w*.27);
}

// The two sampled margins include the actual tooth, notch or pleat. A loose
// winding rounds these off. The last windings press against the paper casing.
function margin(points) {
  const n = points.length - 1;
  const smooth = points.map((p, i) => {
    const radius = Math.min(8, i, n-i);
    let x = 0, y = 0;
    for (let j=-radius; j<=radius; j++) {
      x += points[i+j][0];
      y += points[i+j][1];
    }
    return [x/(2*radius+1), y/(2*radius+1)];
  });
  return (index, pressure) => {
    const i = Math.min(n-1, Math.floor(index)), u = index-i;
    return interpolate(interpolate(smooth[i],smooth[i+1],u),
      interpolate(points[i],points[i+1],u),pressure);
  };
}

// Unroll a disk into the space between the two margins. Divide by the
// disk's local half-chord first, so the blade supplies the taper only once.
export function coilFrame(g, shift = 0, lean = 0) {
  const left = margin(g.left), right = margin(g.right);
  const n = g.left.length-1;
  const pinch = g.rose ? .12 : clamp(1.14-1.45*g.w, .33, .92);
  return (x,y) => {
    const chord = Math.sqrt(Math.max(0,1-y*y));
    const side = chord ? x/chord : 0;
    // Move the eye toward the round end while keeping both tips fixed.
    const q = y+2*shift*chord*chord;
    const crease = q < 0 || g.mark === 'leaf' ? pinch : .32*pinch;
    const t = clamp(.5+.5*q*(1+crease*Math.abs(q)*(1-Math.abs(q))));
    const index = n*(g.rose ? t : Math.acos(1-2*t)/pi);
    const r2 = clamp(x*x+y*y);
    const u = clamp(.5+.5*(side+lean*(1-r2)));
    return interpolate(left(index,r2**3),right(index,r2**3),u);
  };
}

export function looseCoil(point, turns, draft) {
  // Tight at the eye and at the glued end, looser in between. Complete a
  // whole number of turns so that the tail meets the casing at the pinch.
  return trace(turns*(draft ? 36 : 96), f => {
    const a = TAU*turns*f;
    const radius = f-.026*Math.sin(TAU*f);
    return point(radius*Math.sin(a),-radius*Math.cos(a));
  });
}

// A folded comb leaf has a row of loops on either side of the spine.
// Run each return back to the fold, then bind the pair in nested wraps.
function combLeaf(c,o,g,w,turns,base,pale,draft) {
  const point = coilFrame(g);
  const wraps = Math.max(1,Math.round(turns*.34));
  const span = 1-(wraps+.68)/Math.max(3,turns);
  const loops = clamp(Math.round(span*g.len/(w*5.8)*level(o,'turns')),3,34);
  const inner = mix(base,pale,.5);
  for (const sign of [-1,1]) {
    const path = trace(loops*(draft ? 10 : 22), f => {
      const phase = pi*(f*loops%1);
      const rise = Math.sin(phase);
      const y = (Math.floor(f*loops)+(1-Math.cos(phase))*.5)*2/loops-1;
      const q = y+.32*(1-y*y)*rise;
      return point(sign*span*Math.sqrt(Math.max(0,1-q*q))*rise,span*q);
    });
    strip(c,o,path,w,inner);
  }
  strip(c,o,trace(64,t=>point(0,t*2-1)),w,base);
  for (let i=wraps;i>0;i--) {
    const r = 1-i/Math.max(3,turns);
    strip(c,o,trace(draft?40:120,t=>point(r*Math.sin(TAU*t),r*Math.cos(TAU*t))),w,base);
  }
}

function winding(c,o,g,w,turns,base,pale,root,r,draft) {
  const leaf = g.mark === 'leaf';
  const shift = g.rose ? -.024 : leaf ? .025 : .076+.063*r();
  const point = coilFrame(g,shift,(r()-.5)*.4);
  const roll = looseCoil(point,turns,draft);
  const eye = leaf ? mix(base,pale,.76) : mix(pale,root,.4);
  const split = Math.round((roll.length-1)*(.34+.085*r()));
  strip(c,o,roll.slice(0,split+1),w,eye);
  strip(c,o,roll.slice(split),w,mix(base,pale,.1));
}

// Wind a tight roll up to the scalloped receptacle or the tilted oval
// of a rose bud. Use the sampled rim instead of a circumscribed circle.
export function quillDisk(c,o,rim,center,width,ink) {
  o.quillRims?.push(rim);
  const w = clamp(width*.53,.56,4);
  const turns = 1+Math.round(level(o,'turns')*clamp(width/(w*1.78)-1,1,26));
  const roll = trace(turns*rim.length, f => {
    const i = Math.round(f*turns*rim.length)%rim.length;
    return interpolate(center,rim[i],f);
  });
  strip(c,o,roll,w,ink);
  if (width>3) strip(c,o,closed(rim),w,mix(ink,'#301024',.42));
}

export function quillFold(c,o,rim,path,width,ink) {
  o.quillRims?.push(rim);
  const w = clamp(width*.64,.56,4);
  const wraps = Math.round(level(o,'turns')*clamp(width/(w*2)-1,0,18));
  strip(c,o,path(0),w,ink);
  for (let i=1;i<=wraps;i++) {
    const u = i/(wraps+1);
    strip(c,o,path(-u).concat(path(u,1,0)),w,ink);
  }
  if (width>3) strip(c,o,closed(rim),w*.88,mix(ink,'#301024',.48));
}

function stalk(c,o,g,width,base,pale) {
  const w = clamp(width*.43,1.4,4);
  const count = Math.max(1, Math.round(width/(w*1.85)));
  for (let i=1-count; i<count; i++)
    strip(c,o,track(g,i/count),w,i ? base : mix(base,pale,.32));
  strip(c,o,closed(g.edge),w,base);
}

export function quill(c, o, g, r, draft) {
  const { leaf, base, dark, pale, root, width } = palette(g,o);
  if (g.shaft) return stalk(c,o,g,width,base,pale);
  const radius = Math.min(g.len*.55, Math.max(...g.left.map((p,i)=>dist(p,g.right[i])*.5)));
  const w = clamp(Math.min(radius*.088,g.len*.017),1.35,6.3);
  const turns = 1+Math.round(level(o,'turns')*clamp(radius/(w*2.15)-.6,3,30));
  c.save();
  shape(c,g.edge,base,0);
  c.clip();
  if (leaf && radius > 15 && g.w>.155 && !['parallel','sword'].includes(g.spec?.[5]))
    combLeaf(c,o,g,w,turns,base,pale,draft);
  else winding(c,o,g,w,turns,base,pale,root,r,draft);
  if (!leaf) for (const [t,u,d] of veins(g,o).spots.slice(0,9)) {
    const [x,y] = g.pt(t,u);
    strip(c,o,spiral((a,b)=>[x+w*d*a,y+w*d*b],1.2),w*.51,root);
  }
  c.restore();
  strip(c,o,closed(g.edge),w*1.18,mix(base,dark,.25));
}
