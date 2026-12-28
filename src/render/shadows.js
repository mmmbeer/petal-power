import { shadowBlur, shadowOffset } from '../model/shadows.js';

// Alpha tracks the coverage of the stack. White means fully lit. Cast black
// only onto earlier marks, then let the new white silhouette hide that shade.
// Fill remaining coverage from behind so bare paper never catches a shadow.
export function recordShadow(map, settings, item, ink, w, h, x, y, scale, opacity) {
  ink.save();
  ink.beginPath();
  ink.rect(0, 0, w, h);
  ink.clip();
  ink.globalCompositeOperation = 'source-in';
  ink.fillStyle = '#fff';
  ink.fillRect(0, 0, w, h);
  ink.restore();
  const stamp = () => map.drawImage(ink.canvas, 0, 0, w, h, x, y, w / scale, h / scale);
  map.save();
  map.globalAlpha = opacity;
  map.globalCompositeOperation = 'source-atop';
  if (item.castShadow !== false) {
    const [dx, dy] = shadowOffset(settings);
    map.shadowColor = 'rgba(0,0,0,' + settings.strength / 100 + ')';
    map.shadowBlur = shadowBlur;
    map.shadowOffsetX = dx;
    map.shadowOffsetY = dy;
  }
  stamp();
  map.shadowColor = 'transparent';
  map.globalCompositeOperation = 'destination-over';
  stamp();
  map.restore();
}

// Apply after the medium. Pen hatching and glass seams must never interpret a
// shadow as an ink line. Leave the finished alpha (including spray mist) intact.
export function shadePixels(pixels, mask) {
  for (let i = 0; i < pixels.length; i += 4) {
    if (!mask[i+3] || mask[i] === 255 || !pixels[i+3]) continue;
    const light = mask[i] / 255;
    pixels[i] *= light;
    pixels[i+1] *= light;
    pixels[i+2] *= light;
  }
}
