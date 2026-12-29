import { canSmooth, fitStem } from '../geometry/stem-path.js';
import { stemFrame } from '../geometry/stem.js';
import { remember } from './history.js';
import { drawAll } from './render.js';
import { setSelection } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { storeDrawing } from './storage.js';
import { outside } from './bounds.js';
import { removeParts, relinkCopies } from '../model/attachments.js';
import { updateParts } from '../model/selection.js';
import { insertAt } from '../model/layers.js';
import { reshape } from '../model/transform.js';
import { refreshEditor } from '../ui/inspector.js';

let nudgeEnd = null;
export function editSelected(action, delta, repeat = false) {
  if (studio.tool !== 'select' || !studio.selection.length || studio.active || studio.layerDrag)
    return;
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
    const move = o => reshape(o, 'move', delta);
    if (action === 'duplicate') {
      const moved = indices.map(i => move(before.items[i]));
      if (moved.some(outside)) return;
      const start = indices.at(-1) + 1;
      studio.items = insertAt(before.items, start, ...relinkCopies(before.items, moved));
      setSelection(indices.map((_, i) => start + i), start + indices.indexOf(before.selected));
    } else {
      const items = updateParts(before, move);
      if (indices.some(i => outside(items[i]))) return;
      studio.items = items;
      studio.hover = null;
    }
  }
  refreshEditor(action !== 'move');
  drawAll();
  if (repeat && action === 'move' && nudgeEnd === before.items) storeDrawing();
  else remember(before);
  nudgeEnd = action === 'move' ? studio.items : null;
}
