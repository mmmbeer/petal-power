import { pointBounds } from '../core/math.js';
import { defaultValue, vectorPen } from '../media/options.js';
import { sprayMargin, dripMargin } from './graffiti.js';
import { recordShadow } from './shadows.js';
import { drawable } from '../geometry/runner.js';
import { centerBox } from '../geometry/center.js';
import { petalGeometry } from '../geometry/shape.js';
import { shape, surface } from './canvas.js';
import { renderCenter } from './centers/index.js';
import { renderPetal } from './petal.js';
import { Watercolor } from '../wash/dry.js';

// Reuse one CPU-backed paint surface instead of allocating textures per move.
let stamp, ink;
function prepareStamp(W, H) {
  if (!stamp) {
    stamp = surface(256, 256);
    ink = stamp.getContext('2d', { willReadFrequently: true });
  }
  if (W > stamp.width) stamp.width = Math.ceil(W / 256) * 256;
  if (H > stamp.height) stamp.height = Math.ceil(H / 256) * 256;
  ink.clearRect(0, 0, W + 3, H + 3);
}
export function replayStroke(ctx, o, mark, lighting) {
  const { canvas, x, y, scale, alpha } = mark;
  const { width, height } = canvas;
  if (lighting !== null) {
    // Use the same cropped source and compositing path as a new stamp.
    // recordShadow turns this temporary copy white after drawing.
    prepareStamp(width, height);
    ink.drawImage(canvas, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(lighting === null ? canvas : stamp, 0, 0, width, height, x, y, width / scale, height / scale);
  ctx.restore();
  if (lighting) {
    recordShadow(lighting.map, lighting.settings, o, ink, width, height, x, y, scale, alpha);
  }
}

function drawStroke(ctx, o, scale = 1, draft = false, capture = null, lighting = null, retain = null) {
  if (o.kind !== 'center' && !drawable(o, .01)) return;
  let center = o.kind === 'center',
    g = center ? null : petalGeometry(o);
  // Final editor layers always use the same isolated stamp, including
  // when lighting is switched off. Swatches and drafts can draw directly.
  if (o.mode === 2 && o.opacity === 100 && (draft || lighting === null)) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    const pen = vectorPen(ctx, o);
    if (center) renderCenter(pen, o, draft);
    else renderPetal(pen, o, g);
    ctx.restore();
    return;
  }
  const box = center ? centerBox(o) : g.edge;
  const mural = o.mode === 9 && !center && o.graffiti !== 0;
  const pad = mural ? sprayMargin : o.mode === 10 || o.mode === 11 || o.mode === 13 ? 24 : 6;
  const [l, t, right, bottom] = pointBounds(box, pad);
  const width = right - l, height = bottom - t + (mural ? dripMargin - pad : 0);
  scale = Math.min(scale, (draft ? 900 : 2048) / Math.max(width, height));
  const W = Math.ceil(width * scale),
    H = Math.ceil(height * scale);
  prepareStamp(W, H);
  const c = ink;
  c.save();
  c.scale(scale, scale);
  c.translate(-l, -t);
  c.lineCap = c.lineJoin = 'round';
  const pen = o.mode === 2 ? vectorPen(c, o) : c;
  // Centers have several independent outlines created during painting.
  const rims = center && o.mode === 13 ? [] : null;
  if (center) renderCenter(pen, rims ? { ...o, quillRims: rims } : o, draft);
  else renderPetal(pen, o, g, draft);
  c.restore();
  if (o.mode === 0 && !draft) Watercolor.dry(c, stamp, o, g, l, t, W, H, scale);
  ctx.save();
  ctx.globalAlpha = o.opacity / 100;
  if (o.mode === 0) ctx.globalAlpha *= 1 - Watercolor.amount(o) * (center ? 0.045 : 0.065);
  // The membrane carries local translucency. Dense stems and centers
  // transmit less light than the broad petal faces.
  if (o.mode === 12) ctx.globalAlpha *= 1 - (o.translucency ?? 100) * (center ? .0007 : o.kind==='brush' ? .00135 : .00093);
  if (o.mode === 15) ctx.globalAlpha *= (o.coverage ?? defaultValue('coverage')) / 100;
  // Reduce the contrast of earlier layers in the gaps only. The paper
  // itself is still drawn at the selected stroke opacity. Use each blade
  // separately so the spaces between leaflets stay completely open.
  if (o.mode === 13) {
    const fade = (1 - (o.showThrough ?? defaultValue('showThrough')) / 100) * o.opacity / 100;
    if (fade > 0) for (const target of lighting ? [ctx, lighting.map] : [ctx]) {
      target.save();
      target.globalCompositeOperation = 'destination-out';
      if (rims) {
        for (const rim of rims) shape(target, rim, '#000000', fade);
      } else {
        shape(target, g.stalk || g.edge, '#000000', fade);
        if (g.parts) for (const blade of g.parts) shape(target, blade.edge, '#000000', fade);
      }
      target.restore();
    }
  }
  if (retain) retain(stamp, W, H, l, t, scale, ctx.globalAlpha);
  // Study playback taps the same wet mark before the next stroke reuses it.
  if (capture) capture(o, g, c.getImageData(0, 0, W, H), l, t, scale, ctx.globalAlpha);
  ctx.drawImage(stamp, 0, 0, W, H, l, t, W / scale, H / scale);
  if (lighting)
    recordShadow(lighting.map, lighting.settings, o, c, W, H, l, t, scale, ctx.globalAlpha);
  ctx.restore();
}

export { drawStroke };
