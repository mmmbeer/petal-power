import { paperPicker } from './paper-picker.js';
import { onRangeCommit } from './range-commit.js';
import { defaultShadow } from '../model/shadows.js';
import { modes, snapshot, studio } from '../editor/state.js';
import { remember } from '../editor/history.js';
import { drawAll } from '../editor/render.js';
import { commitSlider } from '../editor/slider-session.js';
import { controls, defaultValue, maxValue, minValue } from '../media/options.js';
import { queueSamples } from './samples.js';
import { colorPicker } from './color-picker.js';
import { $ } from './dom.js';

let currentMode;
const setting = (key) => studio.options[studio.mode]?.[key] ?? defaultValue(key);

function apply(options) {
  if (studio.active) return syncOptions();
  commitSlider();
  const before = snapshot();
  studio.options = { ...studio.options, [studio.mode]: options };
  syncOptions();
  queueSamples();
  drawAll();
  remember(before);
}

function makeControl([key, name]) {
  const commit = (value) => {
    if (currentMode !== studio.mode || !input.isConnected) return;
    if (value !== setting(key)) apply({ ...studio.options[studio.mode], [key]: value });
  };
  const input = document.createElement('input');
  input.id = 'style-' + key;
  input.setAttribute('aria-label', name);
  if (key === 'paperType') return paperPicker(input, name, commit);
  if (key === 'overpaint' || key === 'groutColor') return colorPicker(input, name, commit, key);
  const label = document.createElement('label');
  const output = document.createElement('output');
  input.type = 'range';
  input.min = minValue(key);
  input.max = maxValue(key);
  output.htmlFor.add(input.id);
  label.append(name, output, input);
  input.oninput = () => {
    const angle = key === 'grainAngle';
    output.value = input.value + (angle ? '°' : key === 'tileSize' ? ' px' : '%');
    if (angle) output.style.setProperty('--angle', input.value + 'deg');
    input.setAttribute('aria-valuetext', output.value);
    const fraction = (input.value - input.min) / (input.max - input.min);
    input.style.setProperty('--value', 100 * fraction + '%');
  };
  onRangeCommit(input, () => commit(+input.value), syncOptions);
  return label;
}

export function syncOptions() {
  syncShadows();
  const fields = controls[studio.mode];
  if (currentMode !== studio.mode) {
    currentMode = studio.mode;
    $('#styleTitle').textContent = modes[currentMode];
    $('#styleSliders').replaceChildren(...Object.entries(fields).map(makeControl));
  }
  for (const key of Object.keys(fields)) {
    const input = $('#style-' + key);
    input.value = setting(key);
    input.oninput();
  }
  $('#resetStyle').disabled = Object.keys(fields).every((key) => setting(key) === defaultValue(key));
}

$('#resetStyle').onclick = () => {
  apply({});
  $('#styleOptions .close').focus();
};

const angle = $('#shadowAngle'), strengthInput = $('#shadowStrength');
const directions = ['Right', 'Down right', 'Down', 'Down left', 'Left', 'Up left', 'Up', 'Up right'];
function displayShadow(input) {
  const value = +input.value;
  const output = input.previousElementSibling;
  if (input === angle) {
    const direction = document.createElement('span');
    direction.textContent = directions[Math.round(value / 45) % 8] + ' · ';
    output.replaceChildren(direction, value + '°');
  } else output.value = value ? value + '%' : 'Off';
  input.style.setProperty('--value', 100 * value / input.max + '%');
  input.setAttribute('aria-valuetext', output.textContent);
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
  onRangeCommit(input, () => {
    if (studio.active) return syncShadows();
    const previous = studio.options.shadow ?? defaultShadow;
    const field = input === angle ? 'angle' : 'strength';
    if (previous[field] === +input.value) return;
    commitSlider();
    const before = snapshot();
    const shadow = { ...previous, [field]: +input.value };
    studio.options = { ...studio.options, shadow };
    drawAll();
    remember(before);
  }, syncShadows);
}
