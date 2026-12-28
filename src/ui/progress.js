import { daisyMarkup } from './daisy.js';
import { $ } from './dom.js';

const status = $('#progress');
const message = $('#progressLabel');
const tasks = new Map();
// The production build embeds the drawing so the initial load needs no module fetch.
// Also support developers serving src/ directly.
if (!status.querySelector('svg')) status.insertAdjacentHTML('beforeend', daisyMarkup());

let delay;
export function progress(task, label) {
  if (label) tasks.set(task, label);
  else tasks.delete(task);
  const text = tasks.get('studies') ?? tasks.get('export') ?? tasks.get('render');
  if (text && message.textContent !== text) message.textContent = text;
  const host = tasks.has('studies') ? $('#studies') : $('#workspace');
  if (status.parentNode !== host) host.append(status);
  if (!text) {
    clearTimeout(delay);
    delay = null;
    status.hidden = true;
    status.classList.remove('starting');
  } else if (status.hidden && !delay) {
    // Keep one timer across replacement jobs, even if a drag triggers many.
    delay = setTimeout(() => {
      delay = null;
      status.hidden = false;
    }, 160);
  }
}
