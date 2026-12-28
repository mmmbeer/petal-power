import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { replaceSelected } from './transform.js';
import { rotatePart } from '../model/transform.js';
import { $, all } from '../ui/dom.js';
import { syncControls } from '../ui/inspector.js';

for (const el of all('#editor input[type=range]')) {
  el.oninput = () => {
    if (studio.active || !studio.items[studio.selected]) return;
    if (!studio.sliderEdit)
      studio.sliderEdit = {
        before: snapshot(),
      };
    const { before } = studio.sliderEdit,
      o = before.items[studio.selected],
      value = +el.value;
    const next =
      el.id === 'rotation'
        ? rotatePart(o, value)
        : {
            ...o,
            [el.id]: value,
          };
    replaceSelected(next, before);
    syncControls(el);
  };
  el.onchange = el.onblur = () => commitSlider();
  el.onpointercancel = () => commitSlider(true);
}

$('#castShadow').onchange = (event) => {
  const item = studio.items[studio.selected];
  if (!item || studio.active) return syncControls();
  commitSlider();
  studio.sliderEdit = { before: snapshot() };
  replaceSelected({ ...item, castShadow: event.target.checked }, studio.sliderEdit.before);
  commitSlider();
};
