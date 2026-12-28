import { vectorPen } from '../media/options.js';
import { sprayMargin, dripMargin } from './graffiti.js';
import { recordShadow } from './shadows.js';
import { dist } from '../core/math.js';
import { centerBox } from '../geometry/center.js';
import { petalGeometry } from '../geometry/shape.js';
import { surface } from './canvas.js';
import { renderCenter } from './centers/index.js';
import { renderPetal } from './petal.js';
import { Watercolor } from '../wash/dry.js';

// Reuse one CPU-backed paint surface instead of allocating textures per move.
let stamp, ink;
function prepareStamp() {
  if (stamp) return;
  stamp = surface(256, 256);
  ink = stamp.getContext('2d', {
    willReadFrequently: true,
  });
}
function drawStroke(ctx, o, scale = 1, draft = false, capture = null, lighting = null) {
  if (o.kind !== 'center' && dist(o.points[0], o.points.at(-1)) < 0.01) return;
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
  const pad = mural ? sprayMargin : 6;
  let xs = box.map((p) => p[0]),
    ys = box.map((p) => p[1]),
    l = Math.floor(Math.min(...xs)) - pad,
    t = Math.floor(Math.min(...ys)) - pad;
  let width = Math.ceil(Math.max(...xs) - l) + pad,
    height = Math.ceil(Math.max(...ys) - t) + (mural ? dripMargin : 6);
  scale = Math.min(scale, (draft ? 900 : 2048) / Math.max(width, height));
  prepareStamp();
  const W = Math.ceil(width * scale),
    H = Math.ceil(height * scale),
    c = ink;
  if (W > stamp.width) stamp.width = Math.ceil(W / 256) * 256;
  if (H > stamp.height) stamp.height = Math.ceil(H / 256) * 256;
  c.clearRect(0, 0, W + 3, H + 3);
  c.save();
  c.scale(scale, scale);
  c.translate(-l, -t);
  c.lineCap = c.lineJoin = 'round';
  const pen = o.mode === 2 ? vectorPen(c, o) : c;
  if (center) renderCenter(pen, o, draft);
  else renderPetal(pen, o, g, draft);
  c.restore();
  if (o.mode === 0 && !draft) Watercolor.dry(c, stamp, o, g, l, t, W, H, scale);
  ctx.save();
  ctx.globalAlpha = o.opacity / 100;
  if (o.mode === 0) ctx.globalAlpha *= 1 - Watercolor.amount(o) * (center ? 0.045 : 0.065);
  // Study playback taps the same wet mark before the next stroke reuses it.
  if (capture) capture(o, g, c.getImageData(0, 0, W, H), l, t, scale, ctx.globalAlpha);
  ctx.drawImage(stamp, 0, 0, W, H, l, t, W / scale, H / scale);
  if (lighting)
    recordShadow(lighting.map, lighting.settings, o, c, W, H, l, t, scale, ctx.globalAlpha);
  ctx.restore();
}

export { drawStroke };
