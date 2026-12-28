import { flowerIds, profiles } from '../catalog/species.js';
import { naturalColors, studio } from '../editor/state.js';
import { $, all } from './dom.js';
import { demonstrate } from './help.js';
import { renderFlowers } from './library.js';
import { closePanels } from './panels.js';
import { queueSamples, sampleObserver } from './samples.js';
import { setTool } from './tools.js';

function initFlowers() {
  for (const id of flowerIds) {
    const b = document.createElement('button');
    b.onclick = () => {
      studio.profile = id;
      studio.colors = naturalColors(id);
      setTool(studio.part);
      renderFlowers();
      closePanels(true);
      demonstrate();
    };
    b.dataset.species = id;
    const blank = document.createElement('span');
    blank.className = 'blank';
    b.append(blank, profiles[id][0]);
    $('#flowers').append(b);
    sampleObserver.observe(b);
  }
  let message = document.createElement('p');
  message.textContent = 'No matching flowers';
  $('#flowers').append(message);
  $('#find').oninput = renderFlowers;
  all('[data-part]').forEach(
    (b) =>
      (b.onclick = () => {
        setTool(b.dataset.part);
        queueSamples();
      }),
  );
}

export { initFlowers };
