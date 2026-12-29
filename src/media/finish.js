import { craftFinishes } from './craft.js';
import { graphite, graphiteReach } from './graphite.js';
import { woodblock } from './woodcut.js';
import { glass } from './glass.js';
import { markers, pen } from './print.js';
import { spray } from './spray.js';
import { oil } from './oil.js';
import { pencil } from './pencil.js';
import { watercolor, watercolorReach } from './watercolor.js';

// Each tile includes source pixels beyond the output rectangle. All procedural
// fields use paper coordinates. A cropped repaint must match a full repaint.

const reach = [watercolorReach, 2, 0, 20, 2, 2, 2, graphiteReach, 16, 42, ...craftFinishes.map(() => 1)];
const techniques = [watercolor, pencil, null, oil, woodblock, markers, pen, graphite, glass, spray, ...craftFinishes];
function finishTile({ mode, options, pixels, w, h, x, y }) {
  const pad = reach[mode];
  if (mode === 2) return pixels;
  const out = new Uint8ClampedArray((w - 2 * pad) * (h - 2 * pad) * 4);
  for (let i = 3; i < pixels.length; i += 4)
    if (pixels[i]) {
      techniques[mode](pixels, out, w, h, pad, x, y, options);
      break;
    }
  return out;
}
const Media = {
  finish: finishTile,
  reach,
};

export { Media };
