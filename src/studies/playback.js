import { clamp } from '../core/math.js';
import { studio } from '../editor/state.js';
import { easePetal } from '../geometry/petal.js';
import { foliagePart } from '../model/layers.js';
import { surface } from '../render/canvas.js';

// Paint the greenery from the foot up, then work around each corolla.
// Keep the original layer order even where neighbouring blooms overlap.
function studyTiming(strokes) {
  let foliage = 0,
    flower = 0,
    petal = 0,
    last = 0;
  return strokes.map((o, i) => {
    if (foliagePart(o)) {
      const start = foliage++ * 58;
      return {
        start,
        duration: o.kind === 'vine' ? 630 : o.kind === 'leaf' ? 355 : 386,
      };
    }
    if (o.kind === 'center') {
      flower++;
      petal = 0;
      return {
        start: last + 186,
        duration: 164,
      };
    }
    if (!petal) {
      const j = strokes.findIndex((s, k) => k > i && s.kind === 'center');
      petal = j > i ? j - i : 1;
    }
    const first = strokes[i - 1]?.kind !== 'brush';
    if (first) last = 840 + flower * 355;
    else last += Math.min(81, 474 / petal);
    return {
      start: last,
      duration: 173,
    };
  });
}
function growStudy(study, motion) {
  const { canvas, c } = study.preview,
    w = canvas.width;
  const plan = studyTiming(study.strokes),
    marks = [];
  const base = surface(w, w),
    ground = base.getContext('2d');
  const dab = surface(w, w),
    brush = dab.getContext('2d');
  let start = null,
    frame = 0,
    done = 0,
    finished = null,
    skip = false;
  function wake() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    skip = true;
    marks.length = 0;
    motion.removeEventListener('change', stop);
    if (finished) c.putImageData(finished, 0, 0);
  }
  function deposit(target, m, t) {
    const { pixels, time, x, y, alpha } = m,
      { width, height } = pixels;
    // Soft leading edge, followed by the untouched watercolor stamp.
    const front = easePetal(t) * 303;
    for (let i = 0, k = 3; i < time.length; i++, k += 4) {
      pixels.data[k] = m.coverage[i] * clamp((front - time[i]) / 48);
    }
    brush.clearRect(0, 0, width + 2, height + 2);
    brush.putImageData(pixels, 0, 0);
    target.globalAlpha = alpha;
    target.drawImage(dab, 0, 0, width, height, x, y, width, height);
    target.globalAlpha = 1;
  }
  function paint(now) {
    frame = 0;
    if (studio.active || motion.matches || !canvas.clientWidth) {
      stop();
      return;
    }
    start ??= now;
    const elapsed = now - start;
    // Commit the completed prefix once. Only moving strokes need repainting.
    while (done < marks.length && elapsed >= marks[done].end) {
      deposit(ground, marks[done], 1);
      marks[done++] = null;
    }
    if (done === plan.length && finished) {
      stop();
      return;
    }
    c.clearRect(0, 0, w, w);
    c.drawImage(base, 0, 0);
    for (let i = done; i < marks.length; i++) {
      const m = marks[i];
      if (elapsed >= m.start) deposit(c, m, clamp((elapsed - m.start) / m.duration));
    }
    if (done < marks.length) wake();
  }
  motion.addEventListener('change', stop);
  return {
    add(m) {
      if (skip) return;
      const i = marks.length,
        { start: nominal, duration } = plan[i];
      // On a slow device keep the stroke order instead of skipping late petals.
      const elapsed = start === null ? 0 : performance.now() - start;
      const when = Math.max(nominal, elapsed, i ? plan[i - 1].actual + nominal - plan[i - 1].start : 0);
      plan[i].actual = when;
      const coverage = new Uint8Array(m.time.length);
      for (let j = 0; j < coverage.length; j++) coverage[j] = m.pixels.data[j * 4 + 3];
      marks.push({
        ...m,
        start: when,
        end: when + duration,
        duration,
        coverage,
      });
      wake();
    },
    finish(image) {
      finished = image;
      if (skip) stop();
      else wake();
    },
    stop,
  };
}

export { growStudy, studyTiming };
