import { fitStem } from '../geometry/stem-path.js';
import { redRose } from '../catalog/rose.js';
import { drawable, fitRunner } from '../geometry/runner.js';
import { nearest } from './snapping.js';
import { S, dc, draft } from './canvases.js';
import { bladePaths, centerPaths } from './picking.js';
import { paint } from './render.js';
import { studio } from './state.js';
import { guideStroke } from '../guides/bloom.js';
import { insertionIndex } from '../model/layers.js';
import { surface } from '../render/canvas.js';

// Knock the foreground out of the draft once per gesture. This lets
// the finished center show through as a new petal grows underneath.
const mask = surface(draft.width, draft.height),
  maskInk = mask.getContext('2d');
function paintDraft(a, o) {
  dc.clearRect(0, 0, S, S);
  if (!o) return;
  if (o.kind !== 'center' && !drawable(o)) return;
  paint(dc, o, 0.5, true);
  if (a.insert === studio.items.length) return;
  if (!a.masked) {
    maskInk.setTransform(0.5, 0, 0, 0.5, 0, 0);
    maskInk.clearRect(0, 0, S, S);
    for (let i = a.insert; i < studio.items.length; i++) {
      const front = studio.items[i];
      maskInk.globalAlpha = front.opacity / 100;
      if (front.kind === 'center') {
        const { fills, lines } = centerPaths(front);
        for (const path of fills) maskInk.fill(path);
        for (const [path, w] of lines) {
          maskInk.lineWidth = w;
          maskInk.stroke(path);
        }
      } else for (const path of bladePaths(front)) maskInk.fill(path);
    }
    a.masked = true;
  }
  dc.save();
  dc.globalCompositeOperation = 'destination-out';
  dc.drawImage(mask, 0, 0, S, S);
  dc.restore();
}
function fittedStroke(a, tap) {
  let o = a.o;
  if (o.freehand) {
    // Snap only the current tip. Passing a flower must not pull the
    // permanent path toward its base while drawing beyond it.
    const samples = o.points.slice();
    if (o.kind === 'stem') {
      if (!tap && samples.length > 1) samples[samples.length - 1] = nearest(samples.at(-1), 'stem', -1, false);
      return { ...o, smoothStem: true, points: fitStem(samples) };
    }
    return { ...o, points: fitRunner(samples) };
  }
  if (tap && o.kind === 'center' && a.tapBase)
    o = {
      ...o,
      points: [a.tapBase],
    };
  o = guideStroke(o, studio.items, a.snap, tap, studio.colors.center);
  if (o && (o.kind === 'center' || o.tulip || o.id === redRose)) {
    const index = insertionIndex(studio.items, o);
    if (index !== a.insert) {
      a.masked = false;
      a.insert = index;
    }
  }
  return o;
}
function preview() {
  if (studio.active?.o)
    paintDraft(
      studio.active,
      fittedStroke(studio.active, !studio.active.dragged && studio.active.o.kind === 'center'),
    );
}

export { fittedStroke, paintDraft, preview };
