import assert from 'node:assert/strict';
import test from 'node:test';
import { positionExport, joints, width, height } from '../src/ui/export-vine.js';

test('the vine hangs from Export and the three choices fit portrait and landscape', () => {
  for (const [innerWidth, innerHeight, top] of [[320, 640, 16], [640, 300, 6], [1365, 936, 29]]) {
    globalThis.window = { innerWidth, innerHeight };
    const style = {};
    const bounds = { top, right: innerWidth - 18, height: 40 };
    positionExport({ style }, { getBoundingClientRect: () => bounds });
    const w = parseFloat(style.width), h = parseFloat(style.height);
    const left = innerWidth - parseFloat(style.right) - w;
    assert(left >= 0 && parseFloat(style.top) + h <= innerHeight);
    assert(Math.abs(left + 286 * w / width - bounds.right) < 4);
    assert.equal(joints.length, 3);
    for (const [i, [x, y]] of joints.entries()) {
      assert(x / width >= .79 && x <= width);
      assert(y / height > .15 && y / height < .88);
      if (i) assert((y - joints[i - 1][1]) * h / height > Math.max(44, h * .26));
    }
  }
  delete globalThis.window;
});
