import { studio } from '../editor/state.js';
import { daisyMarkup } from './daisy.js';
import { $ } from './dom.js';

const status = $('#progress');
const message = $('#progressLabel');
const tasks = new Map();
if (!status.querySelector('svg')) status.insertAdjacentHTML('beforeend', daisyMarkup());

let delay, quiet;
const interacting = () => studio.active || studio.sliderEdit || studio.layerDrag || quiet;
export function refreshProgress() {
  const text = tasks.get('studies') ?? tasks.get('export') ?? tasks.get('render');
  if (!text || interacting()) {
    clearTimeout(delay);
    delay = null;
    status.hidden = true;
    status.classList.remove('starting');
    return;
  }
  if (message.textContent !== text) message.textContent = text;
  const host = tasks.has('studies') ? $('#studies') : $('#workspace');
  if (status.parentNode !== host) host.append(status);
  if (status.hidden && !delay) {
    delay = setTimeout(() => {
      delay = null;
      if (!interacting() && tasks.size) status.hidden = false;
    }, 160);
  }
}

export function progress(task, label) {
  if (label) tasks.set(task, label);
  else tasks.delete(task);
  refreshProgress();
}

// Repeated wheel and keyboard events have no pointer capture lifetime.
export function pauseProgress() {
  clearTimeout(quiet);
  quiet = setTimeout(() => {
    quiet = null;
    refreshProgress();
  }, 180);
  if (!status.hidden || delay) refreshProgress();
}
