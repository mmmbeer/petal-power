import { modes } from '../src/editor/state.js';
import assert from 'node:assert/strict';
import { flowerIds, profiles, leafSpec, centerSpec } from '../src/catalog/species.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { traceTip, axis } from '../src/geometry/axis.js';
import { renderCenter } from '../src/render/centers/index.js';
import { drawStroke } from '../src/render/stroke.js';
import { vectorFile } from '../src/export/svg.js';
import { loadedBrush } from '../src/render/marks.js';
import { randomSource } from '../src/core/math.js';

const noop = () => {};
let count = 0;
function check(...values) {
  values.forEach((n) => assert.ok(Number.isFinite(n)));
  count++;
}
const context = {
  clearRect: noop,
  save: noop,
  restore: noop,
  clip: noop,
  beginPath: noop,
  closePath: noop,
  createImageData(w, h) {
    return { data: new Uint8Array(w * h * 4) };
  },
  putImageData: noop,
  createLinearGradient(...points) {
    check(...points);
    return { addColorStop: noop };
  },
  getImageData(w0, h0, w, h) {
    return this.createImageData(w, h);
  },
  createPattern() {
    return { setTransform(matrix) { check(...Object.values(matrix)); } };
  },
  arc: check,
  moveTo: check,
  lineTo: check,
  fill: noop,
  stroke: noop,
  drawImage: noop,
  fillRect: noop,
  translate: check,
  scale: check,
  resetTransform: noop,
  canvas: { width: 512, height: 512 },
};
globalThis.document = { createElement: () => ({ getContext: () => context }) };
{
  assert.equal(profiles.length - 1, 31);
  let list = [];
  for (const id of flowerIds)
    for (let mode = 0; mode < modes.length; mode++) {
      const item = {
        kind: 'brush',
        id,
        mode,
        color: profiles[id][1],
        points: [
          [540, 800],
          [290, 480],
          [320, 250],
          [580, 120],
        ],
        size: 100,
        variation: 65,
        seed: 4567,
        opacity: 100,
      };
      let geo = petalGeometry(item);
      assert.deepEqual(geo.edge, petalGeometry(item).edge);
      assert.notDeepEqual(geo.edge, petalGeometry({ ...item, seed: 1234 }).edge);
      assert.deepEqual(
        petalGeometry({ ...item, variation: 0 }).edge,
        petalGeometry({ ...item, variation: 0, seed: 1234 }).edge,
      );
      drawStroke(context, item);
      list.push(item);
    }
  let svg = vectorFile(
    list.concat([
      { ...list[0], kind: 'center', radius: 50 },
      { ...list[0], kind: 'leaf', id: 30 },
    ]),
  );
  assert.ok(/C[0-9-]/.test(svg));
  assert(!/NaN|Infinity|undefined|<image/.test(svg));
  assert.equal((svg.match(/<g opacity=/g) || []).length, list.length + 2);
  assert.equal((svg.match(/<g /g) || []).length, (svg.match(/<\/g>/g) || []).length);
}
console.log('Passed 31 profiles × 17 styles, SVG groups and ' + count + ' numerical drawing checks');
{
  for (let id = 0; id < profiles.length; id++) {
    const item = {
      kind: id === 30 ? 'leaf' : 'brush',
      id,
      mode: 0,
      color: profiles[id][1],
      size: 100,
      variation: 55,
      seed: 1234,
      opacity: 100,
    };
    let points = [[900, 900]];
    for (let pass = 0; pass < 4; pass++) {
      for (const y of [250, 400, 550, 860, 898, 900, 902, 1050, 1600, 1400, 920, 899, 600]) {
        points = traceTip(points, [900, y]);
        const actual = petalGeometry({ ...item, points });
        const direct = petalGeometry({
          ...item,
          points: [
            [900, 900],
            [900, y],
          ],
        });
        assert.equal(actual.len, Math.abs(y - 900));
        assert.deepEqual(actual.edge, direct.edge);
      }
    }
  }
  let path = [[100, 200]];
  for (let i = 0; i < 2000; i++) {
    const p = [100 + Math.sin(i * 0.06) * 100, 200 + Math.sin(i * 0.01) * 120];
    path = traceTip(path, p);
    assert(path.length <= 180);
    assert.deepEqual(path.at(-1), p);
  }
  const curved = axis([
    [0, 0],
    [75, -120],
    [0, -240],
  ]);
  assert(curved.sample(0.5)[0] > 30);
}
console.log(
  'Passed repeated reversals for 31 petals and leaves, retracing the base and a 2,000-point drag',
);
{
  const leafShapes = new Set(),
    heads = new Set();
  for (const species of flowerIds) {
    const leaf = leafSpec(species),
      head = centerSpec(species);
    assert(leaf && head, profiles[species][0]);
    for (let mode = 0; mode < modes.length; mode++) {
      let stem = {
        kind: 'leaf',
        id: 30,
        species,
        mode,
        points: [
          [540, 800],
          [360, 680],
          [430, 350],
        ],
        variation: 57,
        opacity: 100,
        size: 100,
        seed: 97,
        color: leaf[0],
      };
      let heart = {
        ...stem,
        id: species,
        kind: 'center',
        points: [[490, 340]],
        angle: 0.57,
        radius: head[4],
        color: head[1],
      };
      drawStroke(context, stem);
      drawStroke(context, heart);
      const geo = petalGeometry(stem);
      if (leaf[6]) assert.equal(geo.parts.length, leaf[6] * 2 + 1);
      const back = petalGeometry({
        ...stem,
        points: [
          [200, 250],
          [200, 80],
          [200, 220],
          [200, 300],
        ],
      });
      assert.deepEqual(
        back.edge,
        petalGeometry({
          ...stem,
          points: [
            [200, 250],
            [200, 300],
          ],
        }).edge,
      );
      if (mode === 2) {
        const svg = vectorFile([stem, heart]);
        assert(!/undefined|NaN|Infinity|<image/.test(svg));
        assert.equal((svg.match(/<g /g) || []).length, (svg.match(/<\/g>/g) || []).length);
        leafShapes.add(JSON.stringify(geo.edge));
        heads.add(vectorFile([heart]));
      }
    }
  }
  assert.equal(leafShapes.size, flowerIds.length);
  assert.equal(heads.size, flowerIds.length);
}
console.log('Passed 31 leaf and center pairs in 17 media with distinct shapes and vector output');
// Changing medium or moving from preview to full detail must not rearrange
// the seeds, anthers or lobes. The center eraser uses these same silhouettes.
{
  function silhouettes(item, draft) {
    const fills = [], clips = [];
    let current, clip;
    const pen = {
      createLinearGradient: context.createLinearGradient,
      beginPath() {
        current = [];
      },
      moveTo(x, y) {
        current.push([x, y]);
      },
      lineTo(x, y) {
        current.push([x, y]);
      },
      arc(x,y,r) {
        current.push([x-r,y], [x+r,y], [x,y-r], [x,y+r]);
      },
      closePath() {},
      stroke() {
        if (item.mode >= 10) fills.push(clip ?? current);
      },
      save() { clips.push(clip); },
      clip() { clip = current; },
      restore() { clip = clips.pop(); },
      fill() {
        // The marker traverses the bounding box inside a silhouette clip.
        fills.push(clip ?? current);
      },
    };
    renderCenter(pen, item, draft);
    return fills;
  }
  for (const species of flowerIds) {
    const head = {
      kind: 'center',
      points: [[0, 0]],
      seed: 497,
      species,
      mode: 2,
      angle: 1.4,
      radius: 600,
      color: centerSpec(species)[1],
      opacity: 100,
      variation: 100,
    };
    const blank = { ...head, variation: 0 };
    assert.deepEqual(silhouettes(blank, true), silhouettes({ ...blank, seed: 701 }, true));
    for (let mode = 0; mode < modes.length; mode++) {
      const sample = { ...head, mode };
      const preview = silhouettes(sample, true),
        final = silhouettes(sample, false);
      assert(preview.length > 1);
      // Repeated brush marks can share a clip. Measure each distinct path once.
      const bounds = (points) => [...new Set(points)].flat().reduce((m, p) => Math.max(m, Math.hypot(...p)), 0);
      assert(bounds(final) < head.radius * 1.3, profiles[species][0]);
      assert(Math.abs(bounds(preview) - bounds(final)) < head.radius * 0.025, profiles[species][0]);
    }
    const svg = vectorFile([head]);
    assert.equal(svg, vectorFile([head]));
    assert.notEqual(svg, vectorFile([{ ...head, seed: 378 }]));
    assert(!svg.includes('<image'));
  }
}
console.log('Passed maximum-radius center bounds, draft coverage, seed controls and SVG repeatability');
// Check split bristle tracks even with the most uneven brush loads.
// The center renderer projects them through fractional powers of sin(pi*t).
{
  for (let seed = 1; seed <= 250; seed++) {
    const sample = (t, u) => {
      assert.ok(t >= 0 && t <= 1 && Number.isFinite(u));
      return [t, u];
    };
    loadedBrush(
      context,
      sample,
      seed / 6,
      '#908877',
      '#663322',
      '#cccaaa',
      randomSource(seed),
      seed % 5 === 0,
    );
  }
}
console.log('Passed bristle endpoints across 250 brush loads');

