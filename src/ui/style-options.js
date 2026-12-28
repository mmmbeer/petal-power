import { defaultShadow } from '../model/shadows.js';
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
  syncShadows();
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

const angle = $('#shadowAngle'), strengthInput = $('#shadowStrength');
const directions = ['Right', 'Down right', 'Down', 'Down left', 'Left', 'Up left', 'Up', 'Up right'];
function displayShadow(input) {
  const value = +input.value;
  const text = input === angle ? directions[Math.round(value / 45) % 8] + ' · ' + value + '°'
    : value ? value + '%' : 'Off';
  input.previousElementSibling.value = text;
  input.style.setProperty('--value', 100 * value / input.max + '%');
  input.setAttribute('aria-valuetext', text);
  if (input === angle) input.parentNode.style.setProperty('--angle', value + 'deg');
}
function syncShadows() {
  const shadow = studio.options.shadow ?? defaultShadow;
  angle.value = shadow.angle;
  strengthInput.value = shadow.strength;
  displayShadow(angle);
  displayShadow(strengthInput);
}
for (const input of [angle, strengthInput]) {
  input.oninput = () => displayShadow(input);
  input.onchange = () => {
    if (studio.active) return syncShadows();
    commitSlider();
    const before = snapshot();
    const shadow = { angle: +angle.value, strength: +strengthInput.value };
    studio.options = { ...studio.options, shadow };
    drawAll();
    remember(before);
  };
}
