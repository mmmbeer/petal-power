import { oil } from './oil.js';
import { pencil } from './pencil.js';
import { watercolor } from './watercolor.js';

// Each tile includes source pixels beyond the output rectangle. All procedural
// fields use paper coordinates. A cropped repaint must match a full repaint.

const reach = [1, 2, 0, 20];
function finishTile({ mode, options, pixels, w, h, x, y }) {
  const pad = reach[mode];
  if (mode === 2) return pixels;
  const out = new Uint8ClampedArray((w - 2 * pad) * (h - 2 * pad) * 4);
  for (let i = 3; i < pixels.length; i += 4)
    if (pixels[i]) {
      [watercolor, pencil, null, oil][mode](pixels, out, w, h, pad, x, y, options);
      break;
    }
  return out;
}
const Media = {
  finish: finishTile,
  reach,
};

export { Media };
