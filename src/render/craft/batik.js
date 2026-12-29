import { clamp, dist, mix, pi } from '../../core/math.js';
import { shape } from '../canvas.js';
import { smoothContour } from '../ink-contour.js';
import { bead, canting, dotted, fork, resist } from './canting.js';
import { closed, level, palette, pointOn, trace, track, veins } from './paths.js';

// Lay out adjoining lobes before drawing their wax seams. Both dye fields
// share the same curved edge, even when a lobe leans toward its neighbor.
function fan(c,g,p,r,nib,detail,draft) {
  const {root,dark,width,reach}=p;
  const extent=clamp(reach+.09,.26,.49)*(.91+.16*r());
  const count=clamp(Math.round(width/21+r()-.5),2,7);
  const sweep=(r()-.5)*.32;
  const edges=trace(count,u=>{
    const side=(2*u-1)*.87+(u===0 || u===1 ? 0 : (r()-.5)*.7/count);
    const end=extent*(.99-.46*side*side+.13*(r()-.5));
    const bend=sweep+(r()-.5)*.38/count;
    return t=>[.019+end*t,side*(.3+.7*t)+bend*Math.sin(pi*t)];
  });
  const seam=fork(r), fill=fork(r), accents=[];
  const at=([t,s])=>g.pt(t,s);
  const ribs=edges.map(edge=>trace(20,t=>at(edge(t))));
  const lips=[];
  for (let j=0;j<count;j++) {
    const height=extent*(.09+.18*r()), skew=r()-.5;
    const between=(t,u)=>{
      const [a,b]=edges[j](t), [d,e]=edges[j+1](t);
      return [a+(d-a)*u,b+(e-b)*u];
    };
    const lip=u=>{
      const [t,s]=between(1,u);
      return [t+height*Math.pow(Math.sin(pi*u),.72)*(1+skew*(2*u-1)),s];
    };
    const outline=trace(14,u=>at(lip(u)));
    lips.push(...outline.slice(j ? 1 : 0));
    shape(c,ribs[j].concat(outline,ribs[j+1].slice().reverse()),mix(root,dark,.06+.4*r()));
    accents.push({between,lip,r:fork(r)});
  }
  if (!nib) return;
  canting(c,lips,nib*.61,seam,resist,.86);
  for (const rib of ribs) {
    // Start at the lip and lift clear as the lines converge at the throat.
    canting(c,rib.slice(1+Math.floor(seam()*5)).reverse(),nib*.47,seam,resist,.11);
  }
  if (!detail || draft || width<14) return;
  const direction=fill()<.5 ? -1 : 1;
  const step=Math.max(nib*3.4,7.6/detail);
  for (const {between,lip,r:mark} of accents) {
    const u=.38+.24*mark(), [start,side]=lip(u);
    const stop=.76+.15*mark()-.1*side*side;
    const curve=direction*(.24+.36*mark())/count;
    const lean=(mark()-.5)*.77/count;
    const pull=(t,shift=0)=>g.pt(start+(stop-start)*t,
      side+lean*t+curve*Math.sin(pi*t)+shift);
    const span=dist(pull(0),pull(1));
    if (span>6*nib && stop>start && mark()<.84*detail) {
      const end=.67+.33*mark();
      if (mark()<.31) {
        dotted(c,trace(14,t=>pull(.1+t*(end-.1))),step,nib*.87,mark);
      } else {
        // Pool near the outer edge and trail the wax back toward the lip.
        const path=trace(18,t=>pull(end*(1-t)));
        canting(c,path,nib*(.65+.37*mark()),mark,resist,.09);
        const space=-direction*(.39+.23*mark())/count;
        if (span>10*nib && dist(pull(.5),pull(.5,space))>3*nib && mark()<detail*.77) {
          const base=.12+.19*mark(), reach=.32+.28*mark();
          if (mark()<.46) {
            const row=trace(14,t=>pull(base+t*reach,space*(.74+.26*Math.sin(t*pi))));
            dotted(c,row,step*.86,nib*.74,mark);
          } else {
            const plume=trace(14,t=>pull(base+t*reach,space*(1-(1-t)**3)));
            canting(c,plume.reverse(),nib*(.69+.45*mark()),mark,resist,.08);
          }
        }
      }
    }
    if (width<23 || mark()>.59*detail) continue;
    const inner=trace(12,t=>at(between(.49+.48*t,u+.09*Math.sin(t*pi))));
    if (dist(inner[0],inner.at(-1))<step*1.5) continue;
    if (mark()<.68) dotted(c,inner,step*.89,.7*nib,mark);
    else canting(c,inner.reverse(),nib*.57,mark,resist,.1);
  }
}

