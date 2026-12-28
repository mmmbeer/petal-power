import { defaultShadow, shadowReach } from '../model/shadows.js';
import { surface } from '../render/canvas.js';
import { shadePixels } from '../render/shadows.js';
import { createTilePool } from './tile-pool.js';
import { paintBounds, damage, expand, overlaps } from './bounds.js';
import { S, art, back, bc, ctx, pendingInk } from './canvases.js';
import { modes, snapshot, studio } from './state.js';
import { vectorInk } from '../media/options.js';
import { Media } from '../media/finish.js';
import { drawStroke } from '../render/stroke.js';
import { $ } from '../ui/dom.js';

const shadowMap = surface(S, S).getContext('2d', { willReadFrequently: true });
function paint(c, o, draftScale = 1, isPreview = false) {
  drawStroke(
    c,
    {
      ...o,
      color: studio.mode === 2 ? vectorInk(o.color, studio.options[2]) : o.color,
      mode: studio.mode,
      ...(studio.mode===9 ? studio.options[9] : {}),
      leading: studio.options[8]?.leading,
    },
    draftScale,
    isPreview,
    null,
    !isPreview && c === bc ? job?.lighting : null,
  );
}
// Draw in short batches off screen. A newer request supersedes the old job.
// Only a complete result replaces the previous frame, including on undo.
let job = null,
  scheduled = false,
  displayed = null;
const queue = new MessageChannel();
function schedule() {
  if (scheduled) return;
  scheduled = true;
  queue.port2.postMessage(0);
}
function busy(on) {
  $('#progress').hidden = !on || !!job?.area;
  $('#progress').textContent = on ? 'Rendering ' + modes[studio.mode].toLowerCase() + '…' : '';
  art.setAttribute('aria-busy', on);
  $('#png').disabled = $('#transparent').disabled = on;
}
// Filter the composite in tiles, including enough neighboring pixels for every
// sample. The worker queue stays bounded even if the style changes repeatedly.
// A valid base is an unfiltered composite. Never feed finished pixels back
// through a medium, even on fast successive pen releases.
let base = null;
// Reuse completed conversions while comparing the same immutable drawing.
// Two frames let a pair of styles alternate without reprocessing.
const finishes = new Map(),
  cacheLimit = 2;
