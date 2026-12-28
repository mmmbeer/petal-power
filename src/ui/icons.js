import { all } from './dom.js';

const icons = {
  gear: 'M10.1 1h3.8l.6 2.5 1.9.8 2.2-1.4 2.5 2.6-1.3 2.2.8 1.9 2.5.6v3.6l-2.5.6-.8 1.9 1.3 2.2-2.5 2.6-2.2-1.4-1.9.8-.6 2.5h-3.8l-.6-2.5-1.9-.8-2.2 1.4-2.5-2.6 1.3-2.2-.8-1.9-2.5-.6v-3.6l2.5-.6.8-1.9-1.3-2.2 2.5-2.6 2.2 1.4 1.9-.8ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  keyboard:
    'M2 5h20v14H2ZM5.5 9H6m3.5 0h.5m3.5 0h.5m3.5 0h.5M5.5 12.5H6m3.5 0h.5m3.5 0h.5m3.5 0h.5M8 16h8',
  select: 'M4 3 21 11 13 13 11 21Z',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  brush: 'M10 13 19.6 3.4a1.6 1.6 0 0 1 2.2 2.2l-9 10.2M10 13c-5-1-4 5-8 6 6 4 12 1 10.8-3.2Z',
  center:
    'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  leaf: 'M20.8 3C16 6 10 3 5.8 8A7.1 7.1 0 0 0 16 18c5-3 5-10 4.8-15ZM3 21 15 10',
  eraser: 'm3 14 10-11a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-9 10H8l-5-4a2 2 0 0 1 0-3Zm5-5 8 8m-4 4h10',
  hand: 'M7 13V5a1.65 1.65 0 0 1 3.3 0v6-8a1.65 1.65 0 0 1 3.3 0v8-6a1.65 1.65 0 0 1 3.3 0v7-4a1.65 1.65 0 0 1 3.3 0v7c0 9-10 9-13 5L2.5 13a1.7 1.7 0 0 1 2.7-2Z',
  undo: 'm8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-3',
  redo: 'm16 4 5 5-5 5m5-5H10a6 6 0 0 0 0 12h3',
  edit: 'm15 5 4 4M4 16 17 3a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 20l-5 1Z',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  down: 'm6 9 6 6 6-6',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0Zm-2 5.5 5 5',
  x: 'M6 6 18 18M18 6 6 18',
  fit: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  reset: 'M4 11a8.3 8.3 0 1 1 2 7M4 4v7h6',
  magnet: 'M4 3h5v10a3 3 0 1 0 6 0V3h5v10a8 8 0 0 1-16 0ZM4 8h5m6 0h5',
  image: 'M3 4h18v16H3ZM4 18l6-6 3 3 3-4 5 6M9 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  grid: 'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
  vector: 'M3 6h5v5H3Zm13 0h5v5h-5ZM8 8h8M5 11v7m14-7v7',
  flower: 'M12 8C4-2 1 10 8 12c-10 6 2 13 4 4 6 10 13-2 4-4 10-6-2-13-4-4Z',
  sliders:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  check: 'm5 12 5 5L20 7',
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[name] +
    '"/></svg>'
  );
}
all('[data-i]').forEach((el) => {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.i));
  if (el.title) el.setAttribute('aria-label', el.title);
});

export { icon };
