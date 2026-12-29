import { clamp, dist, interpolate } from '../../core/math.js';

// Sample two shared rails by distance along the middle of the course.
// A joint can lean a little across the course. Both neighbors use that
// same cut, even where the inside edge of a bend is much shorter.
export function course(a,b,pitch,r,place) {
  const last = a.length-1, lengths = [0];
  for (let i=1;i<=last;i++)
    lengths.push(lengths[i-1]+(dist(a[i-1],a[i])+dist(b[i-1],b[i]))*.5);
  const length = lengths[last];
  if (length < .01) return;
  const n = clamp(Math.round(length/(pitch*(.85+.32*r()))),1,4096);
  const step = length/n;
  function at(d) {
    let lo=0, hi=last;
    while (hi-lo>1) {
      const mid = (hi+lo)>>1;
      if (lengths[mid] < d) lo=mid;
      else hi=mid;
    }
    return lo+clamp((d-lengths[lo])/(lengths[hi]-lengths[lo]||1));
  }
  const point = (rail,t) => {
    const i = Math.min(last-1,Math.floor(t));
    return interpolate(rail[i],rail[i+1],t-i);
  };
  function section(rail,from,to) {
    const start=point(rail,from), end=point(rail,to);
    const segment=[start];
    // Retain changes of direction on the contour, cut straight across
    // near-collinear samples. This also avoids tiny bevel fragments.
    const span=dist(start,end);
    for (let i=Math.floor(from)+1;i<to;i++) {
      const p = rail[i];
      const delta = (end[0]-start[0])*(p[1]-start[1])-(end[1]-start[1])*(p[0]-start[0]);
      if (Math.abs(delta)>span*.36 && dist(segment.at(-1),p)>.7) segment.push(p);
    }
    segment.push(end);
    return segment;
  }
  let u=0,v=0;
  const phase = (r()-.5)*.46;
  for (let i=1;i<=n;i++) {
    const mid = i+phase+(r()-.5)*.41;
    const lean = (r()-.5)*.39;
    const x = i===n ? last : at((mid+lean)*step);
    const y = i===n ? last : at((mid-lean)*step);
    const p = section(a,u,x), q = section(b,v,y);
    const width = dist(point(a,(u+x)*.5),point(b,(v+y)*.5));
    const t = (x+y+u+v)/(4*last);
    // Fit occasional broken pieces into wide spaces, keeping matched
    // edges on the diagonal fracture.
    if (width>.58*pitch && dist(p[0],p.at(-1))>pitch && r()<.17) {
      const cutA = interpolate(p[0],q[0],.09+.28*r());
      const cutB = interpolate(p.at(-1),q.at(-1),.61+.3*r());
      place([...p,cutB,cutA],t,width*.65);
      place([...q,cutB,cutA],t,width*.65);
    } else place(p.concat(q.reverse()),t,width);
    u=x;
    v=y;
  }
}
