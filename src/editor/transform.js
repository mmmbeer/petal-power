import { dist } from '../core/math.js';
import { outside } from './bounds.js';
import { view } from './canvases.js';
import { choose } from './choose.js';
import { drawGuides } from './handles.js';
import { showEditPreview } from './edit-preview.js';
import { displayed } from './render.js';
import { setJoint } from '../model/attachments.js';
import { baseJoint, nearest } from './snapping.js';
import { snapshot, studio } from './state.js';
import { targetAt } from './targets.js';
import { pointer } from './view.js';
import { updateParts } from '../model/selection.js';
import { reshape } from '../model/transform.js';
import { syncGeometry } from '../ui/inspector.js';

export function beginEdit(a, e) {
  const target = targetAt(a.raw, e);
  const toggle = e.ctrlKey || e.metaKey;
  studio.hover = null;
  if (toggle || !target) {
    studio.active = null;
    if (target) choose(target.index, true, target.indices);
    else if (!toggle) choose(-1);
    else drawGuides();
    if (target && e.pointerType !== 'touch') {
      studio.hover = target;
      drawGuides();
    }
    return;
  }
  // Pressing a selected part starts a group drag. A plain click can
  // still isolate that part. Keep the base handle draggable on its own.
  if (target.handle || target.indices.every(i => studio.selection.includes(i))) {
    if (!target.handle || target.dot) a.click = target;
    drawGuides();
  } else choose(target.index, false, target.indices);
  a.before = snapshot();
  a.handle = target.handle || 'move';
  a.original = studio.items[studio.selected];
  view.style.cursor = 'grabbing';
}

export function replaceSelected(edit, before, joint, rigid = false) {
  const items = updateParts(before, edit);
  if (before.selection.some(i => items[i].points !== before.items[i].points && outside(items[i]))) return;
  studio.items = joint === undefined ? items : setJoint(items, before.selected, joint);
  if (studio.active || studio.sliderEdit?.preview) showEditPreview(before, displayed, rigid);
  drawGuides();
}

export function dragEdit(a, p, e) {
  if (!a.moved && dist(pointer(e), a.start) < 2) return;
  a.moved = true;
  const delta = [p[0] - a.raw[0], p[1] - a.raw[1]];
  let joint;
  if (a.before.selection.length === 1 && (a.handle === 'base' || a.handle === 'move')) {
    const start = a.original.points[0];
    const target = start.map((v, i) => v + delta[i]);
    if (a.original.kind === 'leaf' || a.original.kind === 'stem')
      joint = baseJoint(target, a.before.items, a.original);
    const q = joint === undefined || (joint === null && a.original.kind === 'stem')
      ? nearest(target, a.original.kind, studio.selected)
      : joint?.point ?? target;
    delta[0] = q[0] - start[0];
    delta[1] = q[1] - start[1];
  }
  if (a.delta?.every((v, i) => v === delta[i])) return;
  a.delta = delta;
  replaceSelected(o => reshape(o, a.handle, delta), a.before, joint, a.handle === 'move');
  if (a.handle !== 'move') syncGeometry();
}
