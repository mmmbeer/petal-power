import test from 'node:test';
import assert from 'node:assert/strict';
import { randomSource } from '../src/core/math.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { pressed } from '../src/render/craft/pressed.js';
import { Watercolor } from '../src/wash/dry.js';

const cosmos = {
  kind:'brush', mode:12, species:9, id:9, color:'#e34f9c', size:100,
  points:[[10,40],[170,40]], seed:143, variation:100,
};

test('water carries pigment to the drying front without creating extra pigment',()=>{
  function line(bleed) {
    const n=9;
    const front=new Float32Array(n);
    front[4]=1;
    return Watercolor.settle({
      mask:new Float32Array(n).fill(1), water:new Float32Array(n).fill(1),
      flowX:new Float32Array(n), flowY:new Float32Array(n),
      mobile:new Float32Array(n*3).fill(1), front,
    },n,1,1,bleed);
  }
  const wet=line(100);
  assert.ok(wet[12]>1 && wet[9]<1 && wet[15]<1);
  assert.ok(Math.abs(wet.reduce((sum,x)=>sum+x,0)-27)<1e-5);
  assert.ok(line(0).every(x=>x===1));
});

test('lifting follows moisture inside the stroke and preserves untouched paper',()=>{
  const o={...cosmos,mode:0};
  const pixels=new Uint8ClampedArray(80*40*4).fill(255);
  for (let i=0;i<80;i++) pixels[4*i+3]=0;
  const field=water=>Watercolor.load(pixels,80,40,{...o,water},petalGeometry(o),10,0,2,2);
  assert.ok(field(0).liftOff.every(x=>x===0));
  const {liftOff,mask}=field(100);
  assert.ok(liftOff.some(x=>x>.1));
  assert.ok(liftOff.every((x,i)=>mask[i] ? x>=0 && x<1 : x===0));
});

test('pressed petal faces transmit more than the rim without moving the veins',()=>{
  function render(translucency) {
    const o={...cosmos,translucency};
    const stops=[], paths=[];
    const ctx={
      beginPath(){paths.push([]);}, moveTo(x,y){paths.at(-1).push([x,y]);},
      lineTo(x,y){this.moveTo(x,y);}, closePath(){}, fill(){}, stroke(){}, clip(){},
      createLinearGradient(){return {addColorStop(t,color){stops.push([t,color]);}};},
    };
    pressed(ctx,o,petalGeometry(o),randomSource(o.seed),false);
    return {alpha:stops.map(([,color])=>parseInt(color.slice(7)||'ff',16)),paths};
  }
  const solid=render(0), thin=render(150);
  assert.ok(solid.alpha.every(a=>a===255));
  assert.ok(Math.min(...thin.alpha)<200);
  assert.equal(thin.alpha.at(-1),255);
  assert.equal(thin.alpha[0],255);
  assert.deepEqual(thin.paths,solid.paths);
});
