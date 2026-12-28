import { grain, paperNoise, unit } from './fields.js';

// Sample a short cone of pigment around each output pixel. The broad mist
// carries the nearest paint color into empty paper. A narrower jet softens
// internal boundaries without averaging transparent black into a color.
export function spray(p,out,w,h,pad,x0,y0,{mist = 100, spatter = 100} = {}) {
  const radius = Math.round(mist * .09);
  for (let y=pad; y<h-pad; y++) {
    let k = 4*(y*w+pad), j = 4*(y-pad)*(w-2*pad);
    for (let x=pad; x<w-pad; x++, k+=4, j+=4) {
      const X = x+x0-pad, Y = y+y0-pad;
      const dot = grain(X,Y,74), alpha = p[k+3];
      if (!alpha && (!radius || dot < .52)) continue;
      let weight = alpha * 3, rr = p[k]*weight, gg = p[k+1]*weight, bb = p[k+2]*weight;
      for (let s=0; s<8; s++) {
        const reach = s < 4 ? radius * .41 : radius;
        const dx = Math.round((grain(X,Y,17+s)-.5)*2*reach);
        const dy = Math.round((grain(X,Y,45+s)-.5)*2*reach);
        const i = k + 4*(dy*w+dx);
        const a = p[i+3] * (s<4 ? 1 : .5);
        weight += a;
        rr += p[i]*a;
        gg += p[i+1]*a;
        bb += p[i+2]*a;
      }
      if (!weight) continue;
      const fleck = (dot-.5)*spatter/100;
      const depth = 1 + fleck*.36 + .26*(paperNoise(X/17,Y/17,37)-.5);
      out[j] = rr/weight*depth;
      out[j+1] = gg/weight*depth;
      out[j+2] = bb/weight*depth;
      out[j+3] = alpha ? Math.min(alpha, weight/9 * unit(.91 + fleck*.94)) :
        Math.min(255, weight/5 * (.16 + unit(fleck*2)**4*2.8));
    }
  }
}