const pool = createTilePool({ current: () => job, collect, sourceTile, schedule, restart: drawAll });
function drawAll() {
  const area = damage(displayed),
    pad = Media.reach[studio.mode];
  const target = area ? expand(area, pad) : [0, 0, S, S];
  if (displayed?.items !== studio.items || displayed?.options !== studio.options) finishes.clear();
  const settings = studio.options.shadow ?? defaultShadow;
  const sameBase = base?.mode === studio.mode &&
    base.options.shadow === studio.options.shadow &&
    (studio.mode !== 2 || base.options[2] === studio.options[2]) &&
    (studio.mode !== 9 || base.options[9] === studio.options[9]) &&
    (studio.mode !== 8 || base.options[8]?.leading === studio.options[8]?.leading);
  const append =
    sameBase &&
    base.items.length <= studio.items.length &&
    base.items.every((item, i) => item === studio.items[i]);
  const repair = sameBase && base.items === displayed?.items;
  job = {
    lighting: settings.strength ? { map: shadowMap, settings } : false,
    repair,
    at: append ? base.items.length : 0,
    append,
    area,
    pad,
    target,
    source: expand(target, pad),
    neighborhood: expand(target, pad + shadowReach),
    tiles: [],
    snapshot: snapshot(),
  };
  busy(true);
  if (!area && finishes.has(studio.mode)) {
    const cached = finishes.get(studio.mode);
    ctx.putImageData(cached, 0, 0);
    finishes.delete(studio.mode);
    finishes.set(studio.mode, cached);
    complete();
    return;
  }
  if (!studio.items.length) {
    base = null;
    ctx.clearRect(0, 0, S, S);
    complete();
    return;
  }
  if (target[2] <= target[0] || target[3] <= target[1]) {
    complete();
    return;
  }
  schedule();
}
function complete() {
  pendingInk.clearRect(0, 0, S, S);
  displayed = job.snapshot;
  job = null;
  busy(false);
  if (displayed.items !== studio.items || displayed.mode !== studio.mode) drawAll();
}
function renderBatch() {
  if (!job) return;
  if (job.image) {
    pool.dispatch();
    return;
  }
  const [x, y, X, Y] = job.source;
  if (!job.started) {
    base = null;
    job.started = true;
    if (!job.append) {
      // Only this region is needed when rebuilding a local edit.
      if (job.lighting) shadowMap.clearRect(x, y, X - x, Y - y);
      bc.clearRect(x, y, X - x, Y - y);
    }
  }
  const until = performance.now() + 9;
  const paths = job.snapshot.items;
  while (job.at < paths.length) {
    const stroke = paths[job.at++];
    if (job.append || !job.area) paint(bc, stroke);
    else if (overlaps(job.neighborhood, paintBounds(stroke))) {
      for (const c of job.lighting ? [bc, shadowMap] : [bc]) {
        c.save();
        c.beginPath();
        c.rect(x, y, X - x, Y - y);
        c.clip();
      }
      paint(bc, stroke);
      bc.restore();
      if (job.lighting) shadowMap.restore();
    }
    if (performance.now() >= until && job.at < paths.length) {
      // Show the first painting growing in layer order while the paper is empty.
      // Later edits replace complete frames so changes of medium never flicker.
      if (!displayed && performance.now() - (job.lastPreview || 0) > 70) {
        ctx.save();
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(back, 0, 0);
        ctx.restore();
        job.lastPreview = performance.now();
      }
      schedule();
      return;
    }
  }
  if (job.repair || job.append || !job.area) base = job.snapshot;
  if (studio.mode === 2) {
    present(bc.getImageData(x, y, X - x, Y - y), x, y);
    complete();
    return;
  }
  const [a, b, A, B] = job.target;
  job.image = ctx.createImageData(A - a, B - b);
  const size = pool.tileSize();
  for (let j = b; j < B; j += size)
    for (let i = a; i < A; i += size)
      job.tiles.push({
        job,
        x: i,
        y: j,
        w: Math.min(size, A - i),
        h: Math.min(size, B - j),
      });
  job.remaining = job.tiles.length;
  pool.dispatch();
}
function sourceTile({ x, y, w, h }) {
  const r = job.pad;
  const im = bc.getImageData(x - r, y - r, w + 2 * r, h + 2 * r);
  return {
    mode: studio.mode,
    options: job.snapshot.mode === 3 || job.snapshot.mode === 8
      ? { ...job.snapshot.options[job.snapshot.mode], angle: job.snapshot.options.shadow?.angle }
      : job.snapshot.options[job.snapshot.mode],
    pixels: im.data,
    x,
    y,
    w: im.width,
    h: im.height,
  };
}
function present(image, x, y) {
  if (job.lighting) {
    const mask = shadowMap.getImageData(x, y, image.width, image.height);
    shadePixels(image.data, mask.data);
  }
  ctx.putImageData(image, x, y);
}
function collect({ x, y, w, h }, data) {
  const [left, top] = job.target,
    im = job.image;
  for (let j = 0; j < h; j++)
    im.data.set(data.subarray(4 * j * w, 4 * (j + 1) * w), 4 * ((y + j - top) * im.width + x - left));
  if (--job.remaining === 0) {
    present(im, left, top);
    if (!job.area) {
      finishes.set(studio.mode, im);
      if (finishes.size > cacheLimit) finishes.delete(finishes.keys().next().value);
    }
    complete();
  }
}
queue.port1.onmessage = () => {
  scheduled = false;
  renderBatch();
};
art.addEventListener('contextrestored', () => {
  displayed = null;
  drawAll();
});
for (const canvas of [back, shadowMap.canvas]) canvas.addEventListener('contextrestored', () => {
  base = null;
  drawAll();
});

export { displayed, drawAll, job, paint };
