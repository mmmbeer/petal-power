import { defaultValue } from '../media/options.js';
import { pressed } from './dom.js';

const sprayColors = [
  ['Turquoise', defaultValue('overpaint')],
  ['Hot pink', '#ff2873'],
  ['Marigold', '#ffbc26'],
  ['Lime', '#bcf536'],
  ['Violet', '#954bff'],
  ['White', '#ffffff'],
  ['Black', '#000000'],
];

const groutColors = [
  ['Chalk', '#faf8f1'],
  ['Ivory', '#ded2b7'],
  ['Sandstone', '#b59b79'],
  ['Warm gray', defaultValue('groutColor')],
  ['Slate', '#465461'],
  ['Charcoal', '#292827'],
  ['Black', '#000000'],
];

export function colorPicker(input, name, commit, key) {
  const swatches = key === 'groutColor' ? groutColors : sprayColors;
  const medium = key === 'groutColor' ? 'grout' : 'overpaint';
  const group = document.createElement('div');
  group.className = 'overpaint';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', name);
  const label = document.createElement('label');
  label.htmlFor = input.id;
  const output = document.createElement('output');
  output.htmlFor.add(input.id);
  label.append(name, output);
  const row = document.createElement('div');
  const buttons = swatches.map(([title, color]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = title;
    button.setAttribute('aria-label', title + ' ' + medium);
    button.style.setProperty('--pigment', color);
    button.onclick = () => commit(color);
    return button;
  });
  input.type = 'color';
  input.title = 'Choose a custom ' + medium + ' color';
  input.oninput = () => {
    output.value = input.value.toUpperCase();
    buttons.forEach((button, i) => pressed(button, swatches[i][1] === input.value));
  };
  input.onchange = () => commit(input.value);
  row.append(...buttons, input);
  group.append(label, row);
  return group;
}
