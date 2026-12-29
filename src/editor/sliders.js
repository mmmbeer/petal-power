import { commitSlider } from './slider-session.js';
import { snapshot, studio } from './state.js';
import { replaceSelected } from './transform.js';
import { withStemWidth } from '../model/transform.js';
import { rotation } from '../model/selection.js';
import { $, all } from '../ui/dom.js';
import { refreshEditor, syncControls } from '../ui/inspector.js';

function apply(id, value, control) {
  if (studio.active || studio.layerDrag || !studio.selection.length) return;
  studio.sliderEdit ??= { before: snapshot() };
  const { before } = studio.sliderEdit;
  const edit = id === 'rotation' ? rotation(before, value) : o => {
    if (id === 'stemWidth') return withStemWidth(o, value);
    if (id === 'radius' && o.kind !== 'center') return o;
    if (id === 'curl' && o.kind === 'center') return o;
    return { ...o, [id]: value };
  };
  replaceSelected(edit, before);
  syncControls(control);
}

for (const el of all('#editor input[type=range]')) {
  el.oninput = () => apply(el.id, +el.value, el);
  el.onchange = el.onblur = () => commitSlider();
  el.onpointercancel = () => commitSlider(true);
}

function change(id, value) {
  if (studio.active || studio.layerDrag) return syncControls();
  commitSlider();
  apply(id, value);
  commitSlider();
  if (id === 'color') refreshEditor();
}

$('#castShadow').onchange = e => change('castShadow', e.target.checked);
$('#editColor').onchange = e => change('color', e.target.value);
for (const swatch of all('#editColors button')) {
  swatch.style.setProperty('--pigment', swatch.dataset.color);
  swatch.onclick = () => change('color', swatch.dataset.color);
}
