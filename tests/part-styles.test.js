import assert from 'node:assert/strict';
import test from 'node:test';
import { modes } from '../src/editor/state.js';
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
    createLinearGradient(...axis) {
      const stops = [];
      return { axis, stops, addColorStop(t, color) { stops.push([t, color]); } };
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
      const ink = this.strokeStyle;
      // Compare the actual gradient data, independent of object identity.
      const stroke = typeof ink === 'string' ? ink : [ink.axis, ink.stops];
      result.push([stroke, this.lineWidth, vertices, this.globalAlpha]);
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
    const passes = Array.from({ length: modes.length }, (_, mode) => JSON.stringify(draw(mode)));
    assert.equal(new Set(passes).size, modes.length);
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
    for (let mode = 0; mode < modes.length; mode++)
      marks(mode, kind, 0, { freehand: true, points });
  }
});

test('craft settings redraw the actual paths and honor the variation switch', () => {
  const controls = [
    ['threadWidth', 'stitchLength', 'outlineWidth', 'sheen'],
    ['paperThickness', 'edgeCurl', 'roughness'],
    ['dryness'],
    ['turns', 'stripWidth', 'paperHeight'],
    ['wax','waxDetail'],
    ['bristles'],
  ];
  for (const [i, keys] of controls.entries()) {
    const mode = 10+i;
    const paint = (options) => marks(mode,'brush',6,options);
    const normal = paint({});
    assert.deepEqual(normal,paint({}), modes[mode]);
    assert.deepEqual(paint({variation:0}),paint({variation:0,seed:9382}),modes[mode]);
    for (const key of keys)
      assert.notDeepEqual(paint({[key]:25}),paint({[key]:175}),key);
  }
});

test('every craft medium changes the material on every supporting part and center', () => {
  const primary = ['threadWidth','paperThickness','dryness','stripWidth','wax','bristles'];
  for (const [i,key] of primary.entries()) {
    for (const [label,kind,species] of parts) {
      const draw = value => marks(10+i,kind,species,{[key]:value});
      assert.notDeepEqual(draw(25),draw(175),label+' responds to '+key);
    }
  }
});

test('the embroidery edge is optional on petals, leaves, stalks and center folds', () => {
  for (const [label,kind,species] of [['petal','brush',3],...parts]) {
    const draw = outlineWidth => marks(10,kind,species,{outlineWidth});
    assert.deepEqual(draw(undefined),draw(100),label);
    assert.notDeepEqual(draw(0),draw(100),label);
  }
});

test('paper stock changes the cuts before finishing the surface', () => {
  for (const [name,kind,species] of [['petal','brush',3],['column','center',3],...parts]) {
    const draw = paperType => marks(11,kind,species,{paperType});
    assert.deepEqual(draw(undefined),draw('cardstock'),name);
    assert.notDeepEqual(draw('cardstock'),draw('construction'),name);
    assert.notDeepEqual(draw('construction'),draw('crepe'),name);
  }
});

test('oil lays down broad mixed loads and pencil builds fine passes before tile finishing', () => {
  const pencil = marks(1,'brush',3), oil = marks(3,'brush',3);
  for (const [mode,result] of [[1,pencil],[3,oil]]) {
    assert.deepEqual(marks(mode,'brush',3),result);
    assert.notDeepEqual(marks(mode,'brush',3,{seed:578}),result);
    assert.deepEqual(marks(mode,'brush',3,{variation:0}),
      marks(mode,'brush',3,{variation:0,seed:578}));
  }
  const brushLoads = strokes => strokes.filter(([ink,alpha,,area]) =>
    ink === 'gradient' && alpha > .7 && area > 300).length;
  const fineMarks = strokes => strokes.filter(([,alpha,,area]) =>
    alpha < .75 && area > 1 && area < 200).length;
  assert.ok(brushLoads(oil) > brushLoads(pencil)+4);
  assert.ok(fineMarks(pencil) > fineMarks(oil));
});
