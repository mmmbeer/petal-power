import { brushVine } from '../studies/drawings.js';
import { stemFrame } from '../geometry/stem.js';
import { paintStem } from '../render/stem.js';
import { drawStroke } from '../render/stroke.js';

// Coordinates in the open menu. The joints are shared by the freehand
// stroke and the CSS transform origins of the three full-size leaves.
export const width = 302, height = 264;
export const joints = [[250, 65], [274, 139], [249, 208]];
const path = [
  [286, 0], [291, 18], [280, 37], joints[0], [247, 87],
  [267, 117], joints[1], [270, 168], joints[2], [252, 232], [269, 253],
];
const scale = 3;
const points = (list) => list.map(([x, y]) => [x * scale, y * scale]);

export function paintExportVine(panel) {
  const canvas = panel.querySelector('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d');
  const stroke = { ...brushVine(), mode: 0, points: points(path), size: 53 };
  const { pt, len, steps, rim } = stemFrame(stroke);
  c.lineCap = c.lineJoin = 'round';
  // Reserve the inside of the curve for the format choices.
  const stalk = rim(-1).concat(rim(1).reverse());
  paintStem(c, stroke, { pt, len, steps, stalk, parts: [] }, false);
  for (const [i, tip] of [[0, [278, 78]], [1, [298, 120]], [2, [280, 200]], [3, [278, 262]]]) {
    const base = joints[i] || path.at(-2);
    const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 - 4];
    drawStroke(c, { ...stroke, freehand: false, kind: 'leaf', id: 30,
      seed: 431 + i * 101, size: 90, points: points([base, mid, tip]) });
  }
  panel.querySelectorAll('button').forEach((button, i) => {
    const [x, y] = joints[i];
    button.style.right = (100 * (1 - x / width)) + '%';
    button.style.top = (100 * y / height) + '%';
    button.style.setProperty('--delay', Math.round(y / height * 410) + 'ms');
  });
}

export function positionExport(panel, trigger) {
  const bounds = trigger.getBoundingClientRect();
  const top = bounds.top + bounds.height * 0.53;
  const w = Math.min(width, window.innerWidth - 8);
  panel.style.width = w + 'px';
  panel.style.height = Math.max(175, Math.min(height, window.innerHeight - top - 5)) + 'px';
  panel.style.top = top + 'px';
  panel.style.right = Math.max(0, window.innerWidth - bounds.right - 14 * w / width) + 'px';
}
