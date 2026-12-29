import { direction } from '../model/transform.js';
import { surface } from '../render/canvas.js';
import { replayStroke } from '../render/stroke.js';
import { art, draft, S } from './canvases.js';
import { bladePaths } from './picking.js';
import { stamps } from './stamps.js';
import { studio } from './state.js';
import { damage, overlaps, paintBounds } from './bounds.js';

// Keep the export surface intact. Replace only the edited region of the
// preview with unfiltered marks in layer order until the final tiles arrive.
let overlay, ink, previewItems;
export function clearEditPreview() {
  if (!previewItems) return;
  previewItems = null;
  overlay.hidden = true;
  art.style.clipPath = '';
}
export function showingPreview() {
  return !!previewItems;
}

function drawPart(item, original) {
  const mark = stamps.get(original);
  if (mark) {
    ink.save();
    if (original !== item) {
      ink.translate(...item.points[0]);
      ink.rotate(direction(item) - direction(original));
      ink.translate(-original.points[0][0], -original.points[0][1]);
    }
    replayStroke(ink, item, mark);
    ink.restore();
    return;
  }
  // Oversized or evicted stamps still get a cheap, exact gesture outline.
  ink.save();
  ink.fillStyle = item.color;
  ink.globalAlpha = item.opacity / 100;
  if (item.kind === 'center') {
    ink.beginPath();
    if (item.cupCenter) {
      ink.translate(...item.points[0]);
      ink.rotate(direction(item));
      ink.ellipse(item.radius / 2, 0, item.radius / 2, item.radius * .18, 0, 0, 2 * Math.PI);
    } else ink.arc(...item.points[0], item.radius, 0, 2 * Math.PI);
    ink.fill();
  } else for (const path of bladePaths(item)) ink.fill(path);
  ink.restore();
}

export function showEditPreview(before, displayed, rigid) {
  if (previewItems === studio.items) return;
  const region = damage(displayed) ?? [0, 0, S, S];
  const [x, y, X, Y] = region;
  if (X <= x || Y <= y) return;
  if (!overlay) {
    overlay = surface(draft.width, draft.height);
    overlay.id = 'editPreview';
    overlay.setAttribute('aria-hidden', 'true');
    draft.before(overlay);
    ink = overlay.getContext('2d');
    overlay.addEventListener('contextrestored', clearEditPreview);
  }
  ink.setTransform(overlay.width / S, 0, 0, overlay.height / S, 0, 0);
  // Cut a window in the displayed canvas without copying or resampling
  // the untouched part of the drawing on every pointer move.
  const [l, t, r, b] = region.map(v => (v * 100 / S) + '%');
  art.style.clipPath = `polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,
    ${l} ${t},${r} ${t},${r} ${b},${l} ${b},${l} ${t})`;
  ink.clearRect(0, 0, S, S);
  ink.save();
  ink.beginPath();
  ink.rect(x, y, X - x, Y - y);
  ink.clip();
  studio.items.forEach((item, index) => {
    if (overlaps(region, paintBounds(item))) drawPart(item, rigid ? before.items[index] : item);
  });
  ink.restore();
  previewItems = studio.items;
  if (overlay.hidden) overlay.hidden = false;
}
