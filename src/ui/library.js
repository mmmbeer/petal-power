import { profiles } from '../catalog/species.js';
import { studio } from '../editor/state.js';
import { $, all, pressed } from './dom.js';
import { queueSamples } from './samples.js';

function renderFlowers() {
  let q = $('#find').value.toLowerCase().trim();
  let shown = 0;
  all('#flowers button').forEach((b) => {
    const i = Number(b.dataset.species);
    b.hidden = !profiles[i][0].toLowerCase().includes(q);
    pressed(b, studio.profile === i);
    if (!b.hidden) shown++;
  });
  $('.count').textContent = shown;
  $('#flowers p').hidden = !!shown;
}
function showPart(next) {
  studio.part = next;
  all('[data-part]').forEach((b) => pressed(b, b.dataset.part === studio.part));
  renderFlowers();
  queueSamples();
}

export { renderFlowers, showPart };
