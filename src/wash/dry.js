import { surface } from '../render/canvas.js';
import { amount, load } from './load.js';
import { settle } from './settle.js';

// One wash per gesture. Adapted from the wet mask, mobile pigment and
// deposition concepts in Curtis et al., Computer-Generated Watercolor.
// https://grail.cs.washington.edu/projects/watercolor/paper_small.pdf
// See also DiVerdi et al., Painting with Polygons, for stroke-local methods.
// https://research.adobe.com/publication/a-procedural-watercolor-engine/
// This is a bounded drying approximation, not a shallow-water PDE solver.

let layer, brush;
const limit = 192;
function dry(ctx, stamp, o, g, left, top, W, H, scale) {
  if (Math.min(W, H) < 5) return;
  if (!layer) {
    layer = surface(limit, limit);
    brush = layer.getContext('2d', {
      willReadFrequently: true,
    });
  }
  const ratio = Math.min(0.56, limit / Math.max(W, H)),
    w = Math.ceil(W * ratio),
    h = Math.ceil(H * ratio);
  brush.clearRect(0, 0, w + 1, h + 1);
  brush.drawImage(stamp, 0, 0, W, H, 0, 0, w, h);
  const im = brush.getImageData(0, 0, w, h),
    p = im.data,
    level = amount(o);
  const fields = load(p, w, h, o, g, left, top, W / (scale * w), H / (scale * h));
  const pigment = settle(fields, w, h, 3 + Math.round(level * 5), o.paperBleed);
  for (let i = 0; i < w * h; i++) {
    if (!fields.mask[i]) {
      p[4 * i + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c++) {
      const density =
        (pigment[3 * i + c] * (1 + fields.front[i] * 1.29)) / Math.max(0.6, fields.mask[i]);
      p[4 * i + c] = 260 * Math.exp(-density) - 5;
    }
    p[4 * i + 3] = 255 * fields.mask[i];
  }
  brush.putImageData(im, 0, 0);
  // Preserve fine details and an exact, editable silhouette. The coarse
  // field supplies more of the color where the brush held more water.
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = (0.55 + 0.42 * level) * (g ? 1 : 0.66);
  ctx.drawImage(layer, 0, 0, w, h, 0, 0, W, H);
  // Lift only this stamp. Unpainted fibers reveal the underlying glaze
  // or transparent paper and don't turn into opaque white on export.
  if (level>0) {
    for (let i=0;i<w*h;i++) p[4*i+3]=255*fields.liftOff[i];
    brush.putImageData(im,0,0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(layer,0,0,w,h,0,0,W,H);
  }
  ctx.restore();
}
const Watercolor = {
  amount,
  load,
  settle,
  dry,
};

export { Watercolor };
