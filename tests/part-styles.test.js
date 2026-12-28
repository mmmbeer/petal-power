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
  let vertices;
  const c = {
    beginPath() {
      vertices = 0;
    },
    moveTo(x, y) {
      assert.ok(Number.isFinite(x + y));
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

for (const [name, kind, species] of [
  ['stem', 'stem', 0],
  ['vine runner', 'vine', 0],
  ['compound leaf stalk', 'leaf', 1],
  ['leaf', 'leaf', 0],
  ['throat', 'center', 0],
  ['disk', 'center', 2],
  ['rose coil', 'center', 31],
  ['trumpet', 'center', 23],
  ['anthers', 'center', 6],
]) {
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
