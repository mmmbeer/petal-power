import assert from 'node:assert/strict';
import test from 'node:test';
import { randomSource } from '../src/core/math.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { batik } from '../src/render/craft/batik.js';
import { depositRun, dotted, resist } from '../src/render/craft/canting.js';
import { flatBrush } from '../src/render/craft/gouache-brush.js';
import { Media } from '../src/media/finish.js';

test('wax spacing follows distance even when the outline repeats a point',()=>{
  function drops(points) {
    const xs=[];
    depositRun(points,8,.8,randomSource(19),([x])=>xs.push(x));
    return xs;
  }
  const line=drops([[0,10],[140,10]]);
  const sampled=drops([[0,10],[41,10],[42,10],[42,10],[136,10],[140,10]]);
  assert.equal(sampled.length,line.length);
  assert.ok(line.length>14);
  line.forEach((x,i)=>assert.ok(Math.abs(x-sampled[i])<1e-7));
});

test('wax drops change size, drift and pause in repeatable groups',()=>{
  function run(seed) {
    const marks=[];
    depositRun([[0,0],[420,0]],8,1.4,randomSource(seed),
      ([x,y],size)=>marks.push({x,y,size}),true);
    return marks;
  }
  const marks=run(131);
  assert.deepEqual(marks,run(131));
  assert.notDeepEqual(marks,run(132));
  const gaps=marks.slice(1).map(({x},i)=>x-marks[i].x);
  assert.ok(gaps.some(g=>g>18) && gaps.some(g=>g<8));
  assert.ok(marks.some(m=>m.y<-.25) && marks.some(m=>m.y>.25));
  assert.ok(marks.some(m=>m.size>1.5) && marks.some(m=>m.size<1.1));
});

// Capture actual paths so the placement checks cover the rendered wax too.
function paths(draw) {
  const marks=[];
  let pts;
  draw({beginPath(){pts=[];},moveTo(...p){pts.push(p);},lineTo(...p){pts.push(p);},
    closePath(){},clip(){},fill(){marks.push([this.fillStyle,pts]);},
    stroke(){marks.push([this.strokeStyle,pts]);}});
  return marks;
}

test('drawn wax drops keep their shape across duplicate path samples',()=>{
  const run=points=>paths(c=>dotted(c,points,8,.8,randomSource(19)));
  const line=run([[0,0],[140,0]]);
  const split=run([[0,0],[40,0],[40,0],[90,0],[140,0]]);
  assert.ok(line.length>14);
  assert.equal(split.length,line.length);
  line.forEach(([,pts],i)=>{
    assert.ok(pts.length>6);
    pts.forEach(([x,y],j)=>{
      const [u,v]=split[i][1][j];
      assert.ok(Math.hypot(u-x,v-y)<1e-7);
    });
  });
});

test('adding batik fills preserves every main wax line and dyed petal boundary',()=>{
  const petal={kind:'brush',id:3,species:3,size:100,seed:11,variation:100,
    color:'#ce3346',points:[[0,0],[230,15]],mode:14};
  const g=petalGeometry(petal);
  const run=(wax,waxDetail)=>paths(c=>batik(c,{...petal,wax,waxDetail},g,randomSource(11),false));
  const plain=run(100,0), detailed=run(100,150);
  assert.ok(plain.some(([color])=>color===resist));
  assert.ok(detailed.length>plain.length);
  const fixed=new Set(detailed.map(m=>JSON.stringify(m)));
  assert.ok(plain.every(m=>fixed.has(JSON.stringify(m))));
  assert.ok(run(0,150).every(([color])=>color!==resist));
});

test('a dry flat brush deposits a shorter solid mass and more broken strokes',()=>{
  function pull(dry,draft=false) {
    const marks=[];
    let end;
    const c={beginPath(){end=0;},moveTo(x){end=x;},lineTo(x){end=Math.max(end,x);},
      closePath(){},fill(){marks.push(end);}};
    flatBrush(c,(t,u)=>[t*140,u*22],22,'#fe7f92',randomSource(128),1,draft,dry);
    return marks;
  }
  const wet=pull(.06),dry=pull(.98);
  assert.ok(wet[0]>dry[0]+15);
  assert.ok(dry.length>wet.length);
  assert.ok(Math.max(...dry)>dry[0]+5);
  assert.equal(dry[0],pull(.98,true)[0]);
});

test('wax cracks respect dye saturation and cannot pull hidden colors out of transparent cloth',()=>{
  const render=(hidden,options)=>{
    const w=100,h=100,pixels=new Uint8ClampedArray(w*h*4);
    for(let i=0;i<w*h;i++) pixels.set(i%w>40 ? [197,51,87,255] : [...hidden,0],4*i);
    return Media.finish({mode:14,pixels,w,h,x:-14,y:-5,options});
  };
  const gray=render([0,0,255],{dye:0});
  assert.deepEqual(gray,render([255,0,0],{dye:0}));
  assert.deepEqual(render([0,0,255]),render([255,0,0]));
  for(let k=0;k<gray.length;k+=4) {
    assert.equal(gray[k],gray[k+1]);
    assert.equal(gray[k+1],gray[k+2]);
  }
  assert.notDeepEqual(render([0,0,0]),render([0,0,0],{cracks:0}));
});
