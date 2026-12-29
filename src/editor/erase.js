import { removeParts } from '../model/attachments.js';
import { hitIndex } from './picking.js';
import { schedulePreview } from './preview-frame.js';
import { showEditPreview } from './edit-preview.js';
import { displayed } from './render.js';
import { studio } from './state.js';

function erase(p) {
  const i = hitIndex(p);
  if (i < 0) return;
  studio.items = removeParts(studio.items, [i]);
  schedulePreview(() => showEditPreview(studio.active.before, displayed, false));
}

export { erase };
