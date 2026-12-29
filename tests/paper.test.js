import test from 'node:test';
import assert from 'node:assert/strict';
import { petalGeometry } from '../src/geometry/shape.js';
import { defaultValue, readOptions, styledStroke } from '../src/media/options.js';
import { Media } from '../src/media/finish.js';
import { paperGrain } from '../src/render/craft/paper-grain.js';

test('cut paper defaults safely and keeps the light separate from flower rotation', () => {
  assert.equal(defaultValue('paperType'),'cardstock');
  for (const paperType of ['__proto__','foil',99,null,{}])
    assert.deepEqual(readOptions({11:{paperType}}),{});
  for (const paperType of ['cardstock','construction','crepe']) {
    const options = readOptions({11:{paperType,paperTexture:800},shadow:{angle:123}});
    const item = styledStroke({angle:.75},{mode:11,options});
    assert.equal(item.paperType,paperType);
    assert.equal(item.paperTexture,200);
    assert.equal(item.angle,.75);
    assert.equal(item.paperLight,123);
  }
});

test('construction pulp varies more than card and both preserve coverage and dye', () => {
  const width = 102;
  const pixels = new Uint8ClampedArray(width*width*4);
  for (let i=0;i<pixels.length;i+=4) pixels.set([192,69,112,197],i);
  function variation(paperType,paperTexture) {
    const field = Media.finish({mode:11,options:{paperType,paperTexture},
      w:width,h:width,x:0,y:0,pixels});
    let sum = 0, sq = 0;
    for (let i=0;i<field.length;i+=4) {
      assert.equal(field[i+3],197);
      assert.ok(field[i]>field[i+2] && field[i+2]>field[i+1]);
      sum += field[i];
      sq += field[i]**2;
    }
    return sq/10000-(sum/10000)**2;
  }
  assert.equal(variation('cardstock',0),0);
  assert.equal(variation('construction',0),0);
  assert.ok(variation('construction',100)>2*variation('cardstock',100));
  // No pattern allocation with texture off, even on the ridged stock.
  paperGrain({createPattern:assert.fail},{paperType:'crepe',paperTexture:0});
});

for (const mode of [1,3,11,14,15,16]) test('guided hibiscus overlaps at the foot only in guided strokes, mode '+mode, () => {
  const item = { kind:'brush',id:3,species:3,color:'#f14155',seed:413272,
    size:100,variation:100,points:[[0,0],[200,0]],mode };
  const free = petalGeometry(item);
  const bloom = {index:0,width:.97,bend:.065};
  const guided = petalGeometry({...item,bloom});
  const vector = petalGeometry({...item,bloom,mode:2});
  assert.deepEqual(free.left[0],free.right[0]);
  assert.deepEqual(vector.left[0],vector.right[0]);
  assert.ok(guided.pt(.18,-1)[1]<-27 && guided.pt(.18,1)[1]>27);
  assert.deepEqual(guided.pt(1,0),vector.pt(1,0));
});
