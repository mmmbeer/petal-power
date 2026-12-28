import { remember } from '../editor/history.js';
import { drawAll } from '../editor/render.js';
import { commitSlider } from '../editor/slider-session.js';
import { modes, snapshot, studio } from '../editor/state.js';
import { Media } from '../media/finish.js';
import { surface } from '../render/canvas.js';
import { drawStroke } from '../render/stroke.js';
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
function swatch(can, i) {
  // Show the same curved stroke through each real renderer.
  const c = can.getContext('2d', {
      willReadFrequently: true,
    }),
    pad = Media.reach[i];
  for (const [dy, color] of [
    [-19, '#618e76'],
    [1, '#efba54'],
    [21, '#e66b64'],
  ]) {
    const o = {
      kind: 'brush',
      id: 1,
      species: 1,
      color,
      points: [
        [27, 68 + dy],
        [106, 44 + dy],
        [193, 28 + dy],
      ],
      mode: i,
      size: 16,
      opacity: 100,
      variation: 35,
      seed: 493 + dy,
    };
    drawStroke(c, o);
  }
  if (i === 2) return;
  const im = c.getImageData(-pad, -pad, can.width + 2 * pad, can.height + 2 * pad);
  const data = Media.finish({
    mode: i,
    pixels: im.data,
    x: 0,
    y: 0,
    w: im.width,
    h: im.height,
  });
  c.putImageData(new ImageData(data, can.width, can.height), 0, 0);
}
function initModes() {
  modes.forEach((name, i) => {
    let b = document.createElement('button'),
      can = surface(230, 96);
    swatch(can, i);
    b.append(thumbnail(can), name);
    b.onclick = () => {
      applyStyle(i);
      closePanels(true);
    };
    $('#modes').append(b);
  });
}

export { initModes };
