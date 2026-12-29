import { setSelection } from './selection.js';
import { commitSlider } from './slider-session.js';
import { refreshEditor } from '../ui/inspector.js';

export function choose(index, toggle = false, indices = index < 0 ? [] : [index]) {
  commitSlider();
  setSelection(indices, index, toggle);
  refreshEditor(false);
}
