import { syncOptions } from './style-options.js';
import { modes, naturalColors, studio } from '../editor/state.js';
import { $, all, pressed } from './dom.js';
import { showBrushHelp } from './help.js';
import { palette } from './palette.js';
import { queueSamples } from './samples.js';

const sliders = all('#brushPanel input[type=range]');
let sampleMode = -1, sampleOptions;
function sync() {
  syncOptions();
  $('#brushWaterLabel').hidden = studio.mode !== 0;
  if (sampleMode !== studio.mode || sampleOptions !== studio.options) {
    sampleOptions = studio.options;
    sampleMode = studio.mode;
    queueSamples();
  }
  sliders.forEach(syncBrush);
  all('#modes button').forEach((b, i) => {
    pressed(b, i === studio.mode);
    if (i === studio.mode && $('#mediumName').textContent !== modes[i]) {
      $('#mediumName').textContent = modes[i];
      $('#mediumMark').replaceChildren(b.firstChild.cloneNode());
    }
  });
}
function reset(activate) {
  $('#size').value = 100;
  $('#opacity').value = 100;
  $('#brushWater').value = 58;
  queueSamples();
  $('#snap').checked = true;
  showBrushHelp();
  studio.colors = naturalColors(studio.profile);
  sync();
  palette(activate);
}
function syncBrush(el) {
  el.style.setProperty('--value', (100 * (el.value - el.min)) / (el.max - el.min) + '%');
  el.previousElementSibling.textContent = el.value + '%';
}
sliders.forEach(el => { el.oninput = () => syncBrush(el); });
$('#brushWater').onchange = queueSamples;

export { reset, sync };
