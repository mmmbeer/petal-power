import { redRose } from '../catalog/rose.js';
import { centerRatio } from '../catalog/plans.js';
import { bloomGuide, guideStroke } from './bloom.js';
import { tulipGuide } from './tulip.js';

// Build a private sequence from the same taps as the Petal tool. A tulip
// accepts free strokes after its front petal, so stop at the end of the cup.
export function tapDemo(first, snap, centerColor) {
  if (!snap || first.kind !== 'brush') return null;
  const list = [first], id = first.id;
  const guide = id === 8 ? tulipGuide(first, list) : bloomGuide(first, list);
  if (!guide) return null;
  const count = id === 8 ? guide.available.length + 1
    : guide.plan.length - guide.taken.size + Number(!!centerRatio[id]);
  const { bloom, tulip, ...brush } = first;

  for (let i = 0; i < count; i++) {
    const mark = guideStroke({ ...brush, seed: first.seed + i + 1 }, list, true, true, centerColor);
    if (!mark) break;
    list.push(mark);
  }
  let time = 1430;
  const steps = list.slice(1).map((mark, i) => {
    // Establish the tap rhythm before speeding up long whorls. Pause
    // ahead of the center so it reads as a separate click.
    if (i) time += mark.kind === 'center' ? 610 : i < 3 ? 430 : Math.min(380, 2350 / (count - 3));
    return { mark, time };
  });
  if (!steps.length) return null;
  return { steps, duration: time + 1260 };
}

export function tapCaption(id, verb) {
  if (id === 8) return verb + ' the ring twice for side petals. One more adds the front petal.';
  if (id === redRose) return verb + ' the ring six times to wrap petals around the bud.';
  if (!centerRatio[id]) return verb + ' the ring repeatedly to add the petals.';
  return verb + ' the ring for each petal, then once more for the center.';
}

export function nextTapHint(guide, id) {
  const remaining = guide.plan.length - guide.taken.size;
  const center = !guide.center && !!centerRatio[id];
  if (!remaining) return center ? 'Tap the ring to add the center' : '';
  const petals = remaining === 1 ? '1 petal' : remaining + ' petals';
  return 'Keep tapping the ring · ' + petals + (center ? ' + center' : ' left');
}
