import { blend } from './blend.js';
import { contrast, grain, light, paperNoise, unit } from './fields.js';

export const graphiteReach = 10;

export function graphite(p, out, w, h, pad, x0, y0, { tooth = 100, softness = 100 } = {}) {
  const soft = softness / 200;
  const radius = Math.round(2 + (graphiteReach - 2) * soft);
  const l = light(p);
  const lead = new Uint32Array(w*h), coverage = new Uint32Array(w*h);
  const scratch = new Uint32Array(w*h);
  for (let i = 0; i < l.length; i++) {
    coverage[i] = p[4*i+3];
    lead[i] = Math.round((255 - l[i]) * 255);
  }
  blend(lead, scratch, w, h, radius);
  blend(coverage, scratch, w, h, radius);

  for (let y = pad; y < h-pad; y++) {
    let j = 4*(y-pad)*(w-2*pad);
    for (let x = pad; x < w-pad; x++, j+=4) {
      const i = y*w+x, alpha = p[i*4+3];
      if (!alpha) continue;
      const X = x+x0-pad, Y = y+y0-pad;
      const local = (255 - l[i]) / alpha;
      const rubbed = lead[i] / (255 * coverage[i]);
      // Keep the dark core of the contour. Light hatch marks dissolve into
      // the surrounding tone instead of acquiring their own dark borders.
      const edge = unit((contrast(l,i,w,1) + .35*contrast(l,i,w,2))/110);
      const core = unit((local-rubbed-.035)*3.8);
      const rim = unit(1 - Math.min(p[4*i-1], p[4*i+7], p[4*(i-w)+3], p[4*(i+w)+3]) / alpha);
      const line = Math.max(core, rim);
      const pull = (.45 + .54 * Math.sqrt(soft)) * (1 - .78*line);
      const tone = local + (rubbed-local)*pull;
      const shade = tone * (.56 + .58*soft) + (.13 + .16*line)*edge + .11*rim;
      // A tissue leaves broad uneven traces and very little loose powder.
      const texture = .085*(paperNoise(X/13,Y/10,194)-.5)
        + .055*(paperNoise(X/3.7,Y/3.1,52)-.5)
        + (.056-.046*soft)*(grain(X,Y,91)-.5);
      const value = 252 - 229*unit(shade + texture*tooth*.01);
      out[j] = out[j+1] = out[j+2] = value;
      out[j+3] = alpha * unit(.61 + shade*.64);
    }
  }
}
