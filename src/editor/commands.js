import { canSmooth, fitStem } from '../geometry/stem-path.js';
import { stemFrame } from '../geometry/stem.js';
import { remember } from './history.js';
import { drawAll } from './render.js';
import { setSelection } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { schedulePreview } from './preview-frame.js';
import { replaceSelected } from './transform.js';
import { refreshProgress } from '../ui/progress.js';
import { outside } from './bounds.js';
import { removeParts, relinkCopies } from '../model/attachments.js';
import { updateParts } from '../model/selection.js';
import { insertAt } from '../model/layers.js';
import { reshape } from '../model/transform.js';
import { refreshEditor } from '../ui/inspector.js';

// Key repeat shares the continuous edit session with inspector ranges.
// Accumulate every step, preview once per frame and save on key release.
function nudge(delta) {
  if (!studio.sliderEdit?.nudge) {
    commitSlider();
    studio.hover = null;
    studio.sliderEdit = { before: snapshot(), nudge: [0, 0], preview: true };
    refreshProgress();
  }
  const { before, nudge: offset } = studio.sliderEdit;
  offset[0] += delta[0];
  offset[1] += delta[1];
  schedulePreview(() => replaceSelected(o => reshape(o, 'move', offset), before, undefined, true));
}
export function editSelected(action, delta) {
  if (studio.tool !== 'select' || !studio.selection.length || studio.active || studio.layerDrag)
    return;
  if (action === 'move') return nudge(delta);
  commitSlider();
  const before = snapshot(), indices = before.selection;
  if (action === 'smooth') {
    const stem = before.items[before.selected];
    if (indices.length !== 1 || !canSmooth(stem)) return;
    const { a, spine } = stemFrame(stem);
    const samples = a.path ?? Array.from({ length: 81 }, (_, i) => spine(i / 80));
    studio.items = updateParts(before, o => ({
      ...o, points: fitStem(samples), freehand: true, smoothStem: true, curl: 0, bend1: 0, bend2: 0,
    }));
    studio.hover = null;
  } else if (action === 'delete') {
    studio.items = removeParts(before.items, indices);
    setSelection([], -1);
  } else {
    const moved = indices.map(i => reshape(before.items[i], 'move', delta));
    if (moved.some(outside)) return;
    const start = indices.at(-1) + 1;
    studio.items = insertAt(before.items, start, ...relinkCopies(before.items, moved));
    setSelection(indices.map((_, i) => start + i), start + indices.indexOf(before.selected));
  }
  refreshEditor();
  drawAll();
  remember(before);
}
