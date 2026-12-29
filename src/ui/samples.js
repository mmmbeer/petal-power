import { redRose } from '../catalog/rose.js';
import { styledStroke } from '../media/options.js';
import { centerSpec, profiles } from '../catalog/species.js';
import { pi } from '../core/math.js';
import { naturalColors, studio } from '../editor/state.js';
import { petalGeometry } from '../geometry/shape.js';
import { guideStroke } from '../guides/bloom.js';
import { Media } from '../media/finish.js';
import { surface } from '../render/canvas.js';
import { drawStroke } from '../render/stroke.js';
import { $, thumbnail } from './dom.js';

const samples = new Map();
function samplePart(id, part, can, color = naturalColors(id)[part]) {
  const c = can.getContext('2d', {
    willReadFrequently: true,
  });
  if (id === redRose && part === 'center') part = 'brush';
  const a = id === redRose && part === 'brush' ? 0 : 0.59 + (id % 3) * 0.09,
    p = [Math.sin(a) * 64, -Math.cos(a) * 64];
  const o = styledStroke({
    kind: part,
    species: id,
    id: part === 'leaf' ? 30 : id,
    color,
    points: [
      [72 - p[0], 79 - p[1]],
      [71, 76],
      [72 + p[0], 79 + p[1]],
    ],
    water: +$('#brushWater').value,
    size: 100,
    variation: 100,
    opacity: 100,
    seed: 632,
  }, studio);
  if (part === 'brush') Object.assign(o, guideStroke(o, [], true, false));
  if (part === 'stem' || part === 'vine')
    o.points = [
      [36, 141],
      [49, 58],
      [112, 12],
    ];
  c.save();
  c.clearRect(0, 0, 150, 150);
  if (part === 'center') {
    o.points = [[75, 75]];
    o.radius = 61;
    o.angle = -pi * 0.5;
    if (id === 8) {
      o.cupCenter = true;
      o.points = [[75, 140]];
      o.radius = 133;
    }
    if (centerSpec(id)[0] === 'column') {
      o.points = [[43, 133]];
      o.radius = 117;
      o.angle = -1.04;
    }
  } else {
    const edge = petalGeometry(o).edge,
      xs = edge.map((p) => p[0]),
      ys = edge.map((p) => p[1]);
    const scale = 132 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    c.translate(75, 75);
    c.scale(scale, scale);
    c.translate(-(Math.min(...xs) + Math.max(...xs)) / 2, -(Math.min(...ys) + Math.max(...ys)) / 2);
  }
  drawStroke(c, o);
  c.restore();
  if (studio.mode !== 2) {
    const pad = Media.reach[studio.mode],
      im = c.getImageData(-pad, -pad, can.width + 2 * pad, can.height + 2 * pad);
    const data = Media.finish({
      mode: studio.mode,
      options: studio.mode === 3
        ? { ...studio.options[3], angle: studio.options.shadow?.angle }
        : studio.options[studio.mode],
      pixels: im.data,
      w: im.width,
      h: im.height,
      x: 0,
      y: 0,
    });
    c.putImageData(new ImageData(data, can.width, can.height), 0, 0);
  }
  return thumbnail(can);
}
// Render visible samples in small batches so a style change cannot block
// a pen stroke. Cache per medium and skip work for hidden search results.
const sampleCanvas = surface(150, 150),
  visibleSamples = new Set();
let sampleFrame = 0;
const sampleObserver = new IntersectionObserver(
  (changes) => {
    for (const { target, isIntersecting } of changes) {
      if (isIntersecting) visibleSamples.add(target);
      else visibleSamples.delete(target);
    }
    queueSamples();
  },
  {
    root: $('#flowers'),
    rootMargin: '100px',
  },
);
function queueSamples() {
  if (!sampleFrame) sampleFrame = requestAnimationFrame(refreshSamples);
}
// Refresh the selected specimen first. Only render other thumbnails when visible.
function sampleStyle() {
  return studio.mode + ':' + JSON.stringify(studio.options[studio.mode]) +
    (studio.mode === 16 || studio.mode === 11 || studio.mode === 3 ? ':' + (studio.options.shadow?.angle ?? 45) : '') +
    (studio.mode === 0 ? ':' + $('#brushWater').value : '');
}
function refreshSpecimen(target, kind, id, color) {
  const key = [kind, id, sampleStyle(), color].join(':');
  if (target.dataset.key === key) return;
  if (!samples.has(key)) {
    samples.set(key, samplePart(id, kind, sampleCanvas, color));
    if (samples.size > 96) samples.delete(samples.keys().next().value);
  }
  target.replaceChildren(samples.get(key).cloneNode());
  target.dataset.key = key;
}
function refreshSamples() {
  sampleFrame = 0;
  if (studio.active || studio.sliderEdit || studio.layerDrag) {
    setTimeout(queueSamples, 100);
    return;
  }
  const start = performance.now();
  const targets = [
    ['#previewPart', studio.part],
    ['.mini', studio.part],
    ...Object.keys(studio.colors).map((k) => ['[data-tool="' + k + '"] .specimen', k]),
  ];
  for (const [selector, kind] of targets) {
    refreshSpecimen($(selector), kind, studio.profile, studio.colors[kind]);
    if (performance.now() - start > 8) {
      queueSamples();
      return;
    }
  }
  if (!$('#library').classList.contains('open')) return;
  const style = sampleStyle();
  for (const button of visibleSamples) {
    const id = +button.dataset.species,
      key = [studio.part, style, id].join(':');
    if (button.dataset.sample === key || button.hidden) continue;
    if (!samples.has(key)) {
      samples.set(key, samplePart(id, studio.part, sampleCanvas));
      if (samples.size > 96) samples.delete(samples.keys().next().value);
    }
    button.replaceChildren(samples.get(key), profiles[id][0]);
    button.dataset.sample = key;
    if (performance.now() - start > 7) {
      queueSamples();
      break;
    }
  }
}

export { queueSamples, sampleObserver };
