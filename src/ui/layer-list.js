import { $ } from './dom.js';
import { chip, partName } from './labels.js';

// Paint order runs back to front. Present the foremost part first.
export function renderLayers(items) {
  const list = $('#layers'),
    fragment = document.createDocumentFragment();
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i],
      b = document.createElement('button'),
      index = document.createElement('small');
    b.dataset.index = i;
    index.textContent = i + 1;
    const grip = document.createElement('span');
    grip.className = 'grip';
    grip.title = 'Drag to reorder layer';
    grip.setAttribute('aria-hidden', 'true');
    b.append(grip, chip(item), partName(item), index);
    fragment.append(b);
  }
  list.replaceChildren(fragment);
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
