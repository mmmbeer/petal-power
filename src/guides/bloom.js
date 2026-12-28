import { redRose, rosePlan } from '../catalog/rose.js';
import { bloomPlans, centerRatio } from '../catalog/plans.js';
import { centerSpec, profiles } from '../catalog/species.js';
import { clamp, dist, mix, pi, randomSource } from '../core/math.js';
import { tulipCenter, tulipStroke } from './tulip.js';
import { sameBase } from '../model/layers.js';
import { direction } from '../model/transform.js';

function startAngle(id) {
  return id === 26 ? pi / 2 : id === 19 || id === 24 ? (-pi * 2) / 3 : -pi / 2;
}
function bloomGuide(o, list) {
  const id = o.id,
    plan = bloomPlans[profiles[id]?.[0]];
  if (!plan) return null;
  const members = list.filter((p) => p.bloom && p.id === id && sameBase(o, p));
  if (!members.length) return null;
  // Infer the frame from any remaining stroke, even if the user erased
  // the first one, reordered the petals, or reopened a drawing.
  const first = members.find((p) => p.bloom.index === 0) || members[0],
    slot = plan[first.bloom.index];
  if (!slot) return null;
  const angle = direction(first) - slot.angle,
    length = dist(first.points[0], first.points.at(-1)) / slot.length;
  if (length < 6) return null;
  const taken = new Set(members.map((p) => p.bloom.index));
  const next = plan.findIndex((_, i) => !taken.has(i));
  const center = list.some((p) => p.kind === 'center' && sameBase(o, p));
  return {
    plan,
    angle,
    length,
    next,
    center,
    taken,
  };
}
function guidedCenter(o, guide, color) {
  const id = o.species;
  if (o.kind === 'brush' && id === 1 && color === centerSpec(id)[1])
    color = mix(o.color, '#7a1036', 0.28);
  return {
    ...o,
    kind: 'center',
    id,
    color,
    points: [o.points[0]],
    angle: guide.angle + (id === 3 ? 0.38 : id === 11 ? pi / 3 : 0),
    radius: clamp(guide.length * centerRatio[id], 6, 600),
  };
}
function plannedStroke(o, points, plan, index) {
  const slot = plan[index];
  return {
    ...o,
    points,
    bloom: {
      index,
      width: slot.width,
      tone: slot.tone,
      bend: slot.bend,
      form: slot.form,
    },
  };
}
// Both tools create the same editable first fold. Older saved spiral-only
// centers still use their original center renderer.
function roseBud(o, list, snap, tap) {
  const guide = snap && bloomGuide(o, list);
  if (guide && guide.taken.has(0)) return null;
  const { radius = centerSpec(redRose)[4], angle = -pi / 2, ...stroke } = o;
  let points = o.points;
  if (points.length === 1) {
    const [x, y] = points[0];
    const height = guide && tap ? guide.length : radius;
    const tilt = guide && tap ? guide.angle : angle;
    points = [points[0], [x + height * Math.cos(tilt), y + height * Math.sin(tilt)]];
  }
  return plannedStroke({ ...stroke, kind: 'brush' }, points, rosePlan, 0);
}
function guideStroke(o, list, snap, tap, centerColor) {
  if (o.kind === 'brush' && o.id === 8) return tulipStroke(o, list, snap, tap);
  if (o.kind === 'center' && o.species === 8) return tulipCenter(o, list, snap, tap);
  if (o.kind === 'center' && o.species === redRose) return roseBud(o, list, snap, tap);
  if (!snap || o.kind === 'leaf' || o.kind === 'stem' || o.kind === 'vine') return o;
  const id = o.species,
    plan = bloomPlans[profiles[id][0]];
  if (!plan) return o;
  const guide = bloomGuide(o, list);
  if (o.kind === 'center') {
    if (tap && guide && centerRatio[id]) return guidedCenter(o, guide, o.color);
    return o;
  }
  let index = 0,
    points = o.points;
  if (guide) {
    const { angle, length, next, taken, center } = guide;
    if (next === -1) {
      if (tap && !center && centerRatio[id])
        return guidedCenter(o, guide, centerColor || centerSpec(id)[1]);
      return tap ? null : o;
    }
    index = next;
    const origin = points[0],
      size = dist(origin, points.at(-1)),
      theta = direction(o);
    if (!tap) {
      // Nudge a nearby freehand gesture only. Deliberate departures and
      // duplicate directions stay in the artist's chosen position.
      let best = Infinity;
      for (let i = 0; i < plan.length; i++) {
        if (taken.has(i)) continue;
        const da = theta - angle - plan[i].angle;
        const diff = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
        const ratio = size / (length * plan[i].length);
        const score = diff + 0.55 * Math.abs(Math.log(ratio));
        if (diff < 0.39 && ratio > 0.62 && ratio < 1.48 && score < best) {
          index = i;
          best = score;
        }
      }
      // Continue building the rose when the artist repeats the upward
      // gesture, even when the next petal folds far out to one side.
      if (id === redRose && Math.cos(theta - angle) > .94 && size / length > .55 && size / length < 1.35)
        index = next;
      else if (!Number.isFinite(best)) return o;
    }
    const slot = plan[index],
      target = angle + slot.angle;
    const seed = randomSource(o.seed ^ 0x3a6b2c),
      v = (o.variation || 0) / 100;
    const spread = id === redRose ? 0.24 : 1;
    const jitter = spread * (seed() - 0.5) * v * (id === 26 ? 0.05 : 0.12);
    const radius = length * slot.length * (1 + (seed() - 0.5) * v * spread * 0.16);
    if (tap) {
      points = [
        origin,
        [origin[0] + radius * Math.cos(target + jitter), origin[1] + radius * Math.sin(target + jitter)],
      ];
    } else {
      const fit = id === redRose ? .95 : .36;
      const diff = target - theta,
        a = fit * Math.atan2(Math.sin(diff), Math.cos(diff));
      const weight = id === redRose ? .9 : .26;
      const ratio = 1 - weight + (weight * radius) / size,
        c = Math.cos(a) * ratio,
        s = Math.sin(a) * ratio;
      const [x, y] = origin;
      points = points.map(([X, Y]) => [x + c * (X - x) - s * (Y - y), y + s * (X - x) + c * (Y - y)]);
    }
  }
  return plannedStroke(o, points, plan, index);
}

export { bloomGuide, guideStroke, startAngle };
