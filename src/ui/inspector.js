import { stemWidth } from '../geometry/stem.js';
import { canSmooth } from '../geometry/stem-path.js';
import { renderLayers, revealLayer } from './layer-list.js';
import { drawGuides } from '../editor/handles.js';
import { groupBox, guides, selectedFlower, selectionGroup, setSelection } from '../editor/selection.js';
import { studio } from '../editor/state.js';
import { centerLimit, degrees } from '../model/transform.js';
import { $, all, pressed } from './dom.js';
import { chip, partName } from './labels.js';

export function syncRange(el, mixed = false) {
  const value = (100 * (el.value - el.min)) / (el.max - el.min) + '%';
  if (el.style.getPropertyValue('--value') !== value) el.style.setProperty('--value', value);
  const text = mixed ? 'Mixed' : el.value + (el.id === 'rotation' ? '°' : el.id === 'radius' ? ' px' : '%');
  if (el.previousElementSibling.textContent !== text) el.previousElementSibling.textContent = text;
}
export function syncGeometry() {
  const item = studio.items[studio.selected];
  if (!item) return;
  const angle = $('#rotation');
  angle.value = degrees(item);
  syncRange(angle);
  if (item.kind === 'center') {
    const radius = $('#radius');
    radius.value = Math.round(item.radius);
    syncRange(radius);
  }
}
function syncControls() {
  const o = studio.items[studio.selected];
  if (!o) return;
  const group = selectionGroup();
  const shadow = $('#castShadow');
  shadow.checked = group.every(item => item.castShadow !== false);
  shadow.indeterminate = !shadow.checked && group.some(item => item.castShadow !== false);
  const uniform = group.every(item => item.color === o.color);
  $('#editColor').value = o.color;
  for (const swatch of all('#editColors button'))
    pressed(swatch, uniform && swatch.dataset.color === o.color);
  const center = group.find(item => item.kind === 'center');
  const blade = group.find(item => item.kind !== 'center');
  if (center) {
    $('#radiusLabel').firstChild.textContent = center.cupCenter ? 'Height ' : 'Radius ';
    $('#radius').max = Math.min(...group.filter(item => item.kind === 'center').map(centerLimit));
  }
  const stalks = group.filter(item => stemWidth(item) != null);
  const widthLabel = $('#stemWidthLabel');
  widthLabel.hidden = !stalks.length;
  widthLabel.firstChild.textContent = group.length > 1 ? 'Stem/vine width ' : 'Width ';
  $('#curlLabel').hidden = !blade;
  $('#radiusLabel').hidden = !center;
  $('#waterLabel').hidden = studio.mode !== 0;
  const values = {
    rotation: degrees(o),
    radius: center?.radius,
    curl: blade ? blade.curl ?? 0 : undefined,
    water: o.water ?? 58,
    stemWidth: stalks.length ? stemWidth(o) ?? stemWidth(stalks[0]) : undefined,
  };
  for (const [id, value] of Object.entries(values)) {
    if (value == null) continue;
    const el = $('#' + id);
    el.value = Math.round(value);
    syncRange(el, id === 'stemWidth' && stalks.some(item => stemWidth(item) !== value));
  }
}
function syncOrder() {
  const group = selectionGroup();
  if (!group.length) return;
  const first = studio.items.indexOf(group[0]),
    last = studio.items.indexOf(group.at(-1));
  for (const b of all('[data-order]')) {
    const action = b.dataset.order;
    b.disabled =
      action === 'back'
        ? last === group.length - 1
        : action === 'front'
          ? first === studio.items.length - group.length
          : action === 'backward'
            ? first === 0
            : last === studio.items.length - 1;
  }
  const members = new Set(group);
  for (const b of $('#layers').children) pressed(b, members.has(studio.items[+b.dataset.index]));
  drawGuides();
}
function refreshEditor(rebuild = true) {
  const on = studio.tool === 'select';
  $('#editor').hidden = !on;
  $('#brushPanel').hidden = on;
  $('#showSettings').lastChild.textContent = on ? 'Edit layers' : 'Settings';
  $('.foot .selectionActions').hidden = !(on && studio.items[studio.selected]);
  $('#hint').hidden = on && !!studio.items[studio.selected];
  if (!on) {
    setSelection([], -1);
    guides.replaceChildren();
    studio.handles = {};
    return;
  }
  if (!studio.items[studio.selected]) setSelection([], -1);
  const o = studio.items[studio.selected];
  $('#pick').hidden = !!o;
  $('#inspector').hidden = !o;
  $('#pick').textContent = studio.items.length
    ? 'Click a gold dot for the whole flower or a part to edit it. Ctrl-click to add or remove parts and flowers.'
    : 'Paint a stroke to start editing.';
  $('#hint').textContent = o
    ? 'Drag to move · Drag a point to reshape'
    : 'Click a dot for a flower · Ctrl-click to add';
  if (rebuild) renderLayers(studio.items);
  if (!o) {
    groupBox.checked = false;
    all('#layers button').forEach((b) => pressed(b, false));
    drawGuides();
    return;
  }
  const count = studio.selection.length;
  $('#smoothStem').hidden = count !== 1 || !canSmooth(o);
  const flower = selectedFlower();
  const whole = flower && count === flower.indices.length &&
    flower.indices.every((v, i) => studio.selection[i] === v);
  const name = $('#selectedName');
  if (count > 1) name.textContent = (whole ? 'Flower · ' : '') + count + ' parts selected';
  else name.replaceChildren(chip(o), partName(o));
  $('#editHelp').textContent = count > 1
    ? 'Drag any selected part to move them together. Ctrl-click to add or remove parts.'
    : o.freehand
      ? 'Drag a point to reshape that section. Zoom in to see closely spaced points.'
      : o.cupCenter
        ? 'Drag the base to move. Drag the tip to resize and turn.'
        : o.kind === 'center'
          ? 'Drag the middle to move. Drag the outer point to resize and turn.'
          : 'Drag the ends to change length and direction. Pull the white points sideways to bend. Zoom in for short strokes.';
  if (count === 1 && o.kind === 'stem')
    $('#editHelp').textContent = o.smoothStem
      ? 'Pull a white point sideways to bend the stem. Drag the base to join another stem or pull it away.'
      : canSmooth(o) ? 'Smooth this stem to remove tight turns and simplify its handles. Undo restores the original.'
        : 'Separate the ends of this loop to smooth the stem.';
  if (count === 1 && o.kind === 'leaf')
    $('#editHelp').textContent = o.attachment
      ? 'The double ring marks an attached base. Drag it along the stem or pull it away to detach.'
      : 'Drag the base near a stem or vine to attach it. Press N to toggle snapping.';
  $('#groupLabel').hidden = !flower || flower.indices.length < 2 || (count > 1 && !whole);
  groupBox.checked = !!whole && count > 1;
  syncControls();
  syncOrder();
  revealLayer(studio.items.length - 1 - studio.selected);
}

export { refreshEditor, syncControls, syncOrder };
