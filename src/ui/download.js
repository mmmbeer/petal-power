import { S, art } from '../editor/canvases.js';
import { studio } from '../editor/state.js';
import { vectorFile } from '../export/svg.js';
import { surface } from '../render/canvas.js';
import { paperTexture, tile } from '../render/paper.js';
import { $ } from './dom.js';
import { menu } from './menu.js';
import { closePanels } from './panels.js';

$('#export').onclick = () => {
  closePanels();
  menu($('#menu').hidden);
};
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#export,#menu,#viewport')) menu(false);
});
function download(blob, ext) {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download =
    ($('#project')
      .value.trim()
      .replace(/[^a-zA-Z0-9 _-]/g, '') || 'Petal Studio') +
    '.' +
    ext;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  menu(false);
}
$('#svg').onclick = () =>
  download(
    new Blob([vectorFile(studio.items, studio.options[2], studio.options.shadow)], {
      type: 'image/svg+xml',
    }),
    'svg',
  );
$('#png').onclick = $('#transparent').onclick = (e) => {
  let output = surface(S, S),
    c = output.getContext('2d', {
      willReadFrequently: true,
    });
  if (e.currentTarget.id === 'png') tile(c, paperTexture);
  c.drawImage(art, 0, 0);
  output.toBlob((b) => download(b, 'png'));
};
