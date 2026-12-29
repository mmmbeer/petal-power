import { contrast, grain, light, paperNoise, unit } from './fields.js';

// Distance to the bisector of the nearest two jittered dye cells. Bend the
// boundaries at two scales and interrupt them where the wax stays intact.
function fissure(x,y,density,wet) {
  if (!density) return 0;
  const scale = Math.sqrt(density)/54;
  const u = (x+8*paperNoise(x/16,y/15,81)+3*paperNoise(x/4,y/4,36))*scale;
  const v = (y+9*paperNoise(x/17,y/16,79)+3*paperNoise(x/4,y/4,78))*scale;
  const a = Math.floor(u), b = Math.floor(v);
  let best = 10, second = 10;
  for (let j=b-1;j<=b+1;j++) for (let i=a-1;i<=a+1;i++) {
    const dx = i+.13+.74*grain(i,j,38)-u, dy = j+.13+.74*grain(i,j,311)-v;
    const d = dx*dx+dy*dy;
    if (d<best) { second=best; best=d; }
    else if (d<second) second=d;
  }
  return unit(1.4-(Math.sqrt(second)-Math.sqrt(best))/(2.7*scale))*unit(3.6*wet-1.44);
}

function material(mode) {
  return (p,out,w,h,pad,x,y,options={}) => {
    const lum = light(p);
    const pulp = options.paperType === 'construction';
    const texture = (options.paperTexture ?? 100) * .01;
    const { sheen=100, paperHeight=100, dryness=100, fading=100,
      cracks=100, dye=100, pigment=100, bristles=100 } = options;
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
          gain=1-.053*age;
          tint=age*.092+.00021*fading;
          sat=1-fading*.0013-age*.055;
          delta=(stain-.49)*42+(fleck-.5)*21+grainy*16-rim*28+
            Math.min(0,fleck-.24)*110*age;
          break;
        }
        case 13:
          delta=grainy*9+(slope*42-rim*6)*paperHeight*.01;
          break;
        case 14: {
          const wet=.59*paperNoise(X/61,Y/60,32)+.41*paperNoise(X/16,Y/17,241);
          const crack=fissure(X,Y,cracks*.01,wet);
          const weave=Math.sin(X*1.86)*Math.cos(Y*.93)+Math.sin(Y*1.86)*Math.cos(X*.93);
          sat=dye*.011;
          gain=1-crack*.36;
          delta=grainy*17+weave*6+(wet-.5)*83+(paperNoise(X/5,Y/5,29)-.5)*27-rim*14;
          break;
        }
        case 15: {
          const tooth=paperNoise(X*.42,Y*.48,25);
          delta=grainy*13+(tooth-.5)*bristles*.24-rim*17;
          sat=.61+pigment*.0045;
          tint=.0013*Math.max(0,110-pigment);
          gain=1-.0011*Math.max(0,pigment-100);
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
export const craftFinishes = [10,11,12,13,14,15].map(material);
