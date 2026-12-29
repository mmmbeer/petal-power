import { beginStroke, extendStroke, commitStroke } from './stroke.js';
import { clamp, dist } from '../core/math.js';
import { S, cursor, dc, paper, view } from './canvases.js';
import { erase } from './erase.js';
import { drawGuides } from './handles.js';
import { remember } from './history.js';
import { targetAt } from './targets.js';
import { choose } from './choose.js';
import { cancelPreview } from './preview-frame.js';
import { displayed, drawAll } from './render.js';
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
  if (!studio.active) return updateHover(e);
  if (studio.active.id !== e.pointerId) return;
  let p = local(e).map((v) => clamp(v, -S * 0.5, S * 1.5)),
    a = studio.active;
  if (a.type === 'select') {
    dragEdit(a, p, e);
    return;
  }
  if (a.type === 'hand') {
    studio.pan = pointer(e).map((x, i) => a.pan[i] + x - a.start[i]);
    layout();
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
      const point = local(sample).map(v => clamp(v, -S * .5, S * 1.5));
      extendStroke(a, point, e.type);
    }
  }
  extendStroke(a, p, e.type);
}
view.onpointerdown = (e) => {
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
  if (type === 'hand') {
    view.style.cursor = 'grabbing';
    return;
  }
  if (type === 'select') {
    beginEdit(studio.active, e);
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
  cursor.style.display = 'none';
  if (studio.hover) {
    studio.hover = null;
    drawGuides();
  }
};
function finish(e, cancel = false) {
  if (!studio.active || (e && studio.active.id !== e.pointerId)) return;
  let a = studio.active;
  if (!cancel && (a.o || a.type === 'select')) move(e);
  cancelPreview();
  studio.active = null;
  view.style.cursor = toolCursor();
  dc.clearRect(0, 0, S, S);
  if (cancel) {
    if (a.before.items !== studio.items) {
      studio.items = a.before.items;
      drawAll();
      refreshEditor(false);
    }
    return;
  }
  if (a.type === 'select') {
    if (a.click && !a.moved) choose(a.click.index, false, a.click.indices);
    else refreshEditor(false);
    if (e.pointerType !== 'touch') updateHover(e);
  }
  if (a.type === 'eraser' && a.before.items !== studio.items && displayed?.items !== studio.items)
    drawAll();
  if (a.o) commitStroke(a);
  if (a.before.items !== studio.items) remember(a.before);
}
view.onpointerup = (e) => finish(e);
view.onpointercancel = (e) => finish(e, true);
view.onlostpointercapture = (e) => finish(e, true);
export { finish };
