import { refreshProgress } from '../ui/progress.js';
import { beginStroke, extendStroke, commitStroke } from './stroke.js';
import { clamp, dist } from '../core/math.js';
import { S, art, cursor, dc, paper, view } from './canvases.js';
import { erase } from './erase.js';
import { drawGuides } from './handles.js';
import { remember } from './history.js';
import { targetAt } from './targets.js';
import { choose } from './choose.js';
import { cancelPreview, flushPreview, schedulePreview } from './preview-frame.js';
import { finishEdit } from './render.js';
import { commitSlider } from './slider-session.js';
import { nearest } from './snapping.js';
import { snapshot, studio } from './state.js';
import { beginEdit, dragEdit } from './transform.js';
import { layout, local, pointer } from './view.js';
import { toolCursor } from '../ui/cursor.js';
import { $ } from '../ui/dom.js';
import { clearGhost } from '../ui/help.js';
import { refreshEditor } from '../ui/inspector.js';
import { menu } from '../ui/menu.js';
import { closePanels } from '../ui/panels.js';
let hoverFrame = 0, hoverEvent;
function updateHover(e) {
  let p = local(e),
    q = nearest(p);
  if (studio.tool === 'select' && !studio.space) {
    const hit = targetAt(p, e);
    view.style.cursor = hit?.handle || hit?.dot ? 'grab' : hit ? 'move' : 'default';
    if (hit?.index !== studio.hover?.index || hit?.dot !== studio.hover?.dot) {
      studio.hover = hit;
      drawGuides();
    }
  }
  cursor.style.display = q !== p ? 'block' : 'none';
  if (q !== p)
    Object.assign(cursor.style, {
      width: '13px',
      height: '13px',
      left: paper.offsetLeft + (q[0] * studio.zoom * studio.fitSize) / S + 'px',
      top: paper.offsetTop + (q[1] * studio.zoom * studio.fitSize) / S + 'px',
      background: '#3c765d99',
    });
}
function move(e) {
  if (!studio.active) {
    if (studio.sliderEdit) return;
    hoverEvent = e;
    if (!hoverFrame) hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;
      if (!studio.active && !studio.sliderEdit && hoverEvent) updateHover(hoverEvent);
      hoverEvent = null;
    });
    return;
  }
  if (studio.active.id !== e.pointerId) return;
  if (studio.active.type === 'hand') {
    const a = studio.active;
    studio.pan = pointer(e).map((x, i) => a.pan[i] + x - a.start[i]);
    schedulePreview(layout);
    return;
  }
  const rect = studio.active.rect ??= art.getBoundingClientRect();
  let p = local(e, rect).map((v) => clamp(v, -S * 0.5, S * 1.5)),
    a = studio.active;
  if (a.type === 'select') {
    schedulePreview(() => dragEdit(a, p, e));
    return;
  }
  if (a.type === 'eraser') {
    if (dist(p, a.last) > 9) {
      erase(p);
      a.last = p;
    }
    return;
  }
  if (a.o?.freehand && e.type === 'pointermove') {
    for (const sample of e.getCoalescedEvents?.() ?? []) {
      const point = local(sample, rect).map(v => clamp(v, -S * .5, S * 1.5));
      extendStroke(a, point, e.type);
    }
  }
  extendStroke(a, p, e.type);
}
view.onpointerdown = (e) => {
  hoverEvent = null;
  clearGhost();
  if (studio.active || studio.layerDrag || e.button === 2) return;
  if (!$('#menu').hidden) {
    menu(false);
    return;
  }
  if ($('aside.open')) {
    closePanels();
    return;
  }
  let type = studio.space || e.button === 1 ? 'hand' : studio.tool;
  commitSlider();
  let raw = local(e);
  if (type !== 'hand' && type !== 'select' && raw.some((x) => x < 0 || x > S)) return;
  view.setPointerCapture(e.pointerId);
  cursor.style.display = 'none';
  studio.active = {
    id: e.pointerId,
    type,
    before: snapshot(),
    start: pointer(e),
    pan: studio.pan,
    raw,
    last: raw,
  };
  refreshProgress();
  if (type === 'hand') {
    view.style.cursor = 'grabbing';
    return;
  }
  if (type === 'select') {
    beginEdit(studio.active, e);
    if (!studio.active) refreshProgress();
    return;
  }
  if (type === 'eraser') {
    erase(raw);
    return;
  }
  beginStroke(type, raw, e.pointerType);
};
view.onpointermove = move;
view.onpointerleave = () => {
  hoverEvent = null;
  cursor.style.display = 'none';
  if (studio.hover) {
    studio.hover = null;
    drawGuides();
  }
};
function finish(e, cancel = false) {
  if (!studio.active || (e && studio.active.id !== e.pointerId)) return;
  let a = studio.active;
  if (!cancel) move(e);
  if (cancel || a.o) cancelPreview();
  else flushPreview();
  studio.active = null;
  refreshProgress();
  view.style.cursor = toolCursor();
  if (a.o) dc.clearRect(0, 0, S, S);
  if (cancel) {
    if (a.before.items !== studio.items) {
      studio.items = a.before.items;
      finishEdit(a.before);
      refreshEditor(false);
    }
    return;
  }
  if (a.type === 'select') {
    if (a.click && !a.moved) choose(a.click.index, false, a.click.indices);
    else refreshEditor(false);
    if (e.pointerType !== 'touch') updateHover(e);
  }
  if (['select', 'eraser'].includes(a.type) && a.before.items !== studio.items) finishEdit(a.before);
  if (a.o) commitStroke(a);
  if (a.before.items !== studio.items) remember(a.before);
}
view.onpointerup = (e) => finish(e);
view.onpointercancel = (e) => finish(e, true);
view.onlostpointercapture = (e) => finish(e, true);
export { finish };
