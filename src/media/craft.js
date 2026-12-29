import { contrast, grain, light, paperNoise, unit } from './fields.js';
import { batikFinish } from './batik.js';

function material(mode) {
  return (p,out,w,h,pad,x,y,options={}) => {
    const lum = light(p);
    const pulp = options.paperType === 'construction';
    const texture = (options.paperTexture ?? 100) * .01;
    const { sheen=100, paperHeight=100, dryness=100, fading=100,
      pigment=100, bristles=100 } = options;
    for(let j=pad,k=0;j<h-pad;j++) for(let i=pad;i<w-pad;i++,k+=4) {
      const q = j*w+i, s = q*4;
      if (!p[s+3]) continue;
      const X=x+i-pad, Y=y+j-pad;
      const grainy=grain(X,Y,17)-.5;
      const rim=contrast(lum,q,w,1)/255;
      const slope=(lum[q+w+1]-lum[q-w-1])/255;
      const gray=p[s]*.25+p[s+1]*.62+p[s+2]*.13;
      let delta=0, tint=0, sat=1, gain=1;
      switch(mode) {
        case 10: {
          // Thread relief follows the painted fibers, including rotated petals.
          delta=grainy*10+(rim*13+slope*40)*sheen*.01;
          break;
        }
        case 11:
          // The cut pieces carry their own fibers. Resolve the finer tooth
          // here at output resolution, without embossing every color change.
          delta = (grainy * (pulp ? 22 : 12) + (paperNoise(X*.63,Y*.54,31)-.5) *
            (pulp ? 18 : 9)) * texture + 5*slope - 2*rim;
          if (pulp) {
            sat = .91;
            gain = .967;
            delta += 7;
          }
          break;
        case 12: {
          const stain=paperNoise(X/47,Y/46,481)*.6+paperNoise(X/11,Y/12,994)*.4;
          const fleck=paperNoise(X/3,Y/2.7,76);
          const age=unit((.54-stain)*2.4+.16)*dryness*.01;
          gain=1-.069*age;
          tint=age*.064+.00018*fading;
          sat=1.05-fading*.00118-age*.044;
          delta=(stain-.49)*26+(fleck-.5)*14+grainy*11-rim*26+
            Math.min(0,fleck-.24)*110*age;
          break;
        }
        case 13:
          delta=grainy*9+(slope*42-rim*6)*paperHeight*.01;
          break;
        case 15: {
          const tooth=paperNoise(X*.42,Y*.48,25);
          delta=grainy*9+(tooth-.5)*bristles*.15-rim*4;
          sat=.61+pigment*.0045;
          tint=.0013*Math.max(0,110-pigment);
          gain=1-.0011*Math.max(0,pigment-100);
          break;
        }
        case 16: {
          // Fine pits in the joints and cloudy inclusions in the fired glaze.
          const cloud = paperNoise(X/7,Y/9,93);
          const pores = paperNoise(X*.47,Y*.56,18);
          delta = 11*grainy + 17*(cloud-.5) + 11*(pores-.5)
            - 75*Math.max(0,.25-pores) + 8*slope - 6*rim;
          break;
        }
      }
      for(let channel=0;channel<3;channel++) {
        const color=gray+(p[s+channel]-gray)*sat;
        const ochre=channel===0 ? 237 : channel===1 ? 194 : 119;
        out[k+channel]=(color*(1-tint)+ochre*tint)*gain+delta;
      }
      out[k+3]=p[s+3];
    }
  };
}
export const craftFinishes = [10,11,12,13,14,15,16].map(mode=>mode===14 ? batikFinish : material(mode));
