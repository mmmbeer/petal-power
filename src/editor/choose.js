import { groupBox } from './selection.js';
import { commitSlider } from './slider-session.js';
import { studio } from './state.js';
import { refreshEditor } from '../ui/inspector.js';

function choose(index) {
  commitSlider();
  studio.selected = index;
  groupBox.checked = false;
  refreshEditor(false);
}

export { choose };
