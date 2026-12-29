import { studio } from './state.js';
import { flowers, selectIndices } from '../model/selection.js';
import { $ } from '../ui/dom.js';

export const guides = $('#guides'), groupBox = $('#group');
export function selectionGroup() {
  return studio.selection.map(i => studio.items[i]);
}
export function selectedFlower() {
  return flowers(studio.items).find(g => g.indices.includes(studio.selected));
}
export function setSelection(indices, primary, toggle = false) {
  Object.assign(studio, selectIndices(studio.selection, indices, toggle, primary));
  studio.hover = null;
}
