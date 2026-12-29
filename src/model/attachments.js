import { clamp, dist } from '../core/math.js';
import { stemFrame } from '../geometry/stem.js';

// Strokes are immutable. Cache the centerline only, without constructing
// a vine's blades or a stem's detailed margins on each pointer move.
const paths = new WeakMap();
function centerline(o) {
  if (paths.has(o)) return paths.get(o);
  const { a, spine, tangent, steps, len } = stemFrame(o);
  const points = a.path ?? Array.from({ length: steps + 1 }, (_, i) => spine(i / steps));
  let length = 0;
  const times = points.map((p, i) => {
    if (!a.path) return i / steps;
    if (i) length += dist(points[i - 1], p);
    return length / (len || 1);
  });
  const path = { points, times, spine, tangent };
  paths.set(o, path);
  return path;
}

export function nearestJoint(items, p, radius) {
  let best = null;
  // Prefer the upper layer at a crossing.
  for (let index = items.length - 1; index >= 0; index--) {
    const parent = items[index];
    if (parent.kind !== 'stem' && parent.kind !== 'vine') continue;
    const { points, times, spine } = centerline(parent);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i];
      if (p[0] < Math.min(x, u) - radius || p[0] > Math.max(x, u) + radius ||
          p[1] < Math.min(y, v) - radius || p[1] > Math.max(y, v) + radius) continue;
      const dx = u - x, dy = v - y;
      const f = clamp(((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1));
      const t = times[i - 1] + f * (times[i] - times[i - 1]);
      const point = spine(t);
      const distance = dist(point, p);
      if (distance < radius) {
        best = { parent, point, t };
        radius = distance;
      }
    }
  }
  return best;
}

// On a tap, grow out on the side the user touched instead of painting
// straight up along the stem. A drag always sets its own direction.
export function leafAngle({ parent, point, t }, raw) {
  const [u, v] = centerline(parent).tangent(t);
  const cross = u * (raw[1] - point[1]) - v * (raw[0] - point[0]);
  return Math.atan2(v, u) + (cross < 0 ? -1 : 1) * .95;
}

// Use a drawing-local key. Layer indexes change on reorder and duplicates
// intentionally share a paint seed, so neither can identify a parent.
export function setJoint(items, index, joint) {
  const result = items.slice();
  if (!joint) {
    result[index] = independent(items[index]);
    return result;
  }
  const parentIndex = items.indexOf(joint.parent);
  if (parentIndex < 0) return result;
  let id = joint.parent.stemId;
  if (id == null) {
    id = items.reduce((max, o) => Math.max(max, o.stemId ?? 0), 0) + 1;
    result[parentIndex] = { ...joint.parent, stemId: id };
  }
  result[index] = { ...items[index], attachment: { id, t: joint.t } };
  return result;
}

export function independent({ attachment, stemId, ...stroke }) {
  return stroke;
}

export function removePart(items, index) {
  const { stemId } = items[index];
  const rest = items.filter((_, i) => i !== index);
  if (stemId == null) return rest;
  return rest.map(o => o.attachment?.id === stemId ? independent(o) : o);
}

// Transport the leaf in the local tangent frame. Recompute from the
// gesture's initial snapshot so a long drag never accumulates drift.
export function replacePart(items, index, next) {
  const old = items[index];
  const result = items.slice();
  result[index] = next;
  if (old.stemId == null) return result;
  if (old.points === next.points && old.curl === next.curl &&
      old.bend1 === next.bend1 && old.bend2 === next.bend2) return result;
  const from = centerline(old), to = centerline(next);
  for (const [i, leaf] of items.entries()) {
    if (leaf.attachment?.id !== old.stemId) continue;
    const { t } = leaf.attachment;
    const [x, y] = leaf.points[0], [X, Y] = to.spine(t);
    const [u, v] = from.tangent(t), [a, b] = to.tangent(t);
    const c = u * a + v * b, s = u * b - v * a;
    const points = leaf.points.map(([p, q]) => [
      X + c * (p - x) - s * (q - y),
      Y + s * (p - x) + c * (q - y),
    ]);
    result[i] = { ...leaf, points };
  }
  return result;
}
