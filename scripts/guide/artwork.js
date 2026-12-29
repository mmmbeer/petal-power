// Optional art rebuild. The static site and its tests use the checked-in images.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { flowerIds } from '../../src/catalog/species.js';
import { randomSource } from '../../src/core/math.js';
import { naturalColors } from '../../src/editor/state.js';
import { guideStroke, startAngle } from '../../src/guides/bloom.js';
import { tapDemo } from '../../src/guides/tap-demo.js';
import { paintStudyMarks } from '../../src/studies/paint.js';
import { studioStudies } from '../../src/studies/drawings.js';
import { slug } from '../../src/catalog/slug.js';

const { Canvas, ImageData } = createRequire(import.meta.url)('@napi-rs/canvas');
Object.assign(globalThis, { OffscreenCanvas: Canvas, ImageData });
const dir = new URL('../../src/assets/flowers/', import.meta.url);
mkdirSync(dir, { recursive: true });
const save = (name, data) => writeFileSync(new URL(name, dir), data);

function watercolor(strokes, w) {
  const canvas = new Canvas(w, w);
  const context = canvas.getContext('2d');
  function receive({ pixels }) {
    context.putImageData(new ImageData(pixels, w, w), 0, 0);
  }
  for (const _ of paintStudyMarks([{ strokes, w }], receive)) { /* finish all marks */ }
  return canvas;
}

function part(kind, species, points, seed, size, color) {
  return { kind, species, id: kind === 'leaf' ? 30 : species, points, seed,
    size, color: color || naturalColors(species)[kind], opacity: 100, water: 55, variation: 63 };
}

function bloom(id, x, y, r, angle, seed, color, size = 100) {
  const points = [[x,y], [x + r * Math.cos(angle), y + r * Math.sin(angle)]];
  const first = guideStroke(part('brush', id, points, seed, size, color), [], true, false);
  return [first, ...tapDemo(first, true, naturalColors(id).center).steps.map(step => step.mark)];
}

function portraits() {
  for (const id of flowerIds) {
    const up = id === 8 || id === 31, down = id === 26;
    const y = up ? 1520 : down ? 260 : 900;
    const r = up ? 1240 : down ? 1120 : id === 7 ? 575 : 664;
    const strokes = bloom(id, 900, y, r, startAngle(id), 43153 + 163 * id);
    const strip = new Canvas(400, 200);
    const middle = Math.ceil(strokes.length / 2);
    for (const [i, count] of [1, middle].entries()) {
      strip.getContext('2d').drawImage(watercolor(strokes.slice(0, count), 200), 200*i, 0);
    }
    save(slug(id) + '-steps.webp', strip.toBuffer('image/webp', 85));
    save(slug(id) + '.webp', watercolor(strokes, 560).toBuffer('image/webp', 90));
  }
  const logo = studioStudies()[0].strokes;
  for (const w of [48, 180, 512]) save('icon-' + w + '.png', watercolor(logo, w).toBuffer('image/png'));
}

function field() {
  const random = randomSource(94975);
  const choose = items => items[Math.floor(random() * items.length)];
  const greens = ['#316f55','#618846','#367970','#8ba549','#537842'];
  const tones = { 2: ['#fffdf2','#fff7da'], 9: ['#f04057','#f96c5b','#e83d75'],
    5: ['#ff5a32','#ed3f33'], 19: ['#6861d7','#536ec1'], 12: ['#ffb312'], 0: ['#ffb82c'] };
  const strokes = [];
  function plant(id,x,y,r) {
    const foot = x + (random() - .5) * 325;
    const mid = [(foot + x) / 2 + (random() - .5) * 110, (1450+y)/2];
    const seed = Math.round(random()*1e7);
    strokes.push(part('stem',id,[[foot,1450],mid,[x,y]],seed,45+random()*44,choose(greens)));
    for (const side of [-1, 1]) {
      const k = .22 + random()*.55;
      const u = x*(1-k)**2 + 2*k*(1-k)*mid[0] + foot*k*k;
      const v = y+(1450-y)*k;
      const length = 55 + random()*135;
      strokes.push(part('leaf',id,[[u,v],[u+side*length*.6,v-20],[u+side*length,v-length*.65]],
        seed + side,120,choose(greens)));
    }
    strokes.push(...bloom(id,x,y,r,random()*6,seed+5,choose(tones[id]),110));
  }
  for (let i=0;i<27;i++) plant(choose([2,9,19,0]),i*72,665+random()*270,32+random()*48);
  for (const p of [
    [2,22,601,137],[9,245,630,192],[19,476,486,82],[2,602,660,109],[5,820,552,158],
    [19,1014,738,78],[12,1240,604,228],[2,1490,605,102],[9,1730,538,184],
    [19,94,903,110],[0,350,861,112],[9,581,979,192],[2,843,887,132],
    [9,1084,1031,190],[5,1438,887,152],[2,1687,947,180],
    [5,170,1237,213],[2,400,1176,125],[19,757,1141,99],[12,904,1364,205],
    [19,1254,1220,101],[9,1495,1319,197],[0,1770,1224,122],
  ]) plant(...p);
  for (let i=0;i<14;i++) plant(choose([2,19]),random()*1800,1100+random()*275,28+random()*37);
  const result = new Canvas(1200,630), ctx = result.getContext('2d');
  const sky = ctx.createLinearGradient(0,0,0,630);
  sky.addColorStop(0,'#c6e7ea');
  sky.addColorStop(.4,'#fff6dc');
  sky.addColorStop(1,'#629056');
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,1200,630);
  ctx.drawImage(watercolor(strokes,1200),0,-200);
  save('field.jpg',result.toBuffer('image/jpeg',91));
}

if (process.argv[2] !== 'field') portraits();
if (process.argv[2] !== 'portraits') field();
