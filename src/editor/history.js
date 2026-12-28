import { studio } from './state.js';
import { storeDrawing } from './storage.js';
import { $ } from '../ui/dom.js';
import { clearGhost, showBrushHelp } from '../ui/help.js';

function updateActions() {
  clearGhost();
  showBrushHelp();
  $('#undo').disabled = !studio.historyItems.length;
  $('#redo').disabled = !studio.future.length;
}
function remember(before) {
  studio.historyItems.push(before);
  if (studio.historyItems.length > 80) studio.historyItems.shift();
  studio.future = [];
  updateActions();
  storeDrawing();
}

export { remember, updateActions };
