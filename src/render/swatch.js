import { Media } from '../media/finish.js';
import { surface } from './canvas.js';
import { drawStroke } from './stroke.js';

export function swatch(i) {
  const can = surface(230, 96);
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
  if (i === 2) return c.getImageData(0, 0, can.width, can.height);
  const im = c.getImageData(-pad, -pad, can.width + 2 * pad, can.height + 2 * pad);
  const data = Media.finish({
    mode: i,
    pixels: im.data,
    x: 0,
    y: 0,
    w: im.width,
    h: im.height,
  });
  return new ImageData(data, can.width, can.height);
}
