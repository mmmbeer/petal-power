import { clamp, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { trace } from './paths.js';

// A wet, flat brush lays an opaque swath. As pigment runs out the tuft
// breaks into parallel groups. Gaps reveal the previous color underneath.
export function flatBrush(c,point,width,ink,r,texture,draft,dry=.25,steps=14) {
  const tilt=.16*(r()-.5), phase=2*pi*r();
  const toe=.54+.39*r(), lift=.14+.66*r();
  const depletion=clamp(dry*texture,0,1);
  const sample=(t,u)=>{
    const s=clamp(t+u*tilt+.068*u*u*(1-2*t)+.015*Math.cos(10*u+phase));
    const f=toe+(lift-toe)*s+.33*Math.sin(pi*s);
    return point(s,u*f+.065*Math.sin(s*5+phase)+.032*texture*Math.sin(17*s+u+phase));
  };
  const rail=(u,start,end)=>trace(steps,t=>sample(start+(end-start)*t,u));
  const endAt=u=>1-depletion*(.44+.12*Math.sin(11*u+phase)+.12*Math.cos(23*u));
  const body=trace(steps,t=>sample(t*endAt(-1),-1));
  const n=clamp(Math.round(width*.75),6,25);
  for(let i=1;i<n;i++) {
    const u=2*i/n-1;
    body.push(sample(endAt(u),u));
  }
  body.push(...rail(1,endAt(1),0));
  for(let i=1;i<8;i++) body.push(sample(0,1-i/4));
  shape(c,body,ink,.985-.23*depletion);
  if (!texture || draft) return;
  const chalk=mix(ink,'#fffbe8',.26), shadow=mix(ink,'#241b31',.21);
  for(let j=0;j<n;j++) {
    const u=((j+.61*r())/n*2-1)*1.06;
    const start=clamp(endAt(u)-.16-.48*r());
    const end=1-depletion*.33*r();
    const size=clamp(width/n,.35,2.1)*(.42+.85*r());
    const pigment=j%5===1 ? shadow : j%4===3 ? chalk : ink;
    if(end>start) {
      const strength=texture*(.52+.42*r());
      if(depletion>.38 && r()<.67) {
        // Separated hairs chatter across the tooth of the paper.
        const breakAt=start+.53*(end-start);
        sweepMark(c,rail(u,start,breakAt),size,pigment,strength,15,.28);
        sweepMark(c,rail(u,breakAt+.18*(end-start),end),size*.73,pigment,strength*.81,15,.13);
      } else sweepMark(c,rail(u,start,end),size,pigment,strength,15,.33);
    }
    // Paint catches again on high spots beyond the first dry break.
    if (depletion>.27 && j%2===0) {
      const from=.68+.21*r();
      sweepMark(c,rail(u+.025,from,from+.085*r()),size*.6,ink,.83,15,.72);
    }
  }
}
