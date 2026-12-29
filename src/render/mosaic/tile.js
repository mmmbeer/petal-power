import { clamp, dist, interpolate, mix, pi, randomSource } from '../../core/math.js';
import { defaultValue } from '../../media/options.js';
import { gradient, shape } from '../canvas.js';

export function tileSize(o) {
  return clamp(o.tileSize ?? defaultValue('tileSize'), 8, 60);
}

const closed = path => [...path, path[0]];
const normal = ([x,y],[u,v]) => {
  const d = Math.hypot(x-u,y-v) || 1;
  return [(y-v)/d,(u-x)/d];
};

// Offset the edge lines, limiting the miter at narrow points. Nip each
// corner independently so adjacent tiles have slightly different cuts.
function cut(path, gap, r) {
  const points = [];
  for (const p of path) if (!points.length || dist(points.at(-1),p) > .28) points.push(p);
  if (dist(points[0],points.at(-1)) < .28) points.pop();
  const n = points.length;
  if (n < 3) return;
  let area = 0;
  const normals = points.map((p,i) => {
    const q = points[(i+1)%n];
    area += p[0]*q[1] - p[1]*q[0];
    return normal(p,q);
  });
  if (Math.abs(area) < .3) return;
  if (area < 0) return cut(points.reverse(), gap, r);
  const inset = points.map(([x,y],i) => {
    const [a,b] = normals[(i+n-1)%n], [u,v] = normals[i];
    const d = gap*(.37+.26*r())/Math.max(.36,1+a*u+b*v);
    return [x+d*(a+u),y+d*(b+v)];
  });
  const result = [];
  for (let i=0;i<n;i++) {
    const p = inset[i], a = inset[(i+n-1)%n], b = inset[(i+1)%n];
    const size = gap*(.19+1.16*r()**2);
    result.push(interpolate(p,a,Math.min(.29,size/(dist(a,p)||1))));
    if (r()<.23) result.push(interpolate(p,b,.045));
    result.push(interpolate(p,b,Math.min(.29,size*(.5+r())/(dist(b,p)||1))));
    if (dist(p,b)>8 && r()<.31) {
      const t=.29+r()*.42;
      const [x,y]=interpolate(p,b,t), [u,v]=normal(p,b);
      const chip=gap*(.19+.62*r());
      result.push(interpolate(p,b,t-.1), [x+chip*u,y+chip*v], interpolate(p,b,t+.08));
    }
  }
  return result;
}

// Keep the cuts, glaze and highlights independent of the row layout.
export function tiler(c,o,seed,draft=false) {
  const next = randomSource(seed ^ 0x684ae2);
  const size = tileSize(o), grout = o.groutColor ?? defaultValue('groutColor');
  const joint = (.5 + .073*size)*(o.groutWidth ?? 100)/100;
  const angle = (o.mosaicLight ?? 45)*pi/180;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  function bed(rim, width=size) {
    shape(c,rim,grout);
    shape(c,closed(rim),grout,1,Math.min(width*.19,joint*.92));
  }
  function tile(path,ink,width=size) {
    const seed = Math.floor(next()*4294967296);
    const r = randomSource(seed);
    const gap = Math.min(width*.24, joint);
    const p = cut(path,gap,randomSource(seed ^ 0x713a));
    if (!p) return;
    // Pieces cut from different batches vary in tint as well as value.
    const tone = (r()+r()-1)*.38;
    const tint = mix(ink,r()<.47?'#ffb42e':'#5d2b79',r()**3*.16);
    const body = mix(tint,tone<0?'#170d22':'#ffefbd',Math.abs(tone));
    if (!c.createLinearGradient || draft || width < 3) return shape(c,p,body);
    const tilt = angle + (r()-.5)*2.7;
    const x = Math.cos(tilt), y = Math.sin(tilt);
    let low = Infinity, high = -Infinity;
    for (const q of p) {
      const t = q[0]*x+q[1]*y;
      low = Math.min(low,t);
      high = Math.max(high,t);
    }
    const flash = r()**5;
    const sheen = .04 + .50*flash;
    const at = .14+.48*r();
    const face = gradient(c, [low*x,low*y], [high*x,high*y], [
      [0,mix(body,'#260e20',.14)],
      [at-.07,mix(body,'#fffdf4',sheen*.54)],
      [at,mix(body,'#fffdf4',sheen)],
      [at+.05,mix(body,'#fffdf4',sheen*.48)],
      [1,mix(body,'#211727',.07+.16*r())],
    ]);
    const bevel = Math.min(width*.12,2.3,.45+size*.053);
    shape(c,closed(p),'#19111a',.34,Math.min(gap*.85,bevel*1.16));
    shape(c,p,face);
    // The cut faces catch the same lamp even on a rotated flower.
    for (let i=0;i<p.length;i++) {
      const a = p[i], b = p[(i+1)%p.length];
      if (dist(a,b) < .48) continue;
      const [u,v] = normal(a,b);
      const light = dx*u+dy*v;
      const edge = bevel*(.44+.77*r());
      const shine = light > 0;
      shape(c,[a,b],shine?'#fffef3':'#170e1c',
        (.13+Math.abs(light)*(.21+.41*r())),edge);
      if (light>.6 && r()<.31 && dist(a,b)>6) {
        const start=interpolate(a,b,.13), end=interpolate(a,b,.54+r()*.35);
        const tip=interpolate(a,b,.18+r()*.31);
        shape(c,[start,end,[tip[0]+u*edge*1.57,tip[1]+v*edge*1.57]],'#fffcee',.28+.37*r());
      }
      if (light>.42 && r()<.44)
        shape(c,[interpolate(a,b,.08),interpolate(a,b,.25+.47*r())],'#ffffff',.81,edge*.65);
    }
  }
  return { bed, tile, grout, size, joint };
}
