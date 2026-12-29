import { progress } from './progress.js';
import { notice } from './notice.js';
import { S, art } from '../editor/canvases.js';
import { studio } from '../editor/state.js';
import { vectorDownload } from '../export/svg.js';
import { surface } from '../render/canvas.js';
import { paperTexture, tile } from '../render/paper.js';
import { $ } from './dom.js';
import { menu } from './menu.js';
import { closePanels } from './panels.js';

$('#export').onclick = (event) => {
  closePanels();
  menu($('#menu').hidden);
  if (!event.detail && !$('#menu').hidden)
    $('#menu button:enabled')?.focus({ preventScroll: true });
};
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#export,#menu,#viewport')) menu(false);
});
function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

async function prepare(format) {
  if (format === 'svg') {
    const content = await vectorDownload(studio.items, studio.options[2], studio.options.shadow);
    return new Blob([content], { type: 'image/svg+xml' });
  }
  const output = surface(S, S);
  const c = output.getContext('2d', { willReadFrequently: true });
  if (format === 'png') tile(c, paperTexture);
  c.drawImage(art, 0, 0);
  return new Promise(resolve => output.toBlob(resolve, 'image/png'));
}

let exportsInProgress = 0;
$('#svg').onclick = $('#png').onclick = $('#transparent').onclick = async (event) => {
  if (studio.active || studio.sliderEdit || studio.layerDrag) return;
  const format = event.currentTarget.id;
  const ext = format === 'svg' ? 'svg' : 'png';
  const name = $('#project').value.trim().replace(/[^a-zA-Z0-9 _-]/g, '') || 'PetalPower';
  menu(false);
  exportsInProgress++;
  progress('export', 'Preparing ' + ext.toUpperCase() + '…');
  try {
    download(await prepare(format), name + '.' + ext);
  } catch {
    notice('Could not export the drawing. Try again.');
  } finally {
    if (!--exportsInProgress) progress('export', false);
  }
};