// Apply transparency once to the whole mark. Raising a layer's opacity
// must not alter the relative opacity of a crease or a bristle track.
for (const kind of ['brush','center','leaf','stem','vine']) {
  const alpha = (mode, options) => {
    let result;
    const probe = { ...context, drawImage() { result = this.globalAlpha; } };
    drawStroke(probe, {
      kind, mode, species: 6, id: kind === 'leaf' ? 30 : 6, seed: 17,
      variation: 90, color: '#f68f53', opacity: 80, size: 100, radius: 26,
      points: [[30,180],[60,125],[140,60]], ...options,
    });
    return result;
  };
  assert.equal(alpha(15,{coverage:50}), .4);
  assert.equal(alpha(15,{coverage:100}), .8);
  assert.equal(alpha(12,{translucency:0}), .8);
  assert(alpha(12,{translucency:200}) < alpha(12,{translucency:100}));
}

// The lower layer fades inside the outline. The incoming strip keeps its
// original opacity, even at either end of the visibility slider.
for (const kind of ['brush','center','leaf','stem','vine']) {
  for (const showThrough of [undefined,0,100]) {
    let opacity;
    const fades = [];
    const probe = {
      ...context,
      save() { this.saved = this.globalAlpha; },
      restore() { this.globalAlpha = this.saved; },
      fill() {
        assert.equal(this.globalCompositeOperation,'destination-out');
        fades.push(this.globalAlpha);
      },
      drawImage() { opacity = this.globalAlpha; },
    };
    drawStroke(probe, {
      kind, showThrough, mode:13, species:1, id:kind==='leaf'?30:1, seed:72,
      variation:90, color:'#d75776', opacity:80, size:116, radius:49,
      points:[[45,365],[110,192],[200,45]],
    });
    assert.equal(opacity,.8);
    if (showThrough === 100) assert.equal(fades.length,0);
    else {
      assert.ok(fades.length>0,kind);
      for (const fade of fades) assert.ok(Math.abs(fade-(showThrough === 0 ? .8 : .52)) < 1e-8);
    }
  }
}
