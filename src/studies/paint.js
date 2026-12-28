import { clamp } from '../core/math.js';
import { axis } from '../geometry/axis.js';
import { Media } from '../media/finish.js';
import { gradient, shape, surface } from '../render/canvas.js';
import { drawStroke } from '../render/stroke.js';

// Measure when the brush reaches each bit of pigment. The long axis is the
// forward parameter of the brush, including on bent stems. Each leaflet has
// its own direction and can only open after the vine reaches its junction.
function studyMark(o, g, pixels, l, t, scale, alpha) {
  const { width: w, height: h } = pixels;
  const [base] = o.points,
    tip = o.points.at(-1);
  const map = surface(w, h).getContext('2d', {
    willReadFrequently: true,
  });
  map.scale(scale, scale);
  map.translate(-l, -t);
  const gray = (u) =>
    'rgb(' +
    Array(3)
      .fill(Math.round(255 * clamp(u)))
      .join(',') +
    ')';
  const ramp = (a, b, start, end) =>
    gradient(map, a, b, [
      [0, gray(start)],
      [1, gray(end)],
    ]);
  if (o.kind === 'center') {
    const ring = map.createRadialGradient(...base, 0, ...base, o.radius * 1.2);
    ring.addColorStop(0, 'black');
    ring.addColorStop(1, 'white');
    map.fillStyle = ring;
  } else {
    const last = g.parts?.length ? 0.82 : 1;
    map.fillStyle = ramp(base, tip, 0, last);
  }
  map.fillRect(l, t, w / scale, h / scale);
  if (g?.parts?.length) {
    const { dx, dy, len } = axis(o.points, o);
    for (const part of g.parts) {
      const [x, y] = part.origin;
      const at = clamp(((x - base[0]) * dx + (y - base[1]) * dy) / len) * 0.82;
      const wash = ramp(part.origin, part.tip, at, Math.min(1, at + 0.24));
      shape(map, part.edge, wash);
      shape(map, part.edge, wash, 1, 2 / scale);
    }
  }
  const time = new Uint8Array(w * h),
    values = map.getImageData(0, 0, w, h).data;
  for (let i = 0; i < time.length; i++) time[i] = values[4 * i];
  return {
    pixels,
    time,
    x: l * scale,
    y: t * scale,
    alpha,
  };
}

// Interleave both gardens so neither corner waits for the other to finish.
// Run one mark at a time in the worker or in short slices on the main thread.
function* paintStudyMarks(jobs, emit) {
  const queues = jobs.map(({ strokes, w, animate }, i) => {
    const c = surface(w, w).getContext('2d', {
        willReadFrequently: true,
      }),
      scale = w / 1800;
    c.scale(scale, scale);
    const capture = animate
      ? (...args) =>
          emit({
            i,
            mark: studyMark(...args),
          })
      : null;
    return (function* () {
      for (const o of strokes) {
        drawStroke(
          c,
          {
            ...o,
            mode: 0,
          },
          scale,
          false,
          capture,
        );
        yield;
      }
      const r = Media.reach[0],
        im = c.getImageData(-r, -r, w + 2 * r, w + 2 * r);
      const pixels = Media.finish({
        mode: 0,
        pixels: im.data,
        w: im.width,
        h: im.height,
        x: 0,
        y: 0,
      });
      emit({
        i,
        pixels,
      });
    })();
  });
  while (queues.length) {
    for (let j = queues.length - 1; j >= 0; j--) {
      if (queues[j].next().done) queues.splice(j, 1);
      yield;
    }
  }
}

export { paintStudyMarks };
