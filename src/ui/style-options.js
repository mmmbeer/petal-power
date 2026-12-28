import { modes, snapshot, studio } from '../editor/state.js';
import { remember } from '../editor/history.js';
import { drawAll } from '../editor/render.js';
import { commitSlider } from '../editor/slider-session.js';
import { controls } from '../media/options.js';
import { queueSamples } from './samples.js';
import { $ } from './dom.js';

let currentMode;
const strength = (key) => studio.options[studio.mode]?.[key] ?? 100;

function apply(options) {
  if (studio.active) return;
  commitSlider();
  const before = snapshot();
  studio.options = { ...studio.options, [studio.mode]: options };
  syncOptions();
  queueSamples();
  drawAll();
  remember(before);
}

function makeSlider(key, name) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  const output = document.createElement('output');
  input.type = 'range';
  input.min = 0;
  input.max = 200;
  input.id = 'style-' + key;
  input.setAttribute('aria-label', name);
  output.htmlFor.add(input.id);
  label.append(name, output, input);
  input.oninput = () => {
    output.value = input.value + '%';
    input.setAttribute('aria-valuetext', output.value);
    input.style.setProperty('--value', input.value / 2 + '%');
  };
  // Commit once on release so a drag creates one undo step.
  input.onchange = () => {
    if (+input.value !== strength(key)) apply({ ...studio.options[studio.mode], [key]: +input.value });
  };
  return label;
}

export function syncOptions() {
  const fields = controls[studio.mode];
  if (currentMode !== studio.mode) {
    currentMode = studio.mode;
    $('#styleTitle').textContent = modes[currentMode];
    $('#styleSliders').replaceChildren(...Object.entries(fields).map(([k, v]) => makeSlider(k, v)));
  }
  for (const key of Object.keys(fields)) {
    const input = $('#style-' + key);
    input.value = strength(key);
    input.oninput();
  }
  $('#resetStyle').disabled = Object.keys(fields).every((key) => strength(key) === 100);
}

$('#resetStyle').onclick = () => {
  apply({});
  $('#styleOptions .close').focus();
};
