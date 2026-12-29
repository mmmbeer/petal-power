import { $ } from './dom.js';
import { chip, partName } from './labels.js';

// Paint order runs back to front. Present the foremost part first.
export function renderLayers(items) {
  const list = $('#layers'),
    fragment = document.createDocumentFragment();
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    const row = list.children[items.length - 1 - i];
    if (row) {
      // An undo, color change, or reorder usually leaves most rows intact.
      if (+row.dataset.index !== i) {
        row.dataset.index = i;
        row.lastElementChild.textContent = i + 1;
      }
      if (row.dataset.color !== item.color) {
        row.dataset.color = item.color;
        row.querySelector('.chip').style.backgroundColor = item.color;
      }
      const label = partName(item);
      if (row.childNodes[2].data !== label) row.childNodes[2].data = label;
      continue;
    }
    const b = document.createElement('button'),
      index = document.createElement('small');
    b.dataset.index = i;
    b.dataset.color = item.color;
    index.textContent = i + 1;
    const grip = document.createElement('span');
    grip.className = 'grip';
    grip.title = 'Drag to reorder layer';
    grip.setAttribute('aria-hidden', 'true');
    b.append(grip, chip(item), partName(item), index);
    fragment.append(b);
  }
  while (list.children.length > items.length) list.lastElementChild.remove();
  if (fragment.childElementCount) list.append(fragment);
}

export function revealLayer(index) {
  const list = $('#layers'),
    row = list.children[index];
  if (row) {
    const y = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (y < 0 || y + row.offsetHeight > list.clientHeight)
      list.scrollTop += y - list.clientHeight / 2 + row.offsetHeight / 2;
  }
}
