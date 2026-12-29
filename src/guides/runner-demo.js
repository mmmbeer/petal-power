import { redRose } from '../catalog/rose.js';
import { fitRunner } from '../geometry/runner.js';
import { fitStem } from '../geometry/stem-path.js';
import { stemGeometry } from '../geometry/stem.js';
import { guideStroke, startAngle } from './bloom.js';
import { tapDemo } from './tap-demo.js';

// Work at drawing scale so the brush places leaves at its normal intervals.
// The preview is 520px square, with two drawing units per preview pixel.
const vinePath = [
  [74, 464], [125, 438], [176, 430], [256, 440], [321, 423],
  [364, 379], [375, 325], [356, 281], [310, 247], [238, 233],
  [184, 245], [154, 275], [156, 309], [183, 332], [216, 326],
  [239, 299], [240, 264], [220, 209], [215, 163], [232, 121],
  [273, 92], [325, 88], [393, 106], [442, 78],
];
const double = ([x, y]) => [2 * x, 2 * y];

function flowerAt(base, species, colors) {
  const angle = startAngle(species);
  const length = [8, redRose, 26].includes(species) ? 158 : 124;
  const first = guideStroke({
    kind: 'brush', id: species, species, color: colors.brush, angle,
    points: [base, [base[0] + length * Math.cos(angle), base[1] + length * Math.sin(angle)]],
    mode: 2, opacity: 100, size: 100, variation: 32, seed: 632,
  }, [], true, false);
  const demo = tapDemo(first, true, colors.center);
  return [first, ...demo.steps.map(step => step.mark)];
}

export function runnerDemo(kind, species, colors, snap) {
  const vine = kind === 'vine';
  const mark = {
    kind, id: species, species, freehand: true, smoothStem: !vine,
    seed: 8421, mode: 2, size: vine ? 76 : 99, color: colors[kind], variation: 48, opacity: 100,
  };
  function segment(points, start, length, scale = 1) {
    const stroke = { ...mark, size: mark.size * scale, points: vine ? fitRunner(points) : fitStem(points) };
    return { stroke, geometry: stemGeometry(stroke), start, length };
  }
  if (vine) return {
    message: 'Keep dragging through bends and loops. Leaves grow along the vine.',
    strokes: [segment(vinePath.map(double), 240, 2720)],
    flower: [],
  };

  const target = double([311, snap ? (species === 26 ? 63 : 105) : 55]);
  const main = segment([...[[168, 465], [220, 412], [240, 355], [228, 280],
    [229, 214], [260, 154]].map(double), target], 230, 1460);
  if (!snap) return {
    message: 'Drag from base to tip in a broad curve. The stem smooths as you draw.',
    strokes: [main], flower: [],
  };
  const joint = main.geometry.pt(.45);
  const branch = segment([joint, ...[[290, 276], [364, 255], [404, 206]].map(double)], 2110, 930, .76);
  return {
    message: 'Drag up to the flower. Start on the stem to draw a branch.',
    strokes: [main, branch],
    flower: flowerAt(target, species, colors),
  };
}
