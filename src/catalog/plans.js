import { rosePlan } from './rose.js';
import { pi } from '../core/math.js';

// Each entry is one possible stroke, in the local frame of the first
// petal. A tap consumes just one entry. No finished flower is stamped.
function petalSlot(deg, length = 1, width = 1, tone = 0, bend = 0, form = '') {
  return {
    angle: (deg * pi) / 180,
    length,
    width,
    tone,
    bend,
    form,
  };
}
function whorl(n, length = 1, offset = 0, width = 1, tone = 0, bend = 0, form = '') {
  return Array.from(
    {
      length: n,
    },
    (_, i) => petalSlot(offset + (i * 360) / n, length, width, tone, bend, form),
  );
}
const bloomPlans = {
  Plumeria: whorl(5, 1, 0, 1.04, 0, 0.036),
  'Red Rose': rosePlan,
  Rose: [
    ...whorl(5, 1, 0, 1.03, 0.08, 0.22, 'roll'),
    ...whorl(5, 0.75, 39, 1.07, -0.05, 0.29, 'roll'),
    ...whorl(4, 0.49, 9, 1.13, -0.16, 0.36, 'roll'),
    ...whorl(3, 0.27, 68, 1.21, -0.22, 0.4, 'roll'),
  ],
  Daisy: whorl(16),
  Hibiscus: whorl(5, 1, 0, 0.97, 0, 0.065),
  Lotus: [...whorl(8), ...whorl(6, 0.72, 23, 1.1, 0.16), ...whorl(4, 0.46, 0, 1.18, 0.25)],
  Poppy: whorl(4, 1, 0, 1.05, 0, 0.04),
  Lily: [...whorl(3, 1, 0, 0.97), ...whorl(3, 0.94, 60, 1.28, 0.13)],
  Orchid: [
    petalSlot(0, 1, 0.63, -0.11),
    petalSlot(145, 0.97, 0.64, -0.09, -0.06),
    petalSlot(-145, 0.97, 0.64, -0.09, 0.06),
    petalSlot(-73, 1.18, 1.04, 0.13, -0.1),
    petalSlot(73, 1.18, 1.04, 0.13, 0.1),
  ],
  Cosmos: whorl(8, 1, 0, 1.04),
  Peony: [
    ...whorl(7, 1, 0, 1.02, 0.07, 0.08),
    ...whorl(6, 0.78, 26, 1.06, -0.12, -0.09),
    ...whorl(5, 0.54, 7, 1.14, 0.03, 0.15),
    ...whorl(4, 0.36, 34, 1.1, -0.16, -0.14),
  ],
  Iris: [
    ...whorl(3, 1, 0, 0.96, 0.26, 0.04, 'standard'),
    ...whorl(3, 1.09, 60, 1.12, -0.13, -0.05, 'fall'),
  ],
  Sunflower: [...whorl(12, 1, 0, 1.09), ...whorl(12, 0.91, 15, 1.06, 0.09)],
  Magnolia: [...whorl(5), ...whorl(4, 0.82, 36, 1.15, -0.035, 0.055)],
  Anemone: whorl(7, 1, 0, 0.98),
  Dahlia: [
    ...whorl(12, 1, 0, 0.94),
    ...whorl(10, 0.77, 15, 1, -0.09),
    ...whorl(8, 0.54, 0, 1.08, 0.07),
    ...whorl(6, 0.34, 22, 1.26, -0.14),
  ],
  Cherry: whorl(5, 1, 0, 1.12),
  Marigold: [
    ...whorl(10, 1, 0, 1, 0.04, 0.05),
    ...whorl(8, 0.74, 18, 1.08, -0.12, -0.08),
    ...whorl(6, 0.48, 3, 1.15, 0.11, 0.11),
  ],
  Gardenia: [
    ...whorl(6, 1, 0, 1.05, 0, 0.065),
    ...whorl(5, 0.66, 32, 1.15, -0.04, 0.18, 'roll'),
    ...whorl(3, 0.36, 15, 1.33, 0.03, 0.32, 'roll'),
  ],
  Violet: [
    petalSlot(0, 1, 0.83, -0.13),
    petalSlot(58, 1, 0.83, -0.13),
    petalSlot(-61, 0.92, 1.1),
    petalSlot(119, 0.92, 1.1),
    petalSlot(209, 1.03, 1.46, 0.21),
  ],
  Zinnia: [...whorl(12), ...whorl(10, 0.73, 15, 1.06, 0.13)],
  Carnation: [
    ...whorl(7, 1, 0, 1, 0.09),
    ...whorl(6, 0.77, 27, 1.06, -0.14, -0.13),
    ...whorl(5, 0.53, 9, 1.11, 0.09, 0.12),
    ...whorl(4, 0.32, 30, 1.16, -0.17, -0.1),
  ],
  Jasmine: whorl(5, 1, 0, 1, 0, 0.056),
  Daffodil: [...whorl(3), ...whorl(3, 0.97, 60, 1.05, 0.11)],
  Pansy: [
    petalSlot(0, 1, 0.94, -0.35),
    petalSlot(64, 1, 0.94, -0.35),
    petalSlot(-55, 0.96, 0.91, 0.06, 0, 'face'),
    petalSlot(119, 0.96, 0.91, 0.06, 0, 'face'),
    petalSlot(212, 1.05, 1.13, 0.19, 0, 'face'),
  ],
  Azalea: [
    petalSlot(0, 1, 1.16, -0.04, 0, 'speckled'),
    petalSlot(-71, 0.94, 1.24, 0.11, -0.06),
    petalSlot(71, 0.94, 1.24, 0.11, 0.06),
    petalSlot(145, 1, 1.15),
    petalSlot(-145, 1, 1.15),
  ],
  Bluebell: [
    petalSlot(0, 1, 1, -0.32, 0, 'bell'),
    petalSlot(-26, 1.05, 1, -0.06, 0.03, 'bell'),
    petalSlot(26, 1.05, 1, 0.05, -0.03, 'bell'),
    petalSlot(-15, 1.06, 1, 0.08, 0.034, 'bell'),
    petalSlot(15, 1.06, 1, 0.02, -0.034, 'bell'),
    petalSlot(0, 1.13, 1, 0.13, 0, 'bell'),
  ],
  Camellia: [
    ...whorl(6, 1, 0, 0.98, 0.09),
    ...whorl(5, 0.72, 28, 1.02, -0.09, 0.09),
    ...whorl(4, 0.48, 10, 1.04, 0.04, 0.13),
  ],
  Crocus: [...whorl(3, 1, 0, 1.09, -0.12), ...whorl(3, 0.91, 60, 1.23, 0.14)],
  Freesia: [
    petalSlot(0, 1, 1.12),
    petalSlot(65, 0.97, 0.91),
    petalSlot(-65, 0.97, 0.91),
    petalSlot(120, 0.8, 1.13, 0.15),
    petalSlot(-120, 0.8, 1.13, 0.15),
    petalSlot(180, 0.87, 1.17, 0.26),
  ],
};
// Center radius as a fraction of the original stroke. Tulips and hanging
// bluebells are viewed from outside. Their centers remain optional.
const centerRatio = [
  0.16, 0.24, 0.25, 0.76, 0.24, 0.34, 0.39, 0.5, 0, 0.19, 0.23, 0.38, 0.44, 0.23, 0.32, 0.18, 0.32, 0.25,
  0.18, 0.17, 0.24, 0.16, 0.11, 0.41, 0.175, 0.48, 0, 0.27, 0.31, 0.31,
  0, 0, // Reserved leaf and side-view red rose
];

export { bloomPlans, centerRatio };
