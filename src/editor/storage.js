import { decodeDrawing, drawingKey, encodeDrawing } from '../model/drawing.js';
import { $ } from '../ui/dom.js';
import { notice } from '../ui/notice.js';
import { example } from './example.js';
import { modes, studio } from './state.js';

export function storeDrawing() {
  try {
    localStorage.setItem(drawingKey, encodeDrawing(studio, $('#project').value));
  } catch {
    notice('Storage unavailable. Export to keep your work.');
  }
}

export function restoreDrawing() {
  let drawing;
  try {
    drawing = decodeDrawing(localStorage.getItem(drawingKey), modes);
  } catch {
    notice('Could not read the saved drawing.');
  }
  if (!drawing) {
    studio.items = example().map(({ mode, ...item }) => item);
    return;
  }
  const { name, ...content } = drawing;
  Object.assign(studio, content);
  $('#project').value = name;
}
