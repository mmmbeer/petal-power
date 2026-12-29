import { clamp, mix, pi } from '../../core/math.js';
import { dot, shape } from '../canvas.js';
import { ground, level, offset, palette, spiral, trace, track, veins } from './paths.js';

function thread(c, path, width, ink, shine, draft) {
  if (!draft) shape(c, path, mix(ink, '#201328', .65), .88, width*1.08);
  shape(c, path, ink, 1, width*.97);
  if (draft || !shine) return;
  shape(c, offset(path, -width*.15, -width*.12), '#ffffe6', shine*.27, width*.25);
  shape(c, path.slice(2,6), '#fff9d5', shine*.32, width*.38);
}

export function knot(c, o, point, size, color) {
  const width = size*(.39+.22*level(o,'threadWidth'));
  dot(c, ...point(.1,.15), size, mix(color,'#311328',.72));
  thread(c, spiral(point, 1.46, .8), width, color, level(o,'sheen'), false);
}

export function embroidery(c, o, g, r, draft) {
  const { leaf, base, dark, pale, root, width, reach } = palette(g,o);
  const shine = level(o,'sheen');
  const gauge = clamp(Math.sqrt(width)*.49, 2.4, 6.1)*(.43+.57*level(o,'threadWidth'));
  const span = (.43+.57*level(o,'stitchLength'));
  ground(c, g, [[0,root],[.45,base],[.9,pale],[1,base]]);
  if (g.shaft || leaf) {
    // Alternate the entry points on the central seam. Wrap a narrow runner
    // from rail to rail, keeping the stitches perpendicular through bends.
    const rows = clamp(Math.ceil(g.len/(gauge*.76)), 6, draft ? 90 : 1450);
    for (let j=0;j<rows;j++) {
      for (const sign of g.shaft ? [1] : [1,-1]) {
        const t = (j + .5 + sign*.18)/rows;
        const rise = span*Math.min(.23,width/g.len*1.26)*(g.shaft ? 1 : Math.sin(pi*t));
        const path = trace(8, u => g.pt(clamp(t + rise*(u-.48)),
          g.shaft ? 2.1*u-1.05 : sign*(u*1.12-.045)));
        const ink = mix(base, sign===1 && !g.shaft ? dark : pale,.14+r()*.45);
        thread(c,path,g.len/rows*1.12,ink,shine,draft);
      }
    }
    if (!g.shaft) shape(c,track(g,0),dark,.85,gauge*.68);
    return;
  }
  // Lay long and short rows into one another. Re-space each row at its
  // widest cross section to keep the thread gauge stable as the petal fans.
  const rows = clamp(Math.ceil(g.len/(span*clamp(g.len*.26,35,116))), 2, 14);
  for(let j=0;j<rows;j++) {
    const a = j/rows, b = (j+1)/rows;
    const n = clamp(Math.ceil(2*width/(gauge*.85)), 8, draft ? 36 : 190);
    for(let i=0;i<n;i++) {
      const u = 2*(i+.15+r()*.54)/n-1;
      const wave = .18*Math.sin(9*u+j)+.1*Math.cos(15*u);
      const t0 = a-(.24+.53*r()+wave)/rows, t1 = b + r()*.13/rows;
      const k = clamp((t0+t1)*.5+.23*r()-.08);
      const fade = clamp((k-reach*.45)/reach+u*u*.34);
      const tint = mix(root,base,fade);
      const ink = mix(tint, i%7===0 ? dark : pale,
        .04+r()*.22+clamp((k-.52)*1.48)*(.4+r()*.46));
      const path = trace(9, s => {
        const t = clamp(t0+(t1-t0)*s);
        // Let the outer row meet the entire distal edge instead of
        // gathering every thread into one point at the tip.
        const h = clamp((t-.48)/.52);
        const end = t-.52*h*Math.abs(u)**1.8;
        const side = u/Math.sqrt(Math.max(1e-9,1-h*h*(1-u*u)));
        return g.pt(end,side + .009*Math.sin(s*pi));
      });
      thread(c,path,gauge*(.87+.24*r()),ink,shine,draft);
    }
  }
  for (const [t,u,d] of veins(g,o).spots) {
    const [x,y] = g.pt(t,u), radius = gauge*d;
    knot(c,o,(a,b)=>[x+a*radius,y+b*radius],radius,dark);
  }
}
