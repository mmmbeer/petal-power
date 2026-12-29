import { bounds } from './bounds.js';
import { S } from './canvases.js';
import { remember } from './history.js';
import { drawAll } from './render.js';
import { groupBox } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { storeDrawing } from './storage.js';
import { independent, removePart, replacePart } from '../model/attachments.js';
import { insertAt } from '../model/layers.js';
import { reshape } from '../model/transform.js';
import { refreshEditor } from '../ui/inspector.js';

let nudgeEnd = null;
function editSelected(action, delta, repeat = false) {
  if (studio.tool !== 'select' || !studio.items[studio.selected] || studio.active || studio.layerDrag)
    return;
  commitSlider();
  const before = snapshot(),
    item = studio.items[studio.selected];
  if (action === 'delete') {
    studio.items = removePart(studio.items, studio.selected);
    studio.selected = -1;
  } else {
    const next = reshape(item, 'move', delta);
    const [x, y, X, Y] = bounds(next);
    if (x >= S || X <= 0 || y >= S || Y <= 0) return;
    if (action === 'duplicate') {
      studio.items = insertAt(studio.items, ++studio.selected, independent(next));
    } else {
      // Nudging a leaf is a precise free move, even with snapping on.
      studio.items = replacePart(studio.items, studio.selected, item.attachment ? independent(next) : next);
    }
  }
  groupBox.checked = false;
  refreshEditor(action !== 'move');
  drawAll();
  // Holding an arrow makes a single undo step.
  if (repeat && action === 'move' && nudgeEnd === before.items) storeDrawing();
  else remember(before);
  nudgeEnd = action === 'move' ? studio.items : null;
}

export { editSelected };
