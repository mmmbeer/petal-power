import { clamp, dist, mix, randomSource, TAU } from '../../core/math.js';
import { tileSize, tiler } from './tile.js';
import { course } from './rows.js';

// Disc florets read as concentric rings of smaller pieces. Each row
// closes on itself and shares its irregular boundary with the next.
function medallion(c,o,origin,R,col,accent,r,type='disk',rot=0,outline=null) {
  // Detail draws must not advance the placement stream used for picking.
  const seedValue = Math.floor(r()*4294967296);
  const { bed, tile, size } = tiler(c,o,seedValue);
  r = randomSource(seedValue ^ 0x6b43);
  const rings = clamp(Math.round(R/(size*.75)-.5),1,96);
  const pitch=R/(rings+.56);
  const count = Math.max(24,Math.ceil(TAU*R/pitch*1.3));
  const phase=r()*TAU;
  function rail(i) {
    const radius=(.56+i)*pitch;
    const points=[];
    for (let j=0;j<count;j++) {
      const a=rot+j*TAU/count;
      const lobes=type==='trumpet'? .069*Math.sin(9*(a-rot)) : .019*Math.sin(7*a+phase);
      const d=radius*(1+lobes+.013*Math.sin(a*13)) + (r()-.5)*pitch*.14;
      points.push([origin[0]+d*Math.cos(a),origin[1]+d*Math.sin(a)]);
    }
    points.push(points[0]);
    return points;
  }
  const rails=Array.from({length:rings+1},(_,i)=>rail(i));
  bed(outline || rails[rings],pitch);
  if (!c.createLinearGradient) return;
  c.save();
  c.clip();
  const seed=type==='seeds', dark=mix(col,'#190e20',seed ? .71 : .42);
  tile(rails[0].filter((_,i)=>i%Math.ceil(count/6)===0),dark,pitch);
  for(let i=1;i<=rings;i++) {
    const inner = rails[i-1], outer = rails[i];
    const start=Math.floor(r()*count);
    const cycle = a => a.slice(start,count).concat(a.slice(0,start+1));
    course(cycle(inner),cycle(outer),pitch*1.11,r,(path,v,w)=>{
      const outermost=i===rings;
      const t=i/rings;
      let tone=mix(dark,col,.22+.65*t);
      if (type==='trumpet') tone=t<.45?dark:t<.74?accent:col;
      else if (type==='halo') tone=outermost?accent:dark;
      else if (type==='pod') tone=r()<.28?dark:col;
      else if (type==='crown') tone=outermost?dark:accent;
      else if (type==='tuft') tone=mix(col,accent,.78*r());
      else if (type==='spiral'||type==='curls')
        tone=mix(col,accent,.48+.45*Math.sin(5*(v+start/count)*TAU+5*t));
      else if (seed) tone=outermost || r()<.07 ? mix(col,accent,.32+.65*r()) : tone;
      else tone=mix(col,accent,clamp(.09+.61*t*t+.42*(r()-.5)));
      tile(path,tone,w);
    });
  }
  c.restore();
}

export function mosaicCenter(b) {
  const { c,o,O,R,col,accent,grain,type,rot }=b;
  const { stroke, at, dab, wobble, count, light, dark } = b;
  const disc = (radius,base=col,edge=accent) =>
    medallion(c,o,O,R*radius,base,edge,grain,type,rot);
  // A narrow filament or a projecting anther takes a single cut strip
  // or chip. Preserve the negative space between these structures.
  if (type==='column') {
    disc(.21,dark,col);
    stroke(O,at(rot,.96),.085,.047,col,1,true);
    for (let j=0;j<10;j++) {
      const side=j%2?-1:1, t=.39+j*.043;
      const p=at(rot+side*.14/t,t+.09);
      stroke(at(rot,t),p,.03,0,accent,1,true);
      dab(p,rot+side*.5,.065,mix(accent,light,.22),.85);
    }
    for (let j=-2;j<=2;j++) dab(at(rot+j*.124,1-.025*Math.abs(j)),rot,.078,col);
    return;
  }
  if (type==='anthers'||type==='fork'||type==='beard'||type==='eye'||type==='throat') {
    const fork=type==='fork', stem=fork||type==='anthers', azalea=o.species===25;
    for (let i=0;i<count;i++) {
      const a=rot+(fork?(i-1)*.54:azalea?(i-3.5)*.34:i*TAU/count)+wobble(.075);
      const p=at(a,.82+wobble(.09));
      if (stem) {
        stroke(O,p,.046,.052,accent,1,true);
        dab(p,fork?a:a+1.35,.155,col,.47);
      } else {
        stroke(O,p,type==='beard' ? .18 : .155,-.084,type==='eye'?accent:col);
      }
    }
    return disc(type==='eye' ? .32 : .2,stem?accent:col,stem?col:accent);
  }
  if (['tuft','stars','crown','curls','spiral'].includes(type)) {
    const curled=type==='spiral'||type==='curls';
    const n=clamp(Math.round(TAU*R/(tileSize(o)*.91)),5,Math.min(40,count));
    for(let i=0;i<n;i++) {
      const a=rot+i*TAU/n;
      const tint=mix(col,accent,.13+.68*grain());
      if (curled) stroke(at(a-.55,.44),at(a+.38,.84),.18,-.18,tint);
      else {
        const p=at(a,.88+wobble(.066));
        stroke(at(a,.58),p,.075,0,tint,1,true);
        dab(p,a,.104,tint,.86);
      }
    }
    return disc(curled ? .68 : .76);
  }
  disc(.97);
}

export function mosaicFold(c,o,rim,path,width,ink,r,center) {
  if (center) return medallion(c,o,center,width,ink,mix(ink,'#ffdc88',.28),r,'disk',0,rim);
  const { bed, tile, size } = tiler(c,o,Math.floor(r()*4294967296));
  const mid=path(0);
  const len=mid.slice(1).reduce((sum,p,i)=>sum+dist(p,mid[i]),0);
  const rows=clamp(Math.round(2*width/size),1,32);
  const steps=clamp(Math.ceil(len/size*2.5),6,300);
  const rail=u=>Array.from({length:steps+1},(_,i)=>path(u,i/steps,i/steps)[0]);
  bed(rim,width);
  if (!c.createLinearGradient) return;
  c.save();
  c.clip();
  let a=rail(-1);
  for(let i=1;i<=rows;i++) {
    const b=rail(2*i/rows-1);
    const tint=mix(ink,i<=rows/2?'#ffefa9':'#47162f',.22*Math.abs(2*i-1-rows)/rows);
    course(a,b,size*.83,r,(points,v,w)=>tile(points,tint,w));
    a=b;
  }
  c.restore();
}

export function mosaicDab(c,o,point,width,ink,r) {
  const { tile, bed } = tiler(c,o,Math.floor(r()*4294967296));
  const path = [[-.96,-.68],[.45,-.94],[.98,-.42],[.84,.74],[-.61,.93],[-.93,.45]]
    .map(([x,y])=>point(x+.16*r(),y-.07*r()));
  bed(path,width);
  if (c.createLinearGradient) tile(path,ink,width);
}
