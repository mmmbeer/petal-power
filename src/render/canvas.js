import { TAU, clamp } from '../core/math.js';

function surface(w, h) {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function shape(ctx, points, fill, alpha = 1, lineWidth = 0) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.globalAlpha = clamp(alpha);
  if (lineWidth) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = fill;
    ctx.stroke();
  } else {
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
}
function dot(ctx, x, y, r, color, alpha = 1) {
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function gradient(ctx, a, b, colors) {
  let g = ctx.createLinearGradient(...a, ...b);
  colors.forEach(([pos, color]) => g.addColorStop(pos, color));
  return g;
}

export { dot, gradient, shape, surface };
