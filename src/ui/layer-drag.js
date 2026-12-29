import { refreshProgress } from './progress.js';
import { clamp } from '../core/math.js';
import { choose } from '../editor/choose.js';
import { reorder } from '../editor/order.js';
import { selectionGroup } from '../editor/selection.js';
import { commitSlider } from '../editor/slider-session.js';
import { studio } from '../editor/state.js';
import { $ } from './dom.js';
import { chip, partName } from './labels.js';

// The list is front first. Painting and history store the opposite order.
// Leave the rows in place until release so a drag is one undoable edit.
const layers = $('#layers');
layers.addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('.grip');
  if (!grip || studio.active || studio.layerDrag || e.button !== 0 || !e.isPrimary) return;
  e.preventDefault();
  commitSlider();
  const row = grip.closest('button'),
    item = studio.items[+row.dataset.index];
  const current = selectionGroup(),
    group = current.includes(item) ? current : [item];
  const members = new Set(group);
  const rows = Array.from(layers.children).filter((b) => !members.has(studio.items[+b.dataset.index]));
  if (!rows.length) return;
  layers.setPointerCapture(e.pointerId);
  studio.layerDrag = {
    id: e.pointerId,
    origin: e.clientY,
    y: e.clientY,
    item,
    group,
    rows,
    list: studio.items,
    selected: studio.selected,
  };
  refreshProgress();
});
function drawDrop(final = false) {
  const d = studio.layerDrag;
  if (!d || !d.label) return;
  const settings = $('#settings'),
    box = layers.getBoundingClientRect(),
    panel = settings.getBoundingClientRect();
  const top = Math.max(box.top, panel.top),
    bottom = Math.min(box.bottom, panel.bottom);
  const edge = Math.min(30, (bottom - top) / 4);
  let step = 0;
  if (d.y < top + edge) step = -7;
  else if (d.y > bottom - edge) step = 7;
  if (step && !final) {
    // When the inspector clips the list, reveal its edge before scrolling rows.
    if (step > 0 && box.bottom > panel.bottom)
      settings.scrollTop += Math.min(step, box.bottom - panel.bottom);
    else if (step < 0 && box.top < panel.top) settings.scrollTop += Math.max(step, box.top - panel.top);
    else layers.scrollTop += step;
  }
  let slot = 0, end = d.rows.length;
  while (slot < end) {
    const mid = (slot + end) >> 1;
    const rect = d.rows[mid].getBoundingClientRect();
    if (d.y < rect.top + rect.height / 2) end = mid;
    else slot = mid + 1;
  }
  const line = slot === d.rows.length
    ? d.rows.at(-1).getBoundingClientRect().bottom
    : d.rows[slot].getBoundingClientRect().top;
  d.target = d.rows.length - slot;
  Object.assign(d.line.style, {
    top: clamp(line, top, bottom) + 'px',
    left: box.left + 'px',
    width: layers.clientWidth + 'px',
  });
  Object.assign(d.label.style, {
    top: clamp(d.y + 12, 0, innerHeight - 40) + 'px',
    left: box.left + 'px',
    maxWidth: box.width + 'px',
  });
  d.frame = !final && step ? requestAnimationFrame(() => drawDrop()) : 0;
}
layers.addEventListener('pointermove', (e) => {
  const d = studio.layerDrag;
  if (!d || d.id !== e.pointerId) return;
  d.y = e.clientY;
  if (d.label) {
    if (!d.frame) d.frame = requestAnimationFrame(() => drawDrop());
    return;
  }
  if (Math.abs(d.y - d.origin) < 4) return;
  d.label = document.createElement('div');
  d.line = document.createElement('div');
  d.label.className = 'dragLabel';
  d.line.className = 'dropLine';
  d.label.append(
    chip(d.item),
    d.group.length > 1 ? d.group.length + ' parts' : partName(d.item),
  );
  document.body.append(d.label, d.line);
  for (const b of layers.children)
    if (d.group.includes(studio.items[+b.dataset.index])) b.classList.add('dragging');
  layers.classList.add('sorting');
  drawDrop();
});
function endLayerDrag(e) {
  const d = studio.layerDrag;
  if (!d || (e && d.id !== e.pointerId)) return;
  if (d.label) {
    cancelAnimationFrame(d.frame);
    if (e?.type === 'pointerup') {
      d.y = e.clientY;
      drawDrop(true);
    }
    d.label.remove();
    d.line.remove();
    layers.classList.remove('sorting');
    for (const b of layers.children) b.classList.remove('dragging');
  }
  studio.layerDrag = null;
  refreshProgress();
  if (layers.hasPointerCapture(d.id)) layers.releasePointerCapture(d.id);
  if (
    e?.type !== 'pointerup' ||
    studio.items !== d.list ||
    studio.selected !== d.selected ||
    studio.tool !== 'select'
  )
    return;
  if (!d.label) {
    choose(studio.items.indexOf(d.item), e.ctrlKey || e.metaKey);
    return;
  }
  if (d.group.every((o, i) => studio.items[d.target + i] === o)) return;
  reorder(d.target, d.group, d.group.length > 1 ? studio.items[studio.selected] : d.item);
  layers.children[studio.items.length - studio.selected - 1]?.scrollIntoView({
    block: 'nearest',
  });
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  layers.addEventListener(type, endLayerDrag);
layers.addEventListener('click', (e) => {
  const row = e.target.closest('button[data-index]');
  if (row && !studio.active && !studio.layerDrag) choose(+row.dataset.index, e.ctrlKey || e.metaKey);
});

export { endLayerDrag, layers };
