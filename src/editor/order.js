import { remember } from './history.js';
import { drawAll } from './render.js';
import { groupBox, selectionGroup } from './selection.js';
import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { arrange } from '../model/layers.js';
import { all } from '../ui/dom.js';
import { refreshEditor, syncOrder } from '../ui/inspector.js';

groupBox.onchange = syncOrder;
for (const b of all('[data-order]')) b.onclick = () => reorder(b.dataset.order);
function reorder(action, group = selectionGroup(), item = studio.items[studio.selected]) {
  if (studio.active || !group.length) return;
  commitSlider();
  const before = snapshot(),
    index = group.indexOf(item);
  const result = arrange(studio.items, group, action);
  if (group.length === 1) groupBox.checked = false;
  studio.items = result.list;
  studio.selected = studio.items.indexOf(result.moved[index]);
  refreshEditor();
  drawAll();
  remember(before);
}
export { reorder };
