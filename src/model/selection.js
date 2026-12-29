import { followStems, nearestJoint } from './attachments.js';
import { dist } from '../core/math.js';
import { foliagePart, sameBase } from './layers.js';
import { degrees, direction, rotatePart } from './transform.js';

// Drawings predate group selection. Derive membership from the same joints
// used for painting, so old drawings and detached parts behave the same way.
const byDrawing = new WeakMap();

// A separately painted disk may cover the petal joint without snapping
// to it. Match only the closest compatible bare bloom. Never merge two
// sets of petals, even if their disks overlap.
function attachCenters(items, groups) {
  const matches = [];
  for (const disk of groups) {
    const center = items[disk.index];
    if (disk.indices.length !== 1 || center.kind !== 'center' || center.cupCenter) continue;
    for (const head of groups) {
      const petal = items[head.index];
      if (petal.kind !== 'brush' || head.indices.length < 2) continue;
      if (center.species !== (petal.species ?? petal.id)) continue;
      const d = dist(disk.point, head.point);
      if (d <= Math.min(center.radius, 98)) matches.push({ disk, head, d });
    }
  }
  // A duplicate is offset by just 24 units and can sit closer to the
  // original disk than its own. Favor pairs repeated at the same offset.
  const offsets = new Map();
  for (const pair of matches) {
    const { disk, head } = pair;
    const offset = disk.point.map((v, i) => (v - head.point[i]).toFixed(3));
    pair.key = [items[disk.index].seed, items[head.index].seed, ...offset].join(',');
    offsets.set(pair.key, (offsets.get(pair.key) || 0) + 1);
  }
  matches.sort((a, b) => offsets.get(b.key) - offsets.get(a.key) || a.d - b.d);
  const attached = new Set();
  for (const { disk, head } of matches) {
    if (attached.has(disk) || items[head.index].kind === 'center') continue;
    head.joint = head.point;
    head.point = disk.point;
    head.index = disk.index;
    head.indices.push(disk.index);
    attached.add(disk);
  }
  return groups.filter(g => !attached.has(g));
}

export function flowers(items) {
  if (byDrawing.has(items)) return byDrawing.get(items);
  const bases = [], stems = [], owners = new Map();
  items.forEach((item, i) => {
    if (foliagePart(item)) return;
    let group = bases.find(g => sameBase(items[g.index], item));
    if (!group) {
      group = { point: item.points[0], index: i, indices: [] };
      bases.push(group);
    }
    group.indices.push(i);
    if (item.kind === 'center') group.index = i;
  });
  const groups = attachCenters(items, bases);
  // Attach by endpoints only. Crossing a bloom or brushing a petal
  // anywhere along a stem does not join two flowers.
  function closest(points) {
    let owner, best = 12;
    for (const g of groups) {
      for (const p of points) {
        const d = Math.min(dist(g.point, p), g.joint ? dist(g.joint, p) : Infinity);
        if (d < best) {
          owner = g;
          best = d;
        }
      }
    }
    return { owner, best };
  }
  items.forEach((item, i) => {
    if (!['stem', 'vine'].includes(item.kind)) return;
    const { owner } = closest([item.points.at(-1), item.points[0]]);
    owner?.indices.push(i);
    if (groups.length) {
      stems.push(item);
      owners.set(item, owner);
    }
  });
  // A branch without its own bloom belongs to the parent's flower.
  const byId = new Map(stems.filter(s => s.stemId != null).map(s => [s.stemId, s]));
  const positions = new Map(items.map((o, i) => [o, i]));
  for (const stem of stems) {
    if (owners.get(stem) || !stem.attachment) continue;
    let parent = stem;
    const seen = new Set();
    while (parent?.attachment && !owners.get(parent) && !seen.has(parent)) {
      seen.add(parent);
      parent = byId.get(parent.attachment.id);
    }
    const owner = owners.get(parent);
    owners.set(stem, owner);
    owner?.indices.push(positions.get(stem));
  }
  items.forEach((item, i) => {
    if (item.kind !== 'leaf') return;
    if (item.attachment) {
      const parent = byId.get(item.attachment.id);
      owners.get(parent)?.indices.push(i);
      return;
    }
    const base = item.points[0];
    const { owner, best } = closest([base]);
    const joint = nearestJoint(stems, base, best);
    const group = joint ? owners.get(joint.parent) : owner;
    group?.indices.push(i);
  });
  for (const g of groups) g.indices.sort((a, b) => a - b);
  byDrawing.set(items, groups);
  return groups;
}

// Keep indices in paint order, independent of the order of Ctrl-clicks.
export function selectIndices(current, targets, toggle, primary) {
  const members = new Set(toggle ? current : []);
  const remove = toggle && targets.every(i => members.has(i));
  for (const i of targets) {
    if (remove) members.delete(i);
    else members.add(i);
  }
  const selection = [...members].sort((a, b) => a - b);
  return { selection, selected: members.has(primary) ? primary : selection.at(-1) ?? -1 };
}

export function updateParts(before, edit) {
  const items = before.items.slice();
  for (const i of before.selection) items[i] = edit(items[i], i);
  return followStems(before, items);
}

// Turn every stroke by the same angle around a common pivot. In particular,
// a stem drawn from the bottom up must turn around the flower, not its foot.
export function rotation(before, value) {
  const primary = before.items[before.selected];
  if (before.selection.length === 1) return o => rotatePart(o, value);
  const parts = before.selection.map(i => before.items[i]);
  const heads = parts.filter(o => !foliagePart(o));
  const points = (heads.length ? heads : parts).map(o => o.points[0]);
  const [x, y] = [0, 1].map(i => points.reduce((sum, p) => sum + p[i], 0) / points.length);
  const angle = (value - degrees(primary)) * Math.PI / 180;
  const c = Math.cos(angle), s = Math.sin(angle);
  return o => ({
    ...o,
    ...(o.kind === 'center' && { angle: direction(o) + angle }),
    points: o.points.map(([u, v]) => [x + (u-x)*c - (v-y)*s, y + (u-x)*s + (v-y)*c]),
  });
}
