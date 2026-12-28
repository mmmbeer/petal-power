import { $ } from './dom.js';

let timeout;
function notice(text) {
  clearTimeout(timeout);
  $('#toast').textContent = text;
  $('#toast').style.opacity = 1;
  timeout = setTimeout(() => ($('#toast').style.opacity = 0), 2200);
}

export { notice };
