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

const woodblock = finish((p, k, out, j, x, y, tone, edge, { carving = 100, ink = 100 }) => {
  const drift = 14 * paperNoise(x/105, y/45, 15);
  const cut = paperNoise(x/18, (y+drift)/1.5, 90) + .19 * grain(x,y,17);
  const bare = edge < .46 && (cut > 1.21 - .00235 * carving || tone > .89);
  const solid = tone - edge * .25 - .0016 * (ink-100);
  const key = solid < .19 || edge > .84;
  const floor = solid < .48 ? .67 : solid < .68 ? .9 : 1.12;
  for (let c=0; c<3; c++) {
    const value = (p[k+c] - tone*255)*1.28 + 142;
    out[j+c] = bare ? [255,247,221][c] : key ? [35,26,35][c] :
      Math.round(value / 36) * 36 * floor + (cut-.5)*17;
  }
  if (bare) out[j+3] *= .38;
});

const markers = finish((p,k,out,j,x,y,tone,edge,{ load = 100, bleed = 100 },w) => {
  // Solvent feathers pigment into adjoining strokes and darkens the join.
  const pool = unit(edge * bleed * .007);
  const strength = .48 + load * .0058;
  for (let c=0; c<3; c++) {
    let ink = p[k+c];
    for (const d of [-4,4,-4*w,4*w])
      if (p[k+d+3]) ink += (p[k+c+d]-ink) * pool * .19;
    out[j+c] = (255 - (255 - ink) * strength + (ink-tone*255)*.26) * (1-pool*.27);
  }
  out[j+3] *= .86 + .14 * pool;
});

const pen = finish((p,k,out,j,x,y,tone,edge,{hatch = 100, nib = 100}) => {
  const d = 1 - tone, wobble = paperNoise(x/18,y/18,107);
  const a = Math.sin(1.02*x + .61*y + wobble*2.6);
  const b = Math.sin(.78*y - .6*x + wobble*2.1);
  const density = d * hatch/123;
  const hatchLine = (density > .18 && a > 1.09-.64*density) ||
    (density > .49 && b > 1.32-.76*density);
  const line = unit(edge * nib * .017 + (hatchLine ? .94 : 0) + unit((d-.78)*6));
  out[j] = 249 - 229*line;
  out[j+1] = 246 - 223*line;
  out[j+2] = 236 - 201*line;
  out[j+3] *= .15 + .85*line;
});

const graphite = finish((p,k,out,j,x,y,tone,edge,{tooth = 100, softness = 100},w) => {
  const dust = (grain(x,y,91)*.64 + .36*paperNoise(x/4,y/3,194) - .5)*tooth*.01;
  const shade = unit((1-tone)*(.48+.0034*softness) + edge*.38);
  let deposited = 0;
  for (const d of [-8,8,8*w,-8*w]) deposited += (255-p[k+d+1]) * p[k+d+3]/260100;
  const value = 251 - 218*unit(shade*.84 + deposited*softness*.00085 + dust*.36);
  out[j] = out[j+1] = out[j+2] = value;
  out[j+3] *= unit(.56 + shade*.62 + .43*dust);
});

const glass = finish((p,k,out,j,x,y,tone,edge,{leading = 100, glow = 100}) => {
  const wave = paperNoise(x/38,y/46,104);
  const ripple = paperNoise(x/8 + wave*3,y/5,741);
  const light = (.28 + .76*wave + .33*ripple) * glow/100;
  const metal = unit((edge * leading/100 - .29)*3.8 + unit((.17-tone)*13));
  const reflection = 23 + 39*ripple + (tone > .6 ? 26 : 0);
  for (let c=0; c<3; c++) {
    const saturated = p[k+c] + (p[k+c]-tone*255)*.54;
    const pane = saturated*(.51+.63*light) + 62*light**3 - 29;
    out[j+c] = pane * (1-metal) + metal*(reflection + c*2);
  }
});

export { woodblock, markers, pen, graphite, glass };
