import assert from 'node:assert/strict';
import { studioStudies } from '../src/studies/drawings.js';
import { studyTiming as timing, growStudy as grow } from '../src/studies/playback.js';

let frame,
  painted = 0,
  complete = 0,
  changed;
const ctx = {
  clearRect() {},
  drawImage() {
    painted++;
  },
  putImageData() {},
};
Object.assign(globalThis, {
  performance: { now: () => 0 },
  requestAnimationFrame: (fn) => {
    assert(!frame);
    frame = fn;
    return 1;
  },
  cancelAnimationFrame: () => (frame = null),
  document: { createElement: () => ({ getContext: () => ctx }) },
});
const studies = studioStudies();
const motion = {
  matches: false,
  addEventListener: (k, fn) => (changed = fn),
  removeEventListener: () => (changed = null),
};
const preview = {
  canvas: { width: 360, clientWidth: 300 },
  c: {
    ...ctx,
    putImageData() {
      complete++;
    },
  },
};
for (const study of studies.slice(1, 3)) {
  const { strokes } = study,
    plan = timing(strokes);
  const first = strokes.findIndex((o) => o.kind === 'brush');
  assert(plan.slice(0, first).every((p) => p.start + p.duration <= plan[first].start));
  for (const [i, o] of strokes.entries()) {
    if (o.kind === 'center') {
      assert.equal(strokes[i - 1].kind, 'brush');
      assert.deepEqual(strokes[i - 1].points[0], o.points[0]);
      assert(plan[i].start >= plan[i - 1].start + plan[i - 1].duration);
    }
  }
  for (const skip of [false, true]) {
    const state = grow({ ...study, preview }, motion);
    const finishedBefore = complete,
      paintedBefore = painted;
    for (const o of strokes)
      state.add({
        pixels: { data: new Uint8ClampedArray([1, 2, 3, 255]), width: 1, height: 1 },
        time: [128],
        x: 0,
        y: 0,
        alpha: 1,
      });
    state.finish({});
    let clock = 0;
    while (frame && clock < 5000) {
      const tick = frame;
      frame = null;
      tick(clock);
      clock += 16;
      if (clock === 400 && skip) changed();
    }
    assert(!frame && !changed);
    assert(painted > paintedBefore);
    assert.equal(complete, finishedBefore + 1);
    assert(skip ? clock === 400 : clock > 2800 && clock < 4000);
  }
  console.log(study.name, strokes.length, 'marks, foliage, petal and center order, interruption, idle');
}
