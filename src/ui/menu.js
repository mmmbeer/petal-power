import { $ } from './dom.js';
import { paintExportVine, positionExport } from './export-vine.js';

function reposition() {
  positionExport($('#menu'), $('#export'));
}

export function menu(open) {
  const panel = $('#menu');
  if (open === !panel.hidden) return;
  if (open) {
    if (!panel.querySelector('canvas').hasAttribute('width')) paintExportVine(panel);
    reposition();
    window.addEventListener('resize', reposition);
  } else {
    window.removeEventListener('resize', reposition);
  }
  panel.hidden = !open;
  $('#export').setAttribute('aria-expanded', open);
}
