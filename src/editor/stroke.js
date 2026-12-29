import { redRose } from '../catalog/rose.js';
import { centerSpec } from '../catalog/species.js';
import { clamp, dist, pi } from '../core/math.js';
import { S, dc, draft, pendingInk } from './canvases.js';
import { fittedStroke, paintDraft, preview } from './draft.js';
import { flowerTap } from './flower-tap.js';
import { hitIndex } from './picking.js';
import { schedulePreview } from './preview-frame.js';
import { drawAll } from './render.js';
import { leafAngle, setJoint } from '../model/attachments.js';
import { baseJoint, nearest } from './snapping.js';
import { studio } from './state.js';
import { drawable } from '../geometry/runner.js';
import { traceTip } from '../geometry/axis.js';
import { bloomGuide, startAngle } from '../guides/bloom.js';
import { tulipGuide } from '../guides/tulip.js';
import { insertAt, insertionIndex } from '../model/layers.js';
import { centerLimit } from '../model/transform.js';
import { $ } from '../ui/dom.js';
import { showBrushHelp } from '../ui/help.js';
export function beginStroke(type, raw, pointerType) {
  const joint = type === 'leaf' || type === 'stem' ? baseJoint(raw) : null;
  studio.active.joint = joint;
  studio.active.o = {
    kind: type,
    ...(['stem', 'vine'].includes(type) && { freehand: true }),
    species: studio.profile,
    id: type === 'leaf' ? 30 : studio.profile,
    points: [joint?.point ?? (type === 'leaf' ? raw : nearest(raw, type, -1, false))],
    seed: Math.floor(Math.random() * 4294967295),
    size: +$('#size').value,
    opacity: +$('#opacity').value,
    variation: 100,
    water: studio.mode === 0 ? +$('#brushWater').value : 58,
    radius: (centerSpec(studio.profile)[4] * $('#size').value) / 100,
    color: studio.colors[type],
  };
  studio.active.snap = $('#snap').checked;
  const tap = flowerTap(pointerType, studio.active.o, studio.active.snap, raw,
    studio.items, S / (studio.fitSize * studio.zoom || S));
  studio.active.tapBase = tap?.base;
  studio.active.tapDrift = tap?.drift;
  if (
    type === 'center' &&
    [8, redRose].includes(studio.profile) &&
    studio.active.snap &&
    !studio.active.tapBase &&
    studio.active.o.points[0] === raw
  ) {
    // A tap anywhere on the painted cup can use its base. A deliberate
    // drag still starts under the pointer and controls the actual height.
    const target = studio.items[hitIndex(raw)];
    if (target && (studio.profile === redRose
      ? target.id === redRose && bloomGuide(target, studio.items)
      : (target.tulip || target.cupCenter) && tulipGuide(target, studio.items)))
      studio.active.tapBase = target.points[0];
  }
  studio.active.insert = insertionIndex(studio.items, studio.active.o);
  if (type === 'center') preview();
}
export function extendStroke(a, p, eventType) {
  let o = a.o;
  if (!a.dragged && a.tapDrift && dist(p, a.raw) <= a.tapDrift) return;
  if (o.kind === 'center' && o.species !== redRose) {
    if (dist(p, a.raw) > 5) {
      a.dragged = true;
      const [x, y] = o.points[0];
      o.radius = clamp(dist(p, o.points[0]), 6, centerLimit(o));
      o.angle = Math.atan2(p[1] - y, p[0] - x);
    }
  } else if (
    dist(o.points.at(-1), p) > Math.min(4, (1.7 * S) / (studio.fitSize * studio.zoom)) ||
    eventType === 'pointerup'
  ) {
    if (dist(p, a.raw) > Math.min(8, (3 * S) / (studio.fitSize * studio.zoom))) a.dragged = true;
    if (!a.dragged) return;
    if (o.freehand) {
      if (dist(o.points.at(-1), p) > 0) o.points.push(p);
    } else o.points = traceTip(o.points, p);
  }
  schedulePreview(preview);
}
export function commitStroke(a) {
  let o = a.o;
  // Resolve a wider touch target only after ruling out a hand-drawn stroke.
  if (!a.dragged && o.kind === 'brush' && a.tapBase) {
    o.points[0] = a.tapBase;
    a.insert = insertionIndex(studio.items, o);
  }
  const start = o.points[0];
  if (a.dragged && (o.kind !== 'center' || o.species === redRose) && !drawable(o))
    return;
  if (o.kind !== 'center' && !a.dragged) {
    let theta = o.kind === 'brush' && a.snap ? startAngle(o.id) : -pi / 2;
    if (a.joint) {
      theta = leafAngle(a.joint, a.raw);
      // Reflect just the component that would put the new tip off the paper.
      const x = start[0] + 220 * Math.cos(theta), y = start[1] + 220 * Math.sin(theta);
      if (x < 0 || x > S) theta = pi - theta;
      if (y < 0 || y > S) theta = -theta;
    } else if ((start[1] < 220 && Math.sin(theta) < 0) || (start[1] > S - 220 && Math.sin(theta) > 0))
      theta += pi;
    o.points = [start, [start[0] + Math.cos(theta) * 220, start[1] + Math.sin(theta) * 220]];
  }
  o = fittedStroke(a, !a.dragged);
  if (!o) {
    showBrushHelp();
    return;
  }
  if (o.freehand && !drawable(o)) return;
  paintDraft(a, o);
  pendingInk.drawImage(draft, 0, 0, S, S);
  dc.clearRect(0, 0, S, S);
  studio.items = insertAt(studio.items, a.insert, o);
  if (a.joint) studio.items = setJoint(studio.items, a.insert, a.joint);
  drawAll();
}
