import { studio } from './state.js';
import { flowerParts } from '../model/layers.js';
import { $ } from '../ui/dom.js';

const guides = $('#guides'),
  groupBox = $('#group');
function selectionGroup() {
  const o = studio.items[studio.selected];
  return !o ? [] : groupBox.checked ? flowerParts(studio.items, o) : [o];
}

export { groupBox, guides, selectionGroup };
