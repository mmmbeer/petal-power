import { remember } from '../editor/history.js';
import { drawAll } from '../editor/render.js';
import { commitSlider } from '../editor/slider-session.js';
import { modes, snapshot, studio } from '../editor/state.js';
import { swatch } from '../render/swatch.js';
import { surface } from '../render/canvas.js';
import { $, thumbnail } from './dom.js';
import { syncControls } from './inspector.js';
import { closePanels } from './panels.js';
import { sync } from './settings.js';

function applyStyle(next) {
  if (next === studio.mode || studio.active) return;
  commitSlider();
  const before = snapshot();
  studio.mode = next;
  sync();
  syncControls();
  drawAll();
  remember(before);
}
// Paint the selected style first. Other styles have fixed-size placeholders
// so even an immediately opened picker stays usable while they arrive.
function initModes() {
  const list = $('#modes');
  modes.forEach((name, i) => {
    const b = document.createElement('button'), img = new Image(230, 96);
    img.alt = '';
    img.style.height = 'auto';
    b.append(img, name);
    b.onclick = () => {
      applyStyle(i);
      closePanels(true);
    };
    list.append(b);
  });
  const canvas = surface(230, 96);
  const remaining = new Set([studio.mode, ...modes.keys()]);
  function show(i, image) {
    canvas.getContext('2d').putImageData(image, 0, 0);
    const img = thumbnail(canvas);
    list.children[i].firstChild.replaceWith(img);
    if (studio.mode === i) $('#mediumMark').replaceChildren(img.cloneNode());
    remaining.delete(i);
  }
  function startFallback() {
    const panel = $('#styles');
    let frame;
    function next() {
      if (frame || !remaining.size) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const i = remaining.has(studio.mode) ? studio.mode : remaining.values().next().value;
        if (i !== studio.mode && !panel.classList.contains('open')) return;
        if (!studio.active && !studio.sliderEdit) show(i, swatch(i));
        if (!remaining.size) observer.disconnect();
        else next();
      });
    }
    const observer = new MutationObserver(next);
    observer.observe(panel, { attributes: true, attributeFilter: ['class'] });
    observer.observe($('#mediumName'), { childList: true });
    next();
  }
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return startFallback();
  let worker;
  try {
    worker = new Worker(new URL('../workers/swatches.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      show(data.i, data.image);
      if (!remaining.size) worker.terminate();
    };
    worker.onerror = e => {
      e.preventDefault();
      worker.terminate();
      startFallback();
    };
    worker.postMessage([...remaining]);
  } catch {
    worker?.terminate();
    startFallback();
  }
}

export { initModes };
