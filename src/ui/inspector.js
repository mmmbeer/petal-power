import { renderLayers, revealLayer } from './layer-list.js';
import { drawGuides } from '../editor/handles.js';
import { groupBox, guides, selectionGroup } from '../editor/selection.js';
import { studio } from '../editor/state.js';
import { flowerParts } from '../model/layers.js';
import { centerLimit, degrees } from '../model/transform.js';
import { $, all, pressed } from './dom.js';
import { chip, partName } from './labels.js';

function syncControls(except) {
  const o = studio.items[studio.selected];
  if (!o) return;
  $('#castShadow').checked = o.castShadow !== false;
  const center = o.kind === 'center';
  if (center) {
    $('#radiusLabel').firstChild.textContent = o.cupCenter ? 'Height ' : 'Radius ';
    $('#radius').max = centerLimit(o);
  }
  $('#curlLabel').hidden = center;
  $('#radiusLabel').hidden = !center;
  $('#waterLabel').hidden = studio.mode !== 0;
  for (const id of ['rotation', center ? 'radius' : 'curl', 'water']) {
    const el = $('#' + id);
    if (el !== except)
      el.value = id === 'rotation' ? degrees(o) : Math.round(o[id] ?? (id === 'water' ? 58 : 0));
    el.style.setProperty('--value', (100 * (el.value - el.min)) / (el.max - el.min) + '%');
    el.previousElementSibling.textContent =
      el.value +
      {
        rotation: '°',
        curl: '%',
        radius: ' px',
        water: '%',
      }[id];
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
    studio.selected = -1;
    guides.replaceChildren();
    studio.handles = {};
    return;
  }
  if (!studio.items[studio.selected]) studio.selected = -1;
  const o = studio.items[studio.selected];
  $('#pick').hidden = !!o;
  $('#inspector').hidden = !o;
  $('#pick').textContent = studio.items.length
    ? 'Select a part on the canvas or choose a layer below.'
    : 'Paint a stroke to start editing.';
  $('#hint').textContent = o
    ? 'Drag to move · Drag a point to reshape'
    : 'Select a part to edit its path or layer';
  if (rebuild) renderLayers(studio.items);
  if (!o) {
    groupBox.checked = false;
    all('#layers button').forEach((b) => pressed(b, false));
    drawGuides();
    return;
  }
  $('#selectedName').replaceChildren(chip(o), partName(o));
  $('#editHelp').textContent = o.freehand
    ? 'Drag a point to reshape that section. Zoom in to see closely spaced points.'
    : o.cupCenter
      ? 'Drag the base to move. Drag the tip to resize and turn.'
      : o.kind === 'center'
        ? 'Drag the middle to move. Drag the outer point to resize and turn.'
        : 'Drag the ends to change length and direction. Pull the white points sideways to bend. Zoom in for short strokes.';
  if (o.kind === 'leaf')
    $('#editHelp').textContent = o.attachment
      ? 'The double ring marks an attached base. Drag it along the stem or pull it away to detach.'
      : 'Drag the base near a stem or vine to attach it. Press N to toggle snapping.';
  $('#groupLabel').hidden = flowerParts(studio.items, o).length < 2;
  if ($('#groupLabel').hidden) groupBox.checked = false;
  syncControls();
  syncOrder();
  revealLayer(studio.items.length - 1 - studio.selected);
}

export { refreshEditor, syncControls, syncOrder };
