import assert from 'node:assert/strict';
import test from 'node:test';
import { centerSpec } from '../src/catalog/species.js';
import { petalGeometry } from '../src/geometry/shape.js';
import { renderCenter } from '../src/render/centers/index.js';
import { renderPetal } from '../src/render/petal.js';

// Inspect the marks before the final paper or lighting pass. A generic
// drawing with a different pixel filter must not pass this check.
function marks(mode, kind, species, options = {}) {
  const result = [];
  let vertices, first, last, area;
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const c = {
    beginPath() {
      vertices = area = 0;
      first = last = null;
    },
    moveTo(x, y) {
      assert.ok(Number.isFinite(x + y));
      const point = [x, y];
      if (last) area += cross(last, point);
      else first = point;
      last = point;
      vertices++;
    },
    lineTo(x, y) {
      this.moveTo(x, y);
    },
    arc() {},
    closePath() {},
    save() {},
    restore() {},
    clip() {},
    translate() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    fill() {
      result.push([
        typeof this.fillStyle === 'string' ? this.fillStyle : 'gradient',
        this.globalAlpha,
        vertices,
        // Variable-width outlines are filled ribbons. Their area changes
        // with nib size even when the vertex count stays the same.
        first ? Math.abs(area + cross(last, first)) / 2 : 0,
      ]);
    },
    stroke() {
      result.push([this.strokeStyle, this.lineWidth, vertices]);
    },
  };
  const o = {
    kind,
    mode,
    species,
    id: species,
    seed: 237,
    size: 130,
    variation: 80,
    radius: 85,
    points: [
      [20, 380],
      [48, 210],
      [142, 20],
    ],
    color: kind === 'center' ? centerSpec(species)[1] : '#41785a',
    ...options,
  };
  if (kind === 'center') renderCenter(c, o);
  else {
    const g = petalGeometry(o);
    // Isolate the supporting axis so the leaflets cannot mask a fallback.
    if (g.parts) g.parts = [];
    renderPetal(c, o, g);
  }
  assert.ok(result.length > 1);
  return result;
}

const parts = [
  ['stem', 'stem', 0],
  ['vine runner', 'vine', 0],
  ['compound leaf stalk', 'leaf', 1],
  ['leaf', 'leaf', 0],
  ['throat', 'center', 0],
  ['disk', 'center', 2],
  ['rose coil', 'center', 31],
  ['trumpet', 'center', 23],
  ['anthers', 'center', 6],
];

for (const [name, kind, species] of parts) {
  test(name + ' uses distinct brushwork and follows the illustration controls', () => {
    const draw = (mode, options) => marks(mode, kind, species, options);
    const passes = Array.from({ length: 10 }, (_, mode) => JSON.stringify(draw(mode)));
    assert.equal(new Set(passes).size, 10);
    assert.notDeepEqual(draw(5, { bleed: 0 }), draw(5, { bleed: 200 }));
    assert.notDeepEqual(draw(6, { nib: 0 }), draw(6, { nib: 200 }));
    assert.notDeepEqual(draw(8, { leading: 0 }), draw(8, { leading: 200 }));
    assert.notDeepEqual(draw(9, { graffiti: 0 }), draw(9, { graffiti: 200 }));
    assert.deepEqual(draw(5, { variation: 0 }), draw(5, { variation: 0, seed: 831 }));
  });
}

for (const [name, kind, species] of [['petal', 'brush', 0], ...parts]) {
  test(name + ' changes woodblock borders independently of the carved details', () => {
    const draw = options => marks(4, kind, species, options);
    const original = draw();
    const light = draw({ borderBlackness: 25 });
    assert.deepEqual(original, draw({ borderBlackness: 94, borderThickness: 100 }));
    assert.notDeepEqual(light, original);
    assert.deepEqual(light.map(m => m.slice(1)), original.map(m => m.slice(1)));
    assert.deepEqual(draw({ borderThickness: 0 }), original.filter((m, i) => m[0] === light[i][0]));
    assert.notDeepEqual(draw({ borderThickness: 200 }), original);
  });
}

test('every illustration style paints the full looping stem and vine runner', () => {
  const points = [[100, 350], [160, 270], [260, 270], [350, 200], [330, 90],
    [230, 55], [160, 120], [170, 200], [230, 250], [150, 300], [100, 350]];
  for (const kind of ['stem', 'vine']) {
    for (let mode = 0; mode < 10; mode++)
      marks(mode, kind, 0, { freehand: true, points });
  }
});
