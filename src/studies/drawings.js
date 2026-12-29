import { TAU } from '../core/math.js';
import { insertAt, insertionIndex } from '../model/layers.js';

// The decorations are native 1800px studio drawings. The same item arrays
// drive the canvas editor, small workspace previews and vector downloads.
// The toolbar uses this same editable Vine path, rooted at the bottom.
function brushVine() {
  return {
    kind: 'vine',
    species: 16,
    id: 16,
    freehand: true,
    points: [
      [900, 1710], [845, 1580], [832, 1495], [861, 1410],
      [951, 1290], [979, 1198], [953, 1115], [871, 1012],
      [821, 910], [842, 790], [947, 638], [967, 551],
      [938, 460], [848, 332], [834, 238], [871, 152], [937, 90],
    ],
    size: 39,
    opacity: 100,
    water: 54,
    variation: 32,
    seed: 8421,
    color: '#547f44',
  };
}
function studioStudies() {
  let seed = 8344,
    strokes = [];
  function add(kind, species, points, color, size = 100, radius) {
    const o = {
      kind,
      species,
      id: kind === 'leaf' ? 30 : species,
      points,
      color,
      size,
      radius,
      opacity: 100,
      water: 54,
      variation: 50,
      seed: ++seed * 7937,
    };
    strokes = insertAt(strokes, insertionIndex(strokes, o), o);
  }
  function line(kind, species, x, y, X, Y, bow, color, size) {
    add(
      kind,
      species,
      [
        [x, y],
        [(x + X) / 2 + bow * (Y - y), (y + Y) / 2 - bow * (X - x)],
        [X, Y],
      ],
      color,
      size,
    );
  }
  function bloom(species, x, y, R, n, size, tones, center, angle, tilt = 1) {
    for (let i = 0; i < n; i++) {
      const a = angle + (TAU * i) / n,
        r = R * (1 + 0.055 * Math.sin(i * 17));
      line(
        'brush',
        species,
        x,
        y,
        x + r * Math.cos(a),
        y + r * tilt * Math.sin(a),
        0.04,
        tones[i % tones.length],
        size,
      );
    }
    add('center', species, [[x, y]], center, 100, R * 0.23);
  }
  const coral = ['#f35e60', '#e94f53', '#fc7864', '#de3b52'],
    ochre = '#f2b828';
  const cream = ['#fffdf4', '#fff8dc', '#fffefa'],
    blue = ['#809edc', '#7a86cb', '#93b3df'];
  line('leaf', 0, 893, 918, 1690, 335, 0.09, '#295d43', 176);
  line('leaf', 0, 823, 825, 1723, 1390, 0.05, '#548337', 140);
  bloom(9, 787, 910, 720, 8, 113, coral, ochre, 0.38);
  const emblem = strokes;
  strokes = [];
  const foot = [91, 1750];
  function sprout(kind, species, x, y, bow, color, width) {
    line(kind, species, ...foot, x, y, bow, color, width);
  }
  sprout('vine', 0, 218, 95, -0.08, '#46795b', 132);
  sprout('vine', 2, 1593, 1487, 0.14, '#728f3c', 130);
  sprout('vine', 16, 1053, 452, -0.09, '#648c43', 104);
  sprout('leaf', 1, 1354, 1164, 0.09, '#437547', 93);
  sprout('leaf', 2, 535, 1053, -0.05, '#71974a', 110);
  sprout('stem', 9, 545, 566, 0.09, '#5d7e39', 78);
  sprout('stem', 9, 912, 1143, 0.05, '#628536', 100);
  sprout('stem', 2, 357, 1156, 0.15, '#497b39', 96);
  sprout('stem', 9, 1338, 1393, 0.12, '#647833', 85);
  bloom(9, 545, 566, 415, 8, 117, coral, ochre, 0.16, 0.91);
  bloom(9, 912, 1143, 307, 8, 123, coral, ochre, -0.33, 0.76);
  bloom(9, 1338, 1393, 174, 9, 125, ['#ffc53b', '#ffb430'], '#b95a19', 0.17, 0.8);
  bloom(2, 357, 1156, 226, 14, 141, cream, ochre, 0.21, 0.86);
  bloom(2, 1289, 1628, 118, 12, 160, cream, ochre, 0.3);
  bloom(19, 711, 1481, 102, 5, 139, blue, ochre, 1.5);
  const meadow = strokes;
  strokes = [];
  foot[0] = 1720;
  sprout('vine', 16, 1310, 139, 0.1, '#437f6e', 149);
  sprout('vine', 13, 596, 452, -0.11, '#4d8e7e', 130);
  sprout('vine', 0, 127, 1082, -0.13, '#618a4a', 118);
  sprout('leaf', 13, 1260, 1260, -0.03, '#325d42', 87);
  sprout('stem', 19, 841, 1334, -0.16, '#458069', 96);
  sprout('stem', 19, 519, 1218, -0.18, '#487e61', 70);
  sprout('stem', 2, 1492, 746, -0.09, '#648536', 72);
  bloom(2, 1492, 746, 245, 13, 142, cream, ochre, 0.5);
  bloom(19, 841, 1334, 224, 5, 138, blue, ochre, 0.7);
  bloom(19, 519, 1218, 145, 5, 136, blue, ochre, 1.1);
  bloom(19, 1143, 1070, 158, 5, 145, blue, ochre, 1.5);
  bloom(19, 1294, 1440, 95, 5, 150, blue, ochre, 0.4);
  line('brush', 9, 290, 1592, 523, 1484, 0.12, coral[0], 130);
  return [
    {
      id: 'emblem',
      name: 'Studio cosmos',
      strokes: emblem,
    },
    {
      id: 'meadow',
      name: 'Wildflower corner',
      strokes: meadow,
    },
    {
      id: 'sprig',
      name: 'Violet vine',
      strokes,
    },
    {
      id: 'brushVine',
      name: 'Brush vine',
      strokes: [brushVine()],
    },
  ];
}

export { brushVine, studioStudies };
