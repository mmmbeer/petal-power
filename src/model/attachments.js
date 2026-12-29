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

// A branch may attach to another stem, never to itself or its descendants.
function excludedParents(items, child) {
  const excluded = new Set([child]);
  if (child?.stemId == null) return excluded;
  const children = new Map();
  for (const item of items) {
    if (!item.attachment || item.kind !== 'stem') continue;
    const { id } = item.attachment;
    if (!children.has(id)) children.set(id, []);
    children.get(id).push(item);
  }
  for (const part of excluded)
    for (const branch of children.get(part.stemId) ?? []) excluded.add(branch);
  return excluded;
}

export function nearestJoint(items, p, radius, child) {
  const excluded = child ? excludedParents(items, child) : null;
  let best = null;
  // Prefer the upper layer at a crossing.
  for (let index = items.length - 1; index >= 0; index--) {
    const parent = items[index];
    if (parent.kind !== 'stem' && parent.kind !== 'vine') continue;
    if (excluded?.has(parent)) continue;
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
    result[index] = detach(items[index]);
    return result;
  }
  const parentIndex = items.indexOf(joint.parent);
  if (parentIndex < 0 || excludedParents(items, items[index]).has(joint.parent)) return result;
  let id = joint.parent.stemId;
  if (id == null) {
    id = items.reduce((max, o) => Math.max(max, o.stemId ?? 0), 0) + 1;
    result[parentIndex] = { ...joint.parent, stemId: id };
  }
  result[index] = { ...items[index], attachment: { id, t: joint.t } };
  return result;
}

function detach({ attachment, ...stroke }) {
  return stroke; // A detached branch still owns its leaves.
}

export function independent({ attachment, stemId, ...stroke }) {
  return stroke;
}

export function removeParts(items, indices) {
  const removed = new Set(indices);
  const ids = new Set(indices.map(i => items[i].stemId).filter(id => id != null));
  const rest = items.filter((_, i) => !removed.has(i));
  if (!ids.size) return rest;
  return rest.map(o => ids.has(o.attachment?.id) ? detach(o) : o);
}

// Remap both ends of a link. A branch can be a child and a parent.
export function relinkCopies(items, copies) {
  let id = items.reduce((max, o) => Math.max(max, o.stemId ?? 0), 0);
  const ids = new Map();
  for (const o of copies) if (o.stemId != null) ids.set(o.stemId, ++id);
  return copies.map(o => {
    const copy = independent(o);
    if (o.stemId != null) copy.stemId = ids.get(o.stemId);
    const parent = ids.get(o.attachment?.id);
    if (parent != null) copy.attachment = { ...o.attachment, id: parent };
    return copy;
  });
}

function transport(old, next, from, to) {
  const { t } = old.attachment;
  const [x, y] = old.points[0], [X, Y] = to.spine(t);
  const [u, v] = from.tangent(t), [a, b] = to.tangent(t);
  const c = u * a + v * b, s = u * b - v * a;
  const points = old.points.map(([p, q]) => [
    X + c * (p - x) - s * (q - y),
    Y + s * (p - x) + c * (q - y),
  ]);
  return { ...next, points };
}

// Visit parents before their branches regardless of paint order. Always
// transport the original points so group edits move each part exactly once.
export function followStems(before, items) {
  const parents = new Map(), done = new Set();
  before.items.forEach((o, i) => {
    if (o.stemId != null) parents.set(o.stemId, i);
  });
  for (let i = 0; i < items.length; i++) {
    if (!before.items[i].attachment) continue;
    const chain = [];
    let j = i;
    while (j != null && !done.has(j) && before.items[j].attachment) {
      done.add(j);
      chain.push(j);
      j = parents.get(before.items[j].attachment.id);
    }
    for (const k of chain.reverse()) {
      const child = before.items[k], index = parents.get(child.attachment.id);
      const old = before.items[index], next = items[index];
      if (old && (old.points !== next.points || old.curl !== next.curl ||
          old.bend1 !== next.bend1 || old.bend2 !== next.bend2)) {
        items[k] = transport(child, items[k], centerline(old), centerline(next));
      } else if (dist(items[k].points[0], child.points[0]) > 1e-6) {
        items[k] = detach(items[k]);
      }
    }
  }
  return items;
}
