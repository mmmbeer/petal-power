import assert from 'node:assert/strict';
import { tulipStroke as fit, tulipGuide as guide } from '../src/guides/tulip.js';
import { petalGeometry as geo } from '../src/geometry/shape.js';
import { vectorFile as svg } from '../src/export/svg.js';
import { reshape, rotatePart as rotate } from '../src/model/transform.js';
import { dist } from '../src/core/math.js';
import { guideStroke as place } from '../src/guides/bloom.js';
import { insertAt as put, insertionIndex as index, flowerParts as group } from '../src/model/layers.js';
import { centerBox as box } from '../src/geometry/center.js';
import { renderCenter as render } from '../src/render/centers/index.js';

const start = [900, 900];
const stroke = (x = 0, y = -400, seed = 13) => ({
  points: [start, [900 + x, 900 + y]],
  kind: 'brush',
  id: 8,
  species: 8,
  color: '#ff8565',
  mode: 2,
  size: 100,
  opacity: 100,
  variation: 35,
  seed,
});
const tap = stroke(0, -220);
for (const angle of [-180, -125, -45, 0, 30, 90, 179]) {
  const back = fit(rotate(stroke(), angle), [], true, false);
  const left = fit(tap, [back], true, true),
    right = fit(tap, [back, left], true, true);
  const bloom = [back, left, right];
  assert.deepEqual(
    bloom.map((p) => p.tulip.role),
    ['back', 'wing', 'wing'],
  );
  const tip = (o) => o.points.at(-1);
  assert.ok(dist(tip(left), tip(right)) > 240);
  assert.ok(dist(tip(left), tip(right)) < 260);
  assert.ok(Math.abs(dist(tip(left), tip(back)) - dist(tip(right), tip(back))) < 1e-6);
  assert.equal(guide(back, bloom).available.length, 0);
  assert.equal(fit(tap, bloom, true, true).tulip.role, 'front');
  assert.equal(fit(tap, [right, back], true, true).tulip.side, -1);
  assert.deepEqual(fit(tap, bloom, false, true).points, tap.points);
  assert.equal(fit(stroke(375, 20), [back], true, false).points.length, 2);
  for (const o of bloom)
    for (const mode of [0, 1, 2, 3]) {
      const shape = geo({ ...o, mode });
      assert.ok(shape.edge.flat().every(Number.isFinite));
      assert.ok(dist(shape.pt(0, 0), start) < 1e-5);
      assert.ok(dist(shape.pt(1, 0), tip(o)) < 1e-5);
      assert.deepEqual(geo({ ...JSON.parse(JSON.stringify(o)), mode }).edge, shape.edge);
    }
  assert.notDeepEqual(geo(left).edge, geo(reshape(left, 'bend1', [43, 45])).edge);
  assert.equal((svg(bloom).match(/<g opacity=/g) || []).length, 3);
}
const back = fit(stroke(), [], true, false);
const right = fit(stroke(187, -330), [back], true, false);
assert.equal(right.tulip.side, 1);
const left = fit(stroke(-134, -370), [back, right], true, false);
assert.equal(left.tulip.side, -1);
assert.ok(geo(left).pt(0.4, 1)[0] > 900 && geo(right).pt(0.4, -1)[0] < 900);
for (const other of [
  { ...tap, id: 7 },
  { ...tap, kind: 'center' },
  { ...tap, kind: 'leaf' },
])
  assert.equal(fit(other, [back], true, true), other);
console.log(
  'Passed tulip taps, freehand drags, 7 directions, 4 styles, overlap, independent edits and SVG layers',
);

const center = { ...tap, kind: 'center', points: [start], color: '#392436', radius: 132 };
for (const angle of [-159, -64, 0, 24, 90, 177]) {
  const rear = fit(rotate(stroke(0, -850), angle), [], true, false);
  const expected = place(center, [rear], true, true);
  assert.ok(expected.cupCenter && expected.inset);
  assert.ok(Math.abs(expected.radius - 850 * 0.91) < 1e-6);
  assert.equal(expected.angle, Math.atan2(rear.points[1][1] - 900, rear.points[1][0] - 900));
  for (const count of [0, 1, 2, 3]) {
    let parts = [rear];
    for (let j = 0; j < 4; j++) {
      const obj = place(j === count ? center : tap, parts, true, true);
      parts = put(parts, index(parts, obj), obj);
    }
    assert.deepEqual(
      parts.map((p) => p.tulip?.role || p.kind),
      ['back', 'center', 'wing', 'wing', 'front'],
    );
    assert.deepEqual(parts[1], expected);
    assert.equal(group(parts, expected).length, 5);
    assert.equal(svg(parts), svg(JSON.parse(JSON.stringify(parts))));
  }
  const manual = place({ ...center, radius: 723, angle: 0.48 }, [rear], true, false);
  assert.equal(manual.radius, 723);
  assert.equal(manual.angle, 0.48);
  assert.equal(reshape(manual, 'radius', [30, 0]).radius > 723, true);
  for (const o of [expected, place(rotate(center, angle), [rear], false, true)]) {
    const corners = box(o),
      xs = corners.map((p) => p[0]),
      ys = corners.map((p) => p[1]);
    const inside = (x, y) => {
      assert.ok(
        x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys),
      );
      if (o.inset)
        assert.ok(((x - 900) * Math.cos(o.angle) + (y - 900) * Math.sin(o.angle)) / o.radius > 0.45);
    };
    const noop = () => {},
      pen = {
        moveTo: inside,
        lineTo: inside,
        closePath: noop,
        beginPath: noop,
        fill: noop,
        stroke: noop,
        arc: inside,
      };
    for (let mode = 0; mode < 4; mode++)
      for (const draft of [true, false]) render(pen, { ...o, mode }, draft);
  }
}
assert.notEqual(svg([center]), svg([place(center, [], false, true)]));
console.log(
  'Passed angled tulip centers, painting order, manual sizing, bounds, persistence and legacy centers',
);
