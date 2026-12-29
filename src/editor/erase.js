import { removeParts } from '../model/attachments.js';
import { hitIndex } from './picking.js';
import { schedulePreview } from './preview-frame.js';
import { drawAll } from './render.js';
import { studio } from './state.js';

function erase(p) {
  const i = hitIndex(p);
  if (i < 0) return;
  studio.items = removeParts(studio.items, [i]);
  schedulePreview(drawAll);
}

export { erase };
