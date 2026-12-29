import { dist } from '../core/math.js';
import { bounds } from './bounds.js';
import { S, view } from './canvases.js';
import { choose } from './choose.js';
import { drawGuides, handleAt } from './handles.js';
import { hitIndex } from './picking.js';
import { drawAll, job } from './render.js';
import { replacePart, setJoint } from '../model/attachments.js';
import { leafJoint, nearest } from './snapping.js';
import { snapshot, studio } from './state.js';
import { pointer } from './view.js';
import { reshape } from '../model/transform.js';
import { syncControls } from '../ui/inspector.js';

function beginEdit(a, e) {
  const h = handleAt(a.raw, e.pointerType === 'touch');
  if (!h) choose(a.raw.some((x) => x < 0 || x > S) ? -1 : hitIndex(a.raw));
  if (studio.selected < 0) {
    studio.active = null;
    return;
  }
  a.before = snapshot();
  a.handle = h || 'move';
  a.original = studio.items[studio.selected];
  view.style.cursor = 'grabbing';
}
function replaceSelected(next, before, joint) {
  studio.items = replacePart(before.items, studio.selected, next);
  // Only a deliberate leaf move or base drag changes the attachment.
  if (joint !== undefined) studio.items = setJoint(studio.items, studio.selected, joint);
  // Avoid continually restarting an expensive medium pass. The renderer
  // follows the newest snapshot on completion, with immediate vector handles.
  drawGuides();
  if (!job) drawAll();
}
function dragEdit(a, p, e) {
  if (!a.moved && dist(pointer(e), a.start) < 2) return;
  a.moved = true;
  const delta = [p[0] - a.raw[0], p[1] - a.raw[1]];
  let joint;
  if (a.handle === 'base' || a.handle === 'move') {
    const start = a.original.points[0];
    const target = start.map((v, i) => v + delta[i]);
    if (a.original.kind === 'leaf') joint = leafJoint(target, a.before.items);
    const q = joint === undefined
      ? nearest(target, a.original.kind, studio.selected)
      : joint?.point ?? target;
    delta[0] = q[0] - start[0];
    delta[1] = q[1] - start[1];
  }
  const next = reshape(a.original, a.handle, delta);
  if (next === a.original) return;
  const [x, y, X, Y] = bounds(next);
  if (x >= S || X <= 0 || y >= S || Y <= 0) return;
  replaceSelected(next, a.before, joint);
  syncControls();
}

export { beginEdit, dragEdit, replaceSelected };
