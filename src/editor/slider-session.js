import { remember } from './history.js';
import { drawAll } from './render.js';
import { studio } from './state.js';
import { refreshEditor } from '../ui/inspector.js';

function commitSlider(cancel = false) {
  if (!studio.sliderEdit) return;
  const { before } = studio.sliderEdit;
  studio.sliderEdit = null;
  if (cancel) {
    studio.items = before.items;
    drawAll();
    refreshEditor(false);
  } else if (studio.items !== before.items) remember(before);
}

export { commitSlider };
