import assert from 'node:assert/strict';
import test from 'node:test';
import { fitNode, fitLeaves, twigRim, alignVine } from '../src/ui/vine-layout.js';
import { brushVine } from '../src/studies/drawings.js';
import { petalGeometry } from '../src/geometry/shape.js';

for (const [width, height, horizontal, count] of [
  [304, 86, true, 5], [460, 62, true, 8], [640, 62, true, 8],
  [180, 407, false, 8], [245, 690, false, 8],
]) {
  test(`vine joins and spacing at ${width} × ${height}`, () => {
    const length = horizontal ? width - 4 : height;
    const nodes = Array.from({ length: count }, (_, i) => {
      const button = {
        offsetWidth: horizontal ? width / count : width * 0.69,
        offsetHeight: horizontal ? Math.min(height, 62) : height * 0.1,
        offsetLeft: horizontal ? width * i / count : width * 0.3,
        offsetTop: horizontal ? 0 : height * i / count,
      };
      const n = { button, highlight: { style: {} }, growth: 1 };
      fitNode(n, horizontal, height, horizontal ? 2 : width * 0.16, horizontal ? -9 : height, length);
      const { style } = n.highlight;
      const w = parseFloat(style.width), h = parseFloat(style.height);
      if (horizontal) {
        assert(w < button.offsetWidth && h < button.offsetHeight);
        assert(Math.abs(h / w - 0.92) < 1e-6);
      }
      const root = [3, -n.u * length];
      const center = twigRim(n, root, 1)(0);
      assert.deepEqual(center[0], root);
      assert(Math.hypot(...n.join.map((x, j) => x - center.at(-1)[j])) < 1e-6);
      return n;
    });
    const leaves = fitLeaves([{ length: 160, side: -1 }, { length: 100, side: 1 }],
      nodes, horizontal, false, width, length);
    for (const [i, leaf] of leaves.slice(0, -1).entries()) {
      assert(leaf.side < 0);
      assert(leaf.u * length + leaf.scale * leaf.length < leaves[i + 1].u * length);
    }
  });
}


test('freehand brush vine climbs through alternating bends and keeps each joint aligned', () => {
  const stroke = brushVine();
  assert(stroke.freehand);
  const vine = petalGeometry(stroke);
  const turns = vine.controls.slice(1, -1).filter(([x], i) =>
    (x - vine.controls[i][0]) * (vine.controls[i + 2][0] - x) < 0);
  assert(turns.length >= 5);
  assert(vine.path.every((p, i) => !i || p[1] < vine.path[i - 1][1]));
  for (const [length, sx, horizontal] of [[420, .18, false], [700, .25, false], [304, .072, true]]) {
    const sy = length / (vine.origin[1] - vine.tip[1]);
    const heights = [.05, .19, .31, .45, .55, .73, .88];
    const nodes = heights.map(u => ({ u }));
    const foliage = [...heights, .96].map(u => ({ u, angle: -2.2, length: 130, scale: .23 }));
    alignVine(vine, nodes, foliage, sx, sy, length, 33, horizontal, false);
    nodes.forEach(({ u }, i) => {
      assert.equal(u, foliage[i].u);
      const h = (vine.origin[1] - vine.pt(u)[1]) * sy;
      assert(Math.abs(h - length * heights[i]) < .05);
    });
    assert(foliage.every(l => Number.isFinite(l.turn) && l.scale > 0));
  }
});
