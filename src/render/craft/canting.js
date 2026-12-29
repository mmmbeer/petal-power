import { clamp, dist, interpolate, pi, randomSource } from '../../core/math.js';
import { shape } from '../canvas.js';
import { trace } from './paths.js';

export const resist = '#fff2d4';
export const fork = r => randomSource(Math.floor(r()*4294967296));

// The pool is wider at touchdown and trails away in the direction of lift.
export function bead(c,p,radius,r,ink=resist,angle=2*pi*r(),drag=.48*r()) {
  if (radius<=0) return;
  const scale=radius*(.88+.24*r()), phase=2*pi*r();
  const dx=Math.cos(angle)*scale, dy=Math.sin(angle)*scale;
  const path=trace(13,t=>{
    const a=t*2*pi;
    const d=1+.092*Math.cos(3*a+phase)+.048*Math.sin(5*a-phase);
    const x=d*Math.cos(a), y=d*Math.sin(a)*(1-.48*drag*x);
    const tail=x+drag*(x+.4*x*x);
    return [p[0]+dx*tail-dy*y,p[1]+dy*tail+dx*y];
  });
  shape(c,path,ink);
}

// Walk in cloth units. A full pen leaves larger, closer marks. As the hand
// picks up speed the spacing opens up, then slows for the next group.
export function depositRun(points,step,radius,r,visit,broken=false) {
  if (radius<=0 || step<=0) return;
  let next=step*(.28+.52*r()), left=0, load, pace, bias=0;
  for (let j=1;j<points.length;j++) {
    const a=points[j-1], b=points[j], length=dist(a,b);
    while (next<length) {
      if (!left) {
        left=2+Math.floor(r()*(broken ? 5 : 7));
        load=1.12+.24*r();
        pace=.78+.31*r();
        bias=r()-.5;
      }
      const p=interpolate(a,b,next/length);
      const drift=radius*(bias+.76*(r()-.5));
      p[0]+=(a[1]-b[1])*drift/length;
      p[1]+=(b[0]-a[0])*drift/length;
      const size=radius*load*(.81+.33*r());
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])+(r()-.5)*1.6;
      visit(p,size,angle);
      load=Math.max(.68,load-.05-.13*r());
      pace+=.045;
      next+=Math.max(step*pace*(.82+.38*r()),size*1.6+1.42*radius);
      if (!--left && broken) next+=step*(1.2+3.5*r());
    }
    next-=length;
  }
}

export function dotted(c,points,step,radius,r,ink=resist,broken=false) {
  const drop=fork(r);
  depositRun(points,step,radius,r,(p,size,angle)=>{
    bead(c,p,size,drop,ink,angle,.08+.44*drop());
  },broken);
}

// Pressure and lateral drift evolve over pulls of varying length, independent
// of how densely the original contour was sampled. Retain corners on tight turns.
export function canting(c,points,width,r,ink=resist,taper=.75,sway=1) {
  if (width<=0 || points.length<2) return;
  const path=[points[0]], lengths=[0];
  let length=0;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], d=dist(a,b);
    const n=Math.ceil(d/2.5);
    for (let j=1;j<=n;j++) {
      path.push(j===n ? b : interpolate(a,b,j/n));
      lengths.push(length+d*j/n);
    }
    length+=d;
  }
  if (!length) return;
  const left=[], right=[];
  const gauge=clamp(width,.45,2.1);
  let start=0,stop=0,flow=1.13,pull=0,pressure=flow,drift=pull;
  const pool=.95+.35*r();
  for (let i=0;i<path.length;i++) {
    const p=path[i], a=path[i-1] || p, b=path[i+1] || p;
    const d=dist(a,b)||1, s=lengths[i], t=s/length;
    const dx=(a[1]-b[1])/d, dy=(b[0]-a[0])/d;
    if (s>=stop) {
      start=stop;
      stop+=5+(5+10*gauge)*r();
      flow=pressure;
      pressure=.65+.69*r();
      pull=drift;
      drift=(r()-.5)*1.64*gauge*sway;
    }
    const u=.5-.5*Math.cos(pi*(s-start)/(stop-start));
    const offset=(pull+(drift-pull)*u)*Math.min(1,s/4,(length-s)/4);
    const w=width*(1-(1-taper)*t*t)*(flow+(pressure-flow)*u);
    const l=offset+w*(.89+.22*r()), h=offset-w*(.89+.22*r());
    left.push([p[0]+dx*l,p[1]+dy*l]);
    right.push([p[0]+dx*h,p[1]+dy*h]);
  }
  shape(c,left.concat(right.reverse()),ink);
  bead(c,path[0],width*pool,r,ink,Math.atan2(path[1][1]-path[0][1],path[1][0]-path[0][0]));
  if (taper>.35) bead(c,path.at(-1),width*taper,r,ink);
}
