import { mosaicDab, mosaicFold } from '../mosaic/centers.js';
import { paperPiece } from './paper.js';
import { stemStitch } from './stem-stitch.js';
import { clamp, mix } from '../../core/math.js';
import { shape } from '../canvas.js';
import { sweepMark } from '../marks.js';
import { knot } from './embroidery.js';
import { quillDisk, quillFold, strip } from './quilling.js';
import { bead, canting, resist } from './canting.js';
import { closed, level, spiral } from './paths.js';

// Keep species-specific placement, orientation and counts. Small pollen
// grains use one material gesture instead of a whole petal's detail.
export function craftDab(c,o,pts,point,size,ink,r) {
  if (o.mode === 16) return mosaicDab(c,o,point,size,ink,r);
  const dark = mix(ink,'#311029',.6), light = mix(ink,'#fff7c2',.66);
  switch(o.mode) {
    case 10:
      knot(c,o,point,size,ink);
      break;
    case 11:
      return paperPiece(c,o,pts,ink,size);
    case 12:
      // Dense florets keep a dark husk and a smaller exposed pollen grain.
      shape(c,pts,mix(ink,'#542711',level(o,'dryness')*(.09+.29*r())),.97);
      shape(c,pts.slice(0,6),dark,.54*level(o,'dryness'),size*.46);
      sweepMark(c,[point(-.7,-.1),point(-.22,-.44),point(.41,-.31)],size*.32,light,.79,12);
      break;
    case 13:
      o.quillRims?.push(pts);
      strip(c,o,spiral(point,1+.76*level(o,'turns')),size*.51,ink);
      break;
    case 14:
      shape(c,pts,ink);
      if (o.wax !== 0) {
        const nib=Math.min(size*.135,1.45)*level(o,'wax');
        canting(c,closed(pts),nib,r,resist,1);
        if (size>4 && level(o,'waxDetail')) bead(c,point(-.17,-.15),nib*1.28,r);
      }
      break;
    case 15:
      shape(c,pts,dark);
      // A short, loaded dab with a split at the lifting end.
      shape(c,[point(-.93,-.27),point(-.54,-.79),point(.34,-.85),point(.92,-.19),
        point(.59,.28),point(.17,.13),point(.24,.47),point(-.7,.67)],ink);
      sweepMark(c,[point(-.7,-.31),point(-.34,-.56),point(.41,-.39+r()*.23)],
        size*.24,light,.78*level(o,'bristles'),15,.44);
  }
}

// Use the rails of the original filament, trumpet, receptacle or rose roll.
export function craftFold(c,o,rim,path,width,ink,alpha,r,center=null) {
  if (o.mode === 16) return mosaicFold(c,o,rim,path,width,ink,r,center);
  const dark = mix(ink,'#301024',.58), light = mix(ink,'#ffface',.57);
  const n = clamp(Math.ceil(width*.61),2,17);
  const w = Math.max(.29,width/n);
  if (o.mode === 13) {
    if (center) return quillDisk(c,o,rim,center,width,ink);
    return quillFold(c,o,rim,path,width,ink);
  }
  if (o.mode===11) return paperPiece(c,o,rim,ink,width,alpha);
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
    case 12:
      shape(c,path(.79),dark,alpha*.62*level(o,'dryness'),w*1.36);
      shape(c,path(.07,.08,.89),'#633814',alpha*.24*level(o,'dryness'),w*.64);
      sweepMark(c,path(-.31),w*.64,light,alpha*.82,12);
      break;
    case 14:
      shape(c,path(.43),dark,alpha*.72,w);
      if (o.wax!==0) {
        const nib=Math.min(1.6,width*.145)*level(o,'wax');
        canting(c,closed(rim),nib,r,resist,1);
        if(width>8 && level(o,'waxDetail')) canting(c,path(-.37,.15,.84),nib*.6,r);
      }
      break;
    case 15:
      shape(c,path(.42).concat(path(1,1,0)),dark,alpha*.87);
      shape(c,path(-.81,.05,.89).concat(path(-.16,.89,.05)),mix(ink,light,.47),alpha*.88);
      for(let j=0;j<Math.ceil(n*.5);j++)
        sweepMark(c,path(-.81+r()*.68,.09,.42+r()*.51),w*.49,light,
          alpha*.56*level(o,'bristles'),15);
  }
}
