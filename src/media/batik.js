import { grain, paperNoise, unit } from './fields.js';

// Distance to the bisector of the nearest two jittered dye cells. Bend the
// boundaries at two scales and interrupt them where the wax stays intact.
function fissure(x,y,density,wet) {
  if (!density) return 0;
  const scale = Math.sqrt(density)/62;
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
  const gap=(Math.sqrt(second)-Math.sqrt(best))/scale;
  return unit(1.13-gap/1.54)*unit(4.2*wet-1.76);
}

// Warp and weft alternate over each other. Dye strikes the two yarns
// differently. Register the threads to the cloth, even across tile seams.
export function batikFinish(p,out,w,h,pad,x0,y0,{cracks=100,dye=100}={}) {
  const density=cracks*.01;
  for(let y=pad,j=0;y<h-pad;y++) for(let x=pad;x<w-pad;x++,j+=4) {
    const k=4*(y*w+x), alpha=p[k+3];
    if(!alpha) continue;
    const X=x+x0-pad,Y=y+y0-pad;
    const broad=paperNoise(X/58,Y/64,32);
    const blot=paperNoise(X/13,Y/17,241);
    const wet=.58*broad+.42*blot;
    const fleck=grain(X,Y,77);
    const threadX=X*.394+.23*paperNoise(X/39,Y/25,117);
    const threadY=Y*.416+.26*paperNoise(X/21,Y/44,39);
    const warp=(Math.floor(threadX)+Math.floor(threadY))&1;
    const thread=warp ? threadX : threadY;
    const relief=1-4*Math.abs(thread-Math.floor(thread)-.5);
    const yarn=warp ? grain(Math.floor(threadX),Math.floor(Y/21),11)
      : grain(Math.floor(X/19),Math.floor(threadY),76);
    const value=.24*p[k]+.62*p[k+1]+.14*p[k+2];
    const reserve=unit((value-171)/68);
    const crack=fissure(X,Y,density,wet);
    const texture=relief*8+(yarn-.5)*13+(fleck-.5)*16;
    const stain=((wet-.5)*48+(paperNoise(X/4,Y/5,92)-.5)*18)*(1-.79*reserve);
    // The final indigo bath enters hairline gaps in the wax. Damp cloth
    // carries a little color along the upper thread at a resist boundary.
    const bleed=(.05+.52*fleck*fleck)*(.56+.44*wet);
    const offset=warp ? 4*w : 4;
    const a=k-offset,b=k+offset;
    for(let i=0;i<3;i++) {
      const center=p[k+i];
      const wick=((p[a+i]-center)*p[a+3]+(p[b+i]-center)*p[b+3])/510;
      const shade=value+(center-value)*dye*.01+wick*bleed*dye*.01;
      const indigo=26+(i===2 ? 22 : -4)*dye*.01;
      out[j+i]=shade+(indigo-shade)*crack*(.37+.23*reserve)+texture+stain;
    }
    out[j+3]=alpha;
  }
}
