import { pauseProgress } from '../ui/progress.js';
import { clamp } from '../core/math.js';
import { S, art, paper, view } from './canvases.js';
import { drawGuides } from './handles.js';
import { studio } from './state.js';
import { $ } from '../ui/dom.js';
import { clearGhost } from '../ui/help.js';

function layout() {
  if (studio.active) studio.active.rect = null;
  const panOnly = studio.active?.type === 'hand' && !studio.hover;
  if (!panOnly) clearGhost();
  studio.hover = null;
  let w = view.clientWidth,
    h = view.clientHeight;
  studio.fitSize = Math.max(100, Math.min(w - 24, h - 24));
  let size = studio.fitSize * studio.zoom;
  studio.pan[0] = clamp(studio.pan[0], -size * 0.84, size * 0.84);
  studio.pan[1] = clamp(studio.pan[1], -size * 0.84, size * 0.84);
  Object.assign(paper.style, {
    width: size + 'px',
    height: size + 'px',
    left: (w - size) / 2 + studio.pan[0] + 'px',
    top: (h - size) / 2 + studio.pan[1] + 'px',
  });
  if (panOnly) return;
  $('#percent').textContent = Math.round(studio.zoom * 100) + '%';
  $('#minus').disabled = studio.zoom <= 0.3;
  $('#plus').disabled = studio.zoom >= 5;
  drawGuides();
}
function setZoom(value, p = [0, 0]) {
  if (studio.active) return;
  pauseProgress();
  value = clamp(value, 0.3, 5);
  studio.pan = value === 1 ? [0, 0] : p.map((v, i) => v - ((v - studio.pan[i]) * value) / studio.zoom);
  studio.zoom = value;
  layout();
}
$('#fit').onclick = $('#percent').onclick = () => setZoom(1);
$('#plus').onclick = () => setZoom(studio.zoom + 0.25);
$('#minus').onclick = () => setZoom(studio.zoom - 0.25);
view.onwheel = (e) => {
  e.preventDefault();
  let b = view.getBoundingClientRect();
  setZoom(studio.zoom * Math.exp(-e.deltaY * 0.001), [
    e.clientX - b.x - b.width / 2,
    e.clientY - b.y - b.height / 2,
  ]);
};
new ResizeObserver(layout).observe(view);
const pointer = (e) => [e.clientX, e.clientY];
function local(e, b = art.getBoundingClientRect()) {
  return [((e.clientX - b.left) * S) / b.width, ((e.clientY - b.top) * S) / b.height];
}

export { layout, local, pointer, setZoom };
