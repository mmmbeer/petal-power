import { hitIndex } from './picking.js';
import { schedulePreview } from './preview-frame.js';
import { drawAll } from './render.js';
import { studio } from './state.js';

function erase(p) {
  const i = hitIndex(p);
  if (i < 0) return;
  studio.items = studio.items.slice(0, i).concat(studio.items.slice(i + 1));
  schedulePreview(drawAll);
}

export { erase };
