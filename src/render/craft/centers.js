import { stemStitch } from './stem-stitch.js';
import { clamp, mix } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { knot } from './embroidery.js';
import { quillDisk, quillFold, strip } from './quilling.js';
import { resist } from './batik.js';
import { closed, level, offset, spiral } from './paths.js';

// Keep species-specific placement, orientation and counts. Small pollen
// grains use one material gesture instead of a whole petal's detail.
export function craftDab(c,o,pts,point,size,ink,r) {
  const dark = mix(ink,'#311029',.6), light = mix(ink,'#fff7c2',.66);
  const arc = pts.slice(0,6);
  switch(o.mode) {
    case 10:
      knot(c,o,point,size,ink);
      break;
    case 11: {
      const h = Math.min(2.4,size*.49)*level(o,'paperThickness');
      shape(c,offset(pts,h*.63,h),dark);
      shape(c,pts,ink);
      shape(c,arc,light,level(o,'edgeCurl')*.57);
      break;
    }
    case 12:
      shape(c,pts,ink,.88);
      shape(c,arc,dark,.3*level(o,'dryness'),size*.36);
      shape(c,[point(-.74,0),point(.54,-.13)],light,.65,size*.22);
      break;
    case 13:
      o.quillRims?.push(pts);
      strip(c,o,spiral(point,1+.76*level(o,'turns')),size*.51,ink);
      break;
    case 14:
      shape(c,pts,ink);
      if (o.wax !== 0) shape(c,closed(pts),resist,.96,size*.32*level(o,'wax'));
      break;
    case 15:
      shape(c,pts,dark);
      sweepMark(c,[point(-1,0),point(.87,-.21)],size*.8,ink,1,15,.59);
      shape(c,[point(-.68,-.44),point(.37,-.24+r()*.26)],light,
        .44*level(o,'bristles'),size*.37);
  }
}

// Use the rails of the original filament, trumpet, receptacle or rose roll.
export function craftFold(c,o,rim,path,width,ink,alpha,r,center=null) {
  const dark = mix(ink,'#301024',.58), light = mix(ink,'#ffface',.57);
  const n = clamp(Math.ceil(width*.61),2,17);
  const w = Math.max(.29,width/n);
  if (o.mode === 13) {
    if (center) return quillDisk(c,o,rim,center,width,ink);
    return quillFold(c,o,rim,path,width,ink);
  }
  if (o.mode===11) {
    const h = Math.min(3,width*.47)*level(o,'paperThickness');
    shape(c,offset(rim,h*.67,h),dark,alpha);
  }
  shape(c,rim,ink,alpha);
  switch(o.mode) {
    case 10: {
      const count = Math.ceil(n/(.42+.58*level(o,'threadWidth')));
      const split = Math.ceil(2/(.64+.78*level(o,'stitchLength')));
      for(let j=0;j<count;j++) {
        const side = (2*j+1)/count-1;
        const gauge = width/count;
        const a = split>1 ? .32+.34*r() : 1;
        for (const [u,v] of a===1 ? [[0,1]] : [[0,a],[a,1]]) {
          const rail = path(side,u,v);
          shape(c,rail,dark,alpha,gauge*1.54);
          shape(c,rail,ink,alpha,gauge*1.1);
          shape(c,rail.slice(1,-1),light,alpha*level(o,'sheen')*.76,gauge*.56);
        }
      }
      const border = Math.min(width*.29, (.5+.5*level(o,'threadWidth'))*Math.sqrt(width)*.81);
      stemStitch(c,o,rim,mix(ink,dark,.49),border,false,alpha);
      break;
    }
    case 11:
      shape(c,path(0).concat(path(1,1,0)),dark,alpha*.52*level(o,'edgeCurl'));
      shape(c,path(-.64),light,alpha*.72,w*.43);
      break;
    case 12:
      shape(c,path(.79),dark,alpha*.53*level(o,'dryness'),w);
      sweepMark(c,path(-.31),w*.64,light,alpha*.82,12);
      break;
    case 14:
      shape(c,path(.43),dark,alpha*.72,w);
      if (o.wax!==0) shape(c,closed(rim),resist,alpha,Math.min(3,width*.32)*level(o,'wax'));
      break;
    case 15:
      shape(c,path(.42).concat(path(1,1,0)),dark,alpha*.87);
      for(let j=0;j<n;j++)
        sweepMark(c,path(-.83+r()*.97,0,.48+r()*.52),w*.68,light,
          alpha*(.14+.32*level(o,'bristles')),15);
  }
}
