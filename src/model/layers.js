import { redRose } from '../catalog/rose.js';
import { clamp, dist } from '../core/math.js';

function sameBase(a, b) {
  return dist(a.points[0], b.points[0]) < 1;
}
function insertAt(list, index, ...added) {
  return [...list.slice(0, index), ...added, ...list.slice(index)];
}
function foliagePart(o) {
  return ['stem', 'vine', 'leaf'].includes(o.kind);
}
function insertionIndex(list, o) {
  if (o.kind === 'stem' || o.kind === 'vine') {
    const first = list.findIndex((p) => p.kind !== 'stem' && p.kind !== 'vine');
    return first < 0 ? list.length : first;
  }
  // A restored bud sits behind the petals already wrapped around it.
  if (o.id === redRose && o.bloom?.index === 0) {
    const front = list.findIndex((p) => p.id === redRose && sameBase(o, p) &&
      (p.kind === 'brush' || p.kind === 'center'));
    if (front >= 0) return front;
  }
  // The tulip is seen from the side. Its center belongs between the
  // back petal and the two wings, regardless of painting order.
  if (o.cupCenter) {
    const front = list.findIndex((p) => sameBase(o, p) && (o.species === redRose ? p.id === redRose && p.bloom?.index > 0 : ['wing', 'front'].includes(p.tulip?.role)));
    return front < 0 ? list.length : front;
  }
  if (o.kind === 'center') return list.length;
  const i = list.findIndex((p) =>
    o.kind === 'leaf'
      ? !foliagePart(p)
      : p.kind === 'center' &&
        sameBase(o, p) &&
        !(p.cupCenter && p.species === redRose && o.id === redRose && o.bloom?.index > 0) &&
        !(p.cupCenter && o.id === 8 && ['wing', 'front'].includes(o.tulip?.role)),
  );
  return i < 0 ? list.length : i;
}
function flowerParts(list, o) {
  return foliagePart(o) ? [o] : list.filter((p) => !foliagePart(p) && sameBase(o, p));
}
function arrange(list, group, action) {
  const selected = new Set(group),
    rest = list.filter((o) => !selected.has(o));
  const first = list.indexOf(group[0]),
    last = list.indexOf(group.at(-1));
  const target = Number.isInteger(action)
    ? action
    : {
        front: rest.length,
        forward: last - group.length + 2,
        backward: first - 1,
        back: 0,
      }[action];
  // New identities invalidate the moved strokes' old pixels in the tile cache.
  const moved = group.map((o) => ({
    ...o,
  }));
  return {
    list: insertAt(rest, clamp(target, 0, rest.length), ...moved),
    moved,
  };
}

export { arrange, flowerParts, foliagePart, insertAt, insertionIndex, sameBase };
