import { clamp, mix, pi, randomSource } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { flatBrush } from './gouache-brush.js';
import { level, palette, pointOn, trace, track, veins } from './paths.js';

// Mix small groups of related values on a palette. A cloudy white makes a
// different light from the warmer, more saturated color underneath it.
function colors(g,p) {
  const [red,green,blue]=[1,3,5].map(i=>parseInt(p.base.slice(i,i+2),16));
  const cool=blue>red;
  const yellow=green>blue+58 && red>green;
  const deep=p.leaf ? '#082d37' : yellow ? '#ae4921' : cool ? '#291958' : '#750d39';
  const warm=p.leaf ? '#bad64a' : cool ? '#ee88dc' : '#ffab56';
  const lamp=p.leaf ? '#e8eb82' : cool ? '#eff2ff' : '#fff6e8';
  return {
    dark:mix(p.base,deep,p.leaf ? .64 : .48),
    middle:mix(p.base,warm,.16),
    light:mix(p.base,lamp,p.leaf ? .34 : g.rose ? .28 : .53),
    chalk:mix(p.base,lamp,p.leaf ? .59 : g.rose ? .49 : .84),
  };
}

function paintLeaf(c,g,o,p,inks,r,pull) {
  const {base,width}=p;
  const {middle,light,dark,chalk}=inks;
  const {pt}=g;
  const [x,y]=pt(.57,-1), [X,Y]=pt(.57,1);
  const lit=X+Y>x+y ? -1 : 1;
  if (g.shaft) {
    pull((t,s)=>pt(t,-.31+.53*s),width*.53,middle,.12,g.steps);
    pull((t,s)=>pt(t,-.61+.17*s),width*.17,light,.65,g.steps);
    return;
  }
  const parallel=['strap','sword','parallel','stripe'].includes(g.spec?.[5]);
  const { veins: ribs }=veins(g,o);
  for (const u of [-1,1]) {
    const face=track(g,0).concat(track(g,u,1,0));
    shape(c,face,u===lit ? middle : dark);
    const count=parallel ? 3 : clamp(Math.round(g.len/41),3,9);
    for(let j=0;j<count;j++) {
      const t0=(j+.26*r())/count;
      const span=.61+.42*r();
      const high=u===lit;
      const ink=high ? mix(base,light,.19+.81*r()) : mix(dark,base,.24+.77*r());
      if(parallel) {
        pull((t,v)=>pt(t,u*(t0+.33/count+.57*v/count)),width*.28,ink,.33);
      } else {
        const reach=.29*(1-t0)+.05;
        const path=(t,v)=>pt(t0+t*reach+.71*v/count,u*(.01+span*t+.11*Math.sin(pi*t)));
        pull(path,g.len*.71/count,ink,.18+.34*r());
      }
    }
  }
  for (const {points,major} of ribs) {
    if(!major && r()<.67) continue;
    const path=pointOn(g,points);
    if (major) {
      sweepMark(c,path,width*.058,dark,.87,15);
      sweepMark(c,path.slice(0,-2),width*.032,light,.93,15);
    } else {
      sweepMark(c,path.slice(1,8+Math.floor(7*r())),width*.019,middle,.87,15);
    }
  }
  const at=.18+.21*r();
  for(let j=0;j<3;j++) {
    const u=lit*(.29+j*.19);
    const start=at+.16*r();
    const span=.13+.25*r();
    const direction=parallel ? -.04 : .2;
    pull((t,s)=>pt(start+span*t,u+.13*s+direction*lit*Math.sin(pi*t)),width*.13,
      mix(light,chalk,.13+.4*r()),.85);
  }
}

