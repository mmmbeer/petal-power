import { studio } from '../editor/state.js';
import { layout } from '../editor/view.js';
import { $, all } from './dom.js';
import { clearGhost } from './help.js';
import { refreshEditor } from './inspector.js';
import { renderFlowers } from './library.js';
import { menu } from './menu.js';
import { queueSamples } from './samples.js';

const compact = matchMedia('(max-width: 900px), (max-height: 550px)');
let opener;
function closePanels(restore = false) {
  for (const panel of all('aside.open')) {
    panel.classList.remove('open');
    for (const b of all('[aria-controls="' + panel.id + '"]')) b.setAttribute('aria-expanded', 'false');
  }
  if (restore && opener)
    (opener.offsetWidth ? opener : $('#showFlowers')).focus({
      preventScroll: true,
    });
}
function openPanel(id) {
  clearGhost();
  const panel = $('#' + id);
  menu(false);
  closePanels();
  panel.classList.add('open');
  for (const b of all('[aria-controls="' + id + '"]')) b.setAttribute('aria-expanded', 'true');
  if (id === 'styles') $('#modes .selected')?.scrollIntoView({ block: 'nearest' });
  if (id === 'library') {
    panel.classList.toggle('fromBranch', !!opener?.matches('[data-tool]'));
    $('#find').value = '';
    renderFlowers();
    $('#flowers').scrollTop = 0;
    $('#flowers .selected')?.scrollIntoView({
      block: 'nearest',
    });
    queueSamples();
  }
  if (id === 'settings' && studio.tool === 'select') refreshEditor(false);
  Array.from(panel.querySelectorAll('button.close'))
    .find((b) => b.offsetWidth)
    ?.focus({
      preventScroll: true,
    });
}
function togglePanel(id, trigger = document.activeElement) {
  if ($('#' + id).classList.contains('open') && opener === trigger) {
    closePanels(true);
    return;
  }
  opener = trigger;
  openPanel(id);
}
$('#styleGear').onclick = (e) => togglePanel('styleOptions', e.currentTarget);
$('#medium').onclick = (e) => togglePanel('styles', e.currentTarget);
$('#species').onclick = $('#showFlowers').onclick = (e) => togglePanel('library', e.currentTarget);
$('#showSettings').onclick = (e) => togglePanel('settings', e.currentTarget);
all('.close').forEach((b) => (b.onclick = () => closePanels(true)));
compact.addEventListener('change', () => {
  if ($('#settings.open')) closePanels();
  layout();
});
document.addEventListener('pointerdown', (e) => {
  if (
    !e.target.closest(
      'aside.open,.stylePicker,#showFlowers,#showSettings,#species,#viewport,dialog,[data-tool]',
    )
  )
    closePanels();
});

export { closePanels, compact, togglePanel };
