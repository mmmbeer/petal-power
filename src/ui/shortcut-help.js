import { studio } from '../editor/state.js';
import { $, all } from './dom.js';
import { clearGhost } from './help.js';
import { menu } from './menu.js';
import { closePanels } from './panels.js';
$('#showKeys').onclick = () => {
  if (!studio.active && !studio.layerDrag) {
    clearGhost();
    closePanels();
    menu(false);
    $('#keys').showModal();
  }
};
$('#dismissKeys').onclick = () => $('#keys').close();
export const toolKeys = new Map();
all('[data-tool]').forEach((b, i) => {
  const letter = 'blcsgveh'[i],
    number = String(i + 1);
  toolKeys.set(letter, b.dataset.tool);
  toolKeys.set(number, b.dataset.tool);
  b.setAttribute('aria-keyshortcuts', number + ' ' + letter);
  const name = document.createElement('dt'),
    keys = document.createElement('dd');
  name.textContent = b.textContent.trim();
  keys.textContent = number + ' / ' + letter.toUpperCase();
  $('#toolKeys').append(name, keys);
});
