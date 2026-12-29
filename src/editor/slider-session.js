import { refreshProgress } from '../ui/progress.js';
import { remember } from './history.js';
import { cancelPreview, flushPreview } from './preview-frame.js';
import { finishEdit } from './render.js';
import { studio } from './state.js';
import { refreshEditor } from '../ui/inspector.js';

function commitSlider(cancel = false) {
  if (!studio.sliderEdit) return;
  const { before, nudge } = studio.sliderEdit;
  if (cancel) cancelPreview();
  else flushPreview();
  studio.sliderEdit = null;
  if (cancel) {
    studio.items = before.items;
  } else if (studio.items !== before.items) remember(before);
  if (cancel || nudge) refreshEditor(false);
  finishEdit(before);
  refreshProgress();
}

export { commitSlider };