function leafWax(c,g,o,p,r,nib,detail,draft) {
  const ribs=veins(g,o).veins.reverse();
  for (const {points,major} of ribs) {
    const draw=fork(r);
    if (major) {
      const path=pointOn(g,points);
      canting(c,path,nib*1.23,draw,p.dark);
      canting(c,path,nib*.65,draw,resist,.21);
      continue;
    }
    const parallel=Math.abs(points[0][1])>.01;
    const lean=(draw()-.5)*.044;
    const bend=.013+.046*draw();
    const arc=points.slice(0,12+Math.floor(5*draw())).map(([t,u],i)=>{
      const k=i/16;
      return parallel ? g.pt(t,u+lean+.045*Math.sin(pi*k)) :
        g.pt(t+lean-bend*Math.sin(pi*k),u);
    });
    canting(c,arc,nib*.89,draw,p.dark,.31);
    if (!nib || !detail) continue;
    canting(c,arc,nib*(.37+.26*draw()),draw,resist,.14);
    if (draft || p.width<18 || draw()>.63*detail) continue;
    const row=points.slice(3,arc.length-1).map(([t,u],i)=>{
      const k=(i+3)/16;
      return parallel ? g.pt(t,u+lean-.095*Math.sign(u)) :
        g.pt(t+lean+.04-bend*Math.sin(pi*k),u);
    });
    dotted(c,row,Math.max(3*nib,7.8/detail),nib*.81,draw,resist,true);
  }
}

function stemWax(c,g,width,r,nib,detail,draft) {
  if (!nib) return;
  const line=fork(r), drops=fork(r);
  const step=Math.max(4*nib,7/Math.max(detail,.1));
  for (let start=0;start<g.len;) {
    const stop=Math.min(g.len,start+42+78*r());
    const side=-.23-.24*r();
    canting(c,track(g,side,start/g.len,stop/g.len),nib*1.06,line,resist,.18);
    if (detail && width>3 && !draft) {
      const row=track(g,.33,Math.max(start,stop-(18+14*drops()))/g.len,stop/g.len);
      dotted(c,row,step,nib*1.14,fork(drops));
    }
    start=stop+4+9*r();
  }
}

// A dark band follows the edge. Leave stretches of bare dye between groups
// of wax drops. Keep the dots well inside the band on both sides of a turn.
function border(c,edge,indigo,width,r,nib,detail,draft) {
  const rim=closed(edge);
  const band=Math.min(width*.24,nib*(width>20 ? 4.14 : 2.6));
  const trim=fork(r);
  const winding=Math.sign(edge.reduce((sum,a,i)=>{
    const b=edge[(i+1)%edge.length];
    return sum+a[0]*b[1]-b[0]*a[1];
  },0));
  const phase=r()*2*pi;
  const row=edge.map(([x,y],i)=>{
    const a=edge[(i+edge.length-2)%edge.length], b=edge[(i+2)%edge.length];
    const d=dist(a,b)||1;
    const t=2*pi*i/edge.length;
    const h=winding*band*(.61+.062*Math.sin(5*t+phase)+.041*Math.sin(9*t-phase))/d;
    return [x+(a[1]-b[1])*h,y+(b[0]-a[0])*h];
  });
  shape(c,rim,indigo,1,1.31*band);
  shape(c,closed(row),indigo,1,.89*band);
  if (detail && width>20 && !draft) {
    dotted(c,closed(row),Math.max(3.08*nib,8.2/detail),Math.min(.72*nib,band*.2),r,resist,true);
  }
  canting(c,rim,nib*.84,trim,resist,.95,.45);
}

export function batik(c,o,g,r,draft) {
  const p=palette(g,o);
  const {leaf,base,width}=p;
  const wax=level(o,'wax'), detail=level(o,'waxDetail');
  const nib=Math.min(width*.17,clamp(g.len*.009,.93,3.15))*wax;
  const indigo=mix(base,'#12172f',.75);
  const dye=mix(base,leaf ? '#004342' : '#451334',leaf ? .21 : .13);
  const edge=g.shaft ? g.edge : smoothContour(g.edge);
  shape(c,edge,dye);
  c.clip();
  if (g.shaft) return stemWax(c,g,width,r,nib,detail,draft);
  if (leaf) leafWax(c,g,o,p,fork(r),nib,detail,draft);
  else {
    fan(c,g,p,fork(r),nib,detail,draft);
    for (const [t,u,d] of veins(g,o).spots) {
      const center=g.pt(t,u), size=d*width*.037;
      if (nib) bead(c,center,size+.63*nib,r);
      bead(c,center,size,r,indigo);
    }
  }
  if (nib) border(c,edge,indigo,width,r,nib,detail,draft);
}
