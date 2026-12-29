import { remember } from './history.js';
import { drawAll } from './render.js';
import { groupBox, selectedFlower, selectionGroup, setSelection } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { arrange } from '../model/layers.js';
import { all } from '../ui/dom.js';
import { refreshEditor } from '../ui/inspector.js';

groupBox.onchange = () => {
  if (studio.active || studio.layerDrag) return refreshEditor(false);
  commitSlider();
  const index = studio.selected;
  setSelection(groupBox.checked ? selectedFlower().indices : [index], index);
  refreshEditor(false);
};
for (const b of all('[data-order]')) b.onclick = () => reorder(b.dataset.order);
function reorder(action, group = selectionGroup(), item = studio.items[studio.selected]) {
  if (studio.active || !group.length) return;
  commitSlider();
  const before = snapshot(),
    index = group.indexOf(item);
  const result = arrange(studio.items, group, action);
  studio.items = result.list;
  const first = result.list.indexOf(result.moved[0]);
  setSelection(result.moved.map((_, i) => first + i), first + index);
  refreshEditor();
  drawAll();
  remember(before);
}
export { reorder };
