import { remember, updateActions } from './history.js';
import { drawAll } from './render.js';
import { setSelection } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { storeDrawing } from './storage.js';
import { setZoom } from './view.js';
import { $ } from '../ui/dom.js';
import { refreshEditor } from '../ui/inspector.js';
import { notice } from '../ui/notice.js';
import { sync } from '../ui/settings.js';

function change(from, to) {
  if (!from.length || studio.active) return;
  commitSlider();
  to.push(snapshot());
  ({
    items: studio.items,
    mode: studio.mode,
    options: studio.options,
    selected: studio.selected,
    selection: studio.selection,
    savedDrawing: studio.savedDrawing,
  } = from.pop());
  studio.hover = null;
  sync();
  refreshEditor();
  drawAll();
  updateActions();
  storeDrawing();
}
$('#undo').onclick = () => change(studio.historyItems, studio.future);
$('#redo').onclick = () => change(studio.future, studio.historyItems);
$('#new').onclick = () => {
  if (!studio.items.length || studio.active) return;
  commitSlider();
  let before = snapshot();
  studio.items = [];
  if (studio.options.shadow) {
    const { shadow, ...mediumOptions } = studio.options;
    studio.options = mediumOptions;
    sync();
  }
  setSelection([], -1);
  refreshEditor();
  drawAll();
  remember(before);
  notice('Blank canvas. Undo to restore your drawing.');
  setZoom(1);
};
