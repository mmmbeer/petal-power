import { $ } from './dom.js';

function menu(open) {
  $('#menu').hidden = !open;
  $('#export').setAttribute('aria-expanded', open);
}

export { menu };