function paintPetal(c,g,o,p,inks,r,pull) {
  const {pt}=g;
  const {base,width,root,reach}=p;
  const {middle,light,dark,chalk}=inks;
  const [x,y]=pt(.61,-1), [X,Y]=pt(.61,1);
  const lit=X+Y>x+y ? -1 : 1;
  const n=clamp(Math.round(3+width/40),3,8);
  // Lay in the local color first, then model the turned side in shadow.
  // Stagger the starting points. The second pass cuts across the joins.
  for (let j=0;j<n;j++) {
    const u=lit*((j+.5)*2/n-1);
    const bow=(r()-.5)*.36;
    const span=.89+.11*r();
    const half=(1.48+.52*r())/n;
    const tone=u*lit*.37+.13+.45*(r()-.5);
    const ink=tone<0 ? mix(base,dark,-tone*1.55) : mix(middle,light,tone);
    pull((t,s)=>pt(.03+span*t,u+half*s+bow*Math.sin(pi*t)),half*width,ink,.14);
  }
  const tint=.49+.22*r();
  const count=n+1;
  for(let j=0;j<count;j++) {
    const u=lit*((j+.53)*2/count-1);
    const span=.24+.32*r();
    const t0=.89+.13*r();
    const half=(1.12+.76*r())/count;
    const bend=(r()-.5)*.32;
    const value=clamp(tint+u*lit*.42+.35*(r()-.5));
    const ink=mix(base,light,value);
    pull((t,s)=>pt(t0-t*span,u+.19*u*t+half*s+bend*Math.sin(pi*t)),
      half*width,ink,.32+.52*r());
  }
  // Separate loads for the throat preserve yellow eyes and dark flares.
  const depth=g.rose ? .19 : reach;
  for(let j=0;j<n;j++) {
    const u=(j+.5)*2/n-1, span=depth*(.78+.6*r()-.23*u*u);
    const ink=mix(root,base,r()*.34);
    pull((t,s)=>pt(t*span,u*(.69+.3*t)+1.65*s/n),width*1.6/n,ink,.59);
  }
  // The rolled lip of a rose turns across the petal. Follow the fold
  // with the edge of the brush, leaving a sliver of shadow underneath.
  if (g.rose?.side) {
    const side=g.rose.side;
    const lip=(u,w)=>(t,s)=>{
      const turn=Math.sin(pi*t)**.54;
      return pt(.21+.78*t,side*(-1+(u+w*s+.022)*turn));
    };
    pull(lip(.145,.11),width*.11,mix(base,'#420723',.43),.22,32);
    pull(lip(.07,.12),width*.12,light,.23,32);
    pull(lip(.04,.042),width*.042,mix(chalk,light,.62),.65,32);
    return;
  }
  const {veins:ribs,spots}=veins(g,o);
  for (const {points,major} of ribs) {
    if (!major) continue;
    const limit=g.form.pattern==='guides' ? .9 : depth*(1.1+r());
    const path=pointOn(g,points.filter(([t])=>t<limit));
    if(path.length<3) continue;
    sweepMark(c,path,width*(.013+.025*r()),mix(root,dark,.27),.91,15);
  }
  // Reload with a pale, stiff mixture for a few broken lights on the roll.
  const accents=1+Math.floor(3*r());
  for(let j=0;j<accents;j++) {
    const u=lit*(.07+.62*r()), half=.064+.16*r();
    const t0=.72+.26*r(), span=.13+.26*r();
    const ink=mix(light,chalk,.25+.67*r());
    pull((t,s)=>pt(t0-span*t,u+.16*Math.sin(pi*t)+half*s),half*width,ink,.84);
  }
  for (const [t,u,d] of spots) {
    const path=trace(5,a=>pt(t+.046*d*a,u-.022*a));
    sweepMark(c,path,d*width*.032,mix(root,'#49142d',.62),.96,15,.34);
  }
}

export function gouache(c,o,g,r,draft) {
  const p=palette(g,o), inks=colors(g,p);
  const texture=level(o,'bristles');
  const rough=Math.min(1.75,p.width*.084)*texture;
  const edge=g.edge.map(([x,y])=>[x+rough*(r()-.5),y+rough*(r()-.5)]);
  shape(c,edge,mix(p.base,inks.dark,.32));
  c.clip();
  const pull=(path,width,ink,dry,steps)=>{
    // Adding fine hairs at full resolution never repositions later strokes.
    const brush=randomSource(Math.floor(r()*4294967296));
    flatBrush(c,path,width,ink,brush,texture,draft,dry,steps);
  };
  if (p.leaf) paintLeaf(c,g,o,p,inks,r,pull);
  else paintPetal(c,g,o,p,inks,r,pull);
}
