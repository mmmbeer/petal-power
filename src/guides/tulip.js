// A first stroke establishes the bloom's direction and height. Store each
// subsequent petal in its own local frame, so edits and layer moves stay
// independent. All automatic placement is opt-in through base snapping.
import { dist } from '../core/math.js';
import { sameBase } from '../model/layers.js';
import { direction } from '../model/transform.js';

function tulipGuide(o, list) {
  const petals = list.filter((p) => p.kind === 'brush' && p.id === 8 && sameBase(o, p));
  const back = petals.find((p) => p.tulip?.role === 'back');
  if (!back) return null;
  const length = dist(back.points[0], back.points.at(-1));
  if (length < 6) return null;
  const angle = direction(back);
  const available = [-1, 1].filter((side) => !petals.some((p) => p.tulip?.side === side));
  return {
    length,
    angle,
    available,
    front: petals.some((p) => p.tulip?.role === 'front'),
  };
}
function tulipCenter(o, list, snap, tap) {
  const center = {
    ...o,
    cupCenter: true,
  };
  if (!snap) return center;
  const guide = tulipGuide(o, list);
  if (!guide) return center;
  center.inset = true;
  if (tap) {
    center.angle = guide.angle;
    center.radius = guide.length * 0.91;
  }
  return center;
}
function tulipStroke(o, list, snap, tap) {
  if (o.kind !== 'brush' || o.id !== 8) return o;
  const guide = snap && tulipGuide(o, list);
  if (!guide)
    return {
      ...o,
      tulip: {
        role: snap ? 'back' : 'free',
      },
    };
  const { length, angle, available, front } = guide;
  const [x, y] = o.points[0],
    tip = o.points.at(-1);
  const ca = Math.cos(angle),
    sa = Math.sin(angle);
  const forward = ((tip[0] - x) * ca + (tip[1] - y) * sa) / length;
  const lateral = ((tip[1] - y) * ca - (tip[0] - x) * sa) / length;
  // Preserve deliberately short, long or radial freehand strokes.
  if (!tap && (forward < 0.46 || forward > 1.38 || Math.abs(lateral) > 0.75))
    return {
      ...o,
      tulip: {
        role: 'free',
      },
    };
  const side = tap || Math.abs(lateral) < 0.085 ? available[0] || 0 : Math.sign(lateral);
  if ((side && !available.includes(side)) || (!side && front))
    return {
      ...o,
      tulip: {
        role: 'free',
      },
    };
  const height = side ? 0.937 : 0.79;
  const along = tap ? height : height + 0.34 * (forward - height);
  const across = side
    ? side * (tap ? 0.313 : 0.313 + 0.34 * (Math.abs(lateral) - 0.313))
    : tap
      ? 0
      : lateral;
  const delta = Math.atan2(across, along);
  const theta = angle + delta - direction(o),
    scale = (length * Math.hypot(along, across)) / (dist(o.points[0], tip) || 1);
  const c = scale * Math.cos(theta),
    s = scale * Math.sin(theta);
  const points = o.points.map(([X, Y]) => [
    x + c * (X - x) - s * (Y - y),
    y + s * (X - x) + c * (Y - y),
  ]);
  return {
    ...o,
    points,
    tulip: {
      role: side ? 'wing' : 'front',
      side,
      delta,
    },
  };
}

export { tulipCenter, tulipGuide, tulipStroke };
