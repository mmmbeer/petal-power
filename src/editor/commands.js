import { remember } from './history.js';
import { drawAll } from './render.js';
import { setSelection } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { storeDrawing } from './storage.js';
import { outside } from './bounds.js';
import { insertAt } from '../model/layers.js';
import { reshape } from '../model/transform.js';
import { refreshEditor } from '../ui/inspector.js';

let nudgeEnd = null;
export function editSelected(action, delta, repeat = false) {
  if (studio.tool !== 'select' || !studio.selection.length || studio.active || studio.layerDrag)
    return;
  commitSlider();
  const before = snapshot(), indices = before.selection;
  if (action === 'delete') {
    const removed = new Set(indices);
    studio.items = before.items.filter((_, i) => !removed.has(i));
    setSelection([], -1);
  } else {
    const moved = indices.map(i => reshape(before.items[i], 'move', delta));
    if (moved.some(outside)) return;
    if (action === 'duplicate') {
      const start = indices.at(-1) + 1;
      studio.items = insertAt(before.items, start, ...moved);
      setSelection(indices.map((_, i) => start + i), start + indices.indexOf(before.selected));
    } else {
      studio.items = before.items.slice();
      indices.forEach((index, i) => studio.items[index] = moved[i]);
      studio.hover = null;
    }
  }
  refreshEditor(action !== 'move');
  drawAll();
  if (repeat && action === 'move' && nudgeEnd === before.items) storeDrawing();
  else remember(before);
  nudgeEnd = action === 'move' ? studio.items : null;
}
