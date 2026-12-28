import { naturalColors, studio } from '../editor/state.js';
import { foliagePart } from '../model/layers.js';
import { $, all, pressed } from './dom.js';
import { icon } from './icons.js';
import { partNames } from './labels.js';
import { queueSamples } from './samples.js';

function palette(activate) {
  const kind = studio.part;
  let def = naturalColors(studio.profile)[kind];
  const hues = foliagePart({
    kind,
  })
    ? [
        '#1e5d48',
        '#96ae7c',
        '#65999b',
        '#a7b559',
        '#b3cc83',
        '#33857c',
        '#87acb1',
        '#446385',
        '#82464c',
        '#e5ad50',
      ]
    : [
        '#c63456',
        '#ed7052',
        '#ffab52',
        '#f1cc4b',
        '#fff3d5',
        '#9db965',
        '#357860',
        '#5a91c0',
        '#9672cc',
        '#472948',
      ];
  const arr = [def, ...hues.map((h) => (h === def ? '#ed679e' : h))];
  let el = $('#colors');
  el.innerHTML = '';
  $('.colors h3').textContent = partNames[kind][0].toUpperCase() + partNames[kind].slice(1) + ' color';
  function select() {
    all('#colors button').forEach((b, i) => {
      const active = arr[i] === studio.colors[kind];
      pressed(b, active, 'active');
      b.innerHTML = active ? icon('check') : '';
    });
    const custom = !arr.includes(studio.colors[kind]),
      label = el.lastChild;
    label.classList.toggle('active', custom);
    label.querySelector('span').style.background = custom ? studio.colors[kind] : '';
    label.querySelector('input').value = studio.colors[kind];
    queueSamples();
  }
  arr.forEach((color, i) => {
    let b = document.createElement('button');
    b.style.setProperty('--pigment', color);
    b.title = i ? color : 'Natural color';
    b.setAttribute('aria-label', b.title);
    b.style.color = color === '#fff3d5' ? '#604e3f' : 'white';
    b.onclick = () => {
      studio.colors[kind] = color;
      if (!studio.colors[studio.tool]) activate(studio.part);
      else select();
    };
    el.append(b);
  });
  const label = document.createElement('label');
  label.title = 'Custom color';
  label.innerHTML =
    '<span>' +
    icon('plus') +
    '</span><input type="color" aria-label="Custom color" value="' +
    studio.colors[kind] +
    '">';
  label.querySelector('input').oninput = (e) => {
    studio.colors[kind] = e.target.value;
    select();
  };
  el.append(label);
  select();
}

export { palette };
