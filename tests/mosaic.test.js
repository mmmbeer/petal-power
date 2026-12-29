import test from 'node:test';
import assert from 'node:assert/strict';
import { randomSource } from '../src/core/math.js';
import { readOptions, styledStroke } from '../src/media/options.js';
import { course } from '../src/render/mosaic/rows.js';
import { renderCenter } from '../src/render/centers/index.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { renderPetal } from '../src/render/petal.js';
import { flowerIds } from '../src/catalog/species.js';

const ink = '#c54039';
const mark = {
  id: 0, species: 0, kind: 'brush', seed: 83, color: ink, size: 100, mode: 16,
  points: [[40, 315], [102, 210], [66, 20]], variation: 83, radius: 91,
};

function record(settings) {
  const item = { ...mark, ...settings };
  const tiles = [], undercoat = [];
  let path;
  const c = {
    save() {}, restore() {}, clip() {}, closePath() {}, stroke() {},
    beginPath() { path = []; },
    moveTo(x,y) { assert.ok(Number.isFinite(x+y)); path.push([x,y]); },
    lineTo(x,y) { this.moveTo(x,y); },
    fill() {
      if (typeof this.fillStyle === 'string') undercoat.push(this.fillStyle);
      else tiles.push({path, glaze: this.fillStyle.stops});
    },
    createLinearGradient() {
      return { stops: [], addColorStop(t,col) { this.stops.push([t,col]); } };
    },
  };
  if (item.kind === 'center') renderCenter(c,item);
  else renderPetal(c, item, petalGeometry(item));
  return { tiles, undercoat };
}

test('mosaic grout is validated independently of the tile stock and size', () => {
  assert.deepEqual(readOptions({16:{tileSize:0,groutWidth:999,groutColor:'#abFF22',ground:'jade'}}),
    {16:{tileSize:8,groutWidth:180,groutColor:'#abff22'}});
  assert.deepEqual(readOptions({16:{tileSize:123,groutColor:'pink',ground:'constructor'}}),
    {16:{tileSize:60}});
  assert.equal(styledStroke(mark,{mode:16,options:{shadow:{angle:220}}}).mosaicLight,220);
});

test('tile joints partition a band even with stagger, slanted cuts and broken pieces', () => {
  const rail = y => Array.from({length:21},(_,i)=>[i*17,y+i*1.5]);
  let sum=0;
  course(rail(0),rail(21),17,randomSource(491),path=>{
    let twice=0;
    path.forEach(([x,y],i)=>{
      const [u,v]=path[(i+1)%path.length];
      twice+=x*v-y*u;
    });
    sum+=Math.abs(twice)/2;
  });
  assert.ok(Math.abs(sum-340*21)<1e-6);
});

test('grout color leaves fitted tile shapes and glaze intact, size changes tile count', () => {
  for (const part of [{},{kind:'leaf',id:30},{kind:'vine'},{kind:'stem'},
    {kind:'center',species:12},{kind:'center',species:3},{kind:'center',species:31}]) {
    const a = record({...part,groutColor:'#ede3cd'});
    const b = record({...part,groutColor:'#001122'});
    assert.deepEqual(a.tiles,b.tiles);
    assert.ok(a.undercoat.includes('#ede3cd') && b.undercoat.includes('#001122'));
    assert.ok(record({...part,tileSize:12}).tiles.length > record({...part,tileSize:48}).tiles.length);
  }
  const narrow = record({groutWidth:35}).tiles;
  const wide = record({groutWidth:170}).tiles;
  assert.notDeepEqual(narrow[0].path,wide[0].path);
  assert.deepEqual(record({variation:0,seed:45}),record({variation:0,seed:288}));
});

test('mosaic centers can be picked without a canvas, including fine stamens', () => {
  for (const species of flowerIds) {
    let paths=0;
    const recorder={ beginPath(){},closePath(){},moveTo(){},lineTo(){},stroke(){},fill(){paths++;} };
    renderCenter(recorder,{...mark,kind:'center',species,tileSize:8},true);
    assert.ok(paths>0 && paths<300);
  }
});
