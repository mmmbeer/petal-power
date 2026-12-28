import { contrast, grain, light, paperNoise, unit } from './fields.js';

// Evaluate tone and transitions on the composite, including intersecting
// stems, stamens and overlapping blades. X and Y stay in paper coordinates.
function finish(shade) {
  return (p, out, w, h, pad, x0, y0, options = {}) => {
    const l = light(p);
    for (let y = pad; y < h - pad; y++) {
      let i = y*w + pad, j = 4*(y-pad)*(w-2*pad);
      for (let x = pad; x < w-pad; x++, i++, j+=4) {
        const k = i*4;
        if (!p[k+3]) continue;
        const edge = unit((contrast(l,i,w,1) + .44*contrast(l,i,w,2))/128);
        const tone = (p[k]*.25 + p[k+1]*.62 + p[k+2]*.13)/255;
        out[j+3] = p[k+3];
        shade(p, k, out, j, x+x0-pad, y+y0-pad, tone, edge, options, w);
      }
    }
  };
}

const markers = finish((p,k,out,j,x,y,tone,edge,{ load = 100, bleed = 100 },w) => {
  // Solvent feathers pigment into adjoining strokes and darkens the join.
  const wick = paperNoise(x/3.2,y/2.6,324);
  const pool = unit(edge * bleed * (.004 + .006 * wick));
  const strength = .45 + load * .0058;
  for (let c=0; c<3; c++) {
    let pigment = 0, total = 0;
    for (const d of [-4,4,-4*w,4*w,-8,8,-8*w,8*w]) {
      const a = p[k+d+3] * (Math.abs(d) === 8 || Math.abs(d) === 8*w ? .3 : 1);
      pigment += a*p[k+d+c];
      total += a;
    }
    const ink = p[k+c] + (pigment/(total || 1)-p[k+c])*pool*.48;
    const transmission = Math.max(.002, ink/255) ** (strength + .42*pool);
    out[j+c] = 255*transmission + (ink-tone*255)*.21 - 16*pool;
  }
  out[j+3] *= .86 + .14 * pool;
});

const pen = finish((p,k,out,j,x,y,tone,edge,{hatch = 100, nib = 100}) => {
  // The drawing pass already follows the blade. Expose those marks
  // by local contrast instead of screening every object at one angle.
  const d = 1 - tone;
  const drag = .85 + .3 * paperNoise(x/6, y/6, 107);
  const density = unit((d-.27)*1.55) * hatch/100;
  const hatchLine = unit((density * (edge+.1) - .21)*1.5);
  const line = unit(edge * nib * .008*drag + hatchLine + unit((d-.69)*4.5));
  out[j] = 249 - 229*line;
  out[j+1] = 246 - 223*line;
  out[j+2] = 236 - 201*line;
  out[j+3] *= .15 + .85*line;
});

const graphite = finish((p,k,out,j,x,y,tone,edge,{tooth = 100, softness = 100},w) => {
  const dust = (grain(x,y,91)*.64 + .36*paperNoise(x/4,y/3,194) - .5)*tooth*.01;
  const shade = unit((1-tone)*(.48+.0034*softness) + edge*.31);
  let deposited = 0, total = 0;
  for (const d of [-8,8,8*w,-8*w]) {
    const a = p[k+d+3];
    deposited += (1-(p[k+d]*.25+p[k+d+1]*.62+p[k+d+2]*.13)/255)*a;
    total += a;
  }
  const smear = deposited/(total || 1);
  const graphite = shade + (smear-shade)*softness*.0017*(1-edge);
  const value = 251 - 224*unit(graphite + dust*(.54-.32*shade));
  out[j] = out[j+1] = out[j+2] = value;
  out[j+3] *= unit(.56 + shade*.62 + .43*dust);
});

export { markers, pen, graphite };
