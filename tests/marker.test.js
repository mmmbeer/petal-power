import assert from 'node:assert/strict';
import test from 'node:test';
import { randomSource } from '../src/core/math.js';
import { markerFill } from '../src/render/marker.js';

function paint(seed, angle = 0, overlap) {
  const strokes = [], fills = [];
  let points;
  const c = {
    beginPath() { points = []; },
    moveTo(x, y) { points.push([x, y]); },
    lineTo(x, y) { points.push([x, y]); },
    closePath() {}, save() {}, restore() {}, clip() {},
    stroke() { strokes.push(points); },
    fill() { fills.push({ points, alpha: this.globalAlpha }); },
  };
  const edge = Array.from({ length: 120 }, (_, i) => {
    const t = i * Math.PI / 60;
    return [240 * Math.cos(t), 160 * Math.sin(t)];
  });
  markerFill(c, { overlap }, edge, '#d12c55', angle, randomSource(seed));
  // Short ink pools and dry nib tracks sit inside the broad sweeps.
  const passes = fills.slice(1).filter(mark => mark.alpha > .25);
  const details = fills.slice(1).filter(mark => mark.alpha <= .25);
  return { strokes, passes, details };
}

test('Marker outlines meet at their tips and the fill reverses with small changes in angle', () => {
  const { strokes, passes } = paint(492);
  assert.ok(strokes.length >= 2 && strokes.length <= 4);
  strokes.forEach((s, i) => assert.deepEqual(s.at(-1), strokes[(i + 1) % strokes.length][0]));
  assert.ok(passes.length > 8);
  const slopes = passes.map(({ points, alpha }, i) => {
    const [x, y] = points[0], [u, v] = points[points.length / 2 - 1];
    assert.ok((v - y) * (i % 2 ? -1 : 1) > 0);
    assert.ok(alpha > 0 && alpha < 1);
    return (u - x) / (v - y);
  });
  const spread = Math.max(...slopes) - Math.min(...slopes);
  assert.ok(spread > .025 && spread < .22);
  assert.deepEqual(paint(492), paint(492));
  assert.notDeepEqual(paint(492), paint(493));
});

test('Adjacent marker passes share a narrow wet edge with no gaps or triple coverage', () => {
  for (let seed = 1; seed <= 32; seed++) {
    const { passes } = paint(seed * 951, seed);
    const along = passes.map(({ points }, i) => {
      const a = points.slice(0, points.length / 2), b = points.slice(points.length / 2);
      return i % 2 ? [a.reverse(), b] : [a, b.reverse()];
    });
    const [start, end] = [along[0][0][0], along.at(-1)[1][0]];
    const project = ([x, y]) => x * (end[0] - start[0]) + y * (end[1] - start[1]);
    const step = (project(end) - project(start)) / passes.length;
    for (let i = 1; i < along.length; i++) {
      along[i][0].forEach((p, j) => {
        const overlap = (project(along[i - 1][1][j]) - project(p)) / step;
        assert.ok(overlap > 0 && overlap < .36);
        if (i > 1) assert.ok(project(along[i - 2][1][j]) < project(p));
      });
    }
  }
});

test('Stroke overlap widens just the joins and resets to 14% of nib width', () => {
  const baseline = paint(893);
  assert.deepEqual(baseline, paint(893, 0, 14));
  let lastWidth = -1;
  for (const overlap of [0, 5, 14, 25, 40]) {
    const { strokes, passes } = paint(893, 0, overlap);
    assert.deepEqual(strokes, baseline.strokes);
    assert.equal(passes.length, baseline.passes.length);
    let total = 0;
    for (let i = 1; i < passes.length; i++) {
      const a = passes[i - 1].points, b = passes[i].points;
      for (let j = 0; j < b.length / 2; j++) {
        const [x, y] = a[a.length / 2 + j];
        total += Math.hypot(x - b[j][0], y - b[j][1]);
      }
    }
    if (overlap === 0) assert.equal(total, 0);
    assert.ok(total > lastWidth);
    lastWidth = total;
  }
});

test('The hand changes pace across a petal and lifts during some joins', () => {
  const { passes, details } = paint(492);
  assert.ok(details.length > 0);
  const widths = [], joins = [];
  for (const [i, { points }] of passes.entries()) {
    const n = points.length / 2, mid = Math.floor(n / 2);
    const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
    widths.push(distance(points[mid], points[2 * n - 1 - mid]));
    if (!i) continue;
    const previous = passes[i - 1].points;
    const wet = points.slice(0, n).map((p, j) => distance(p, previous[n + j]));
    joins.push(Math.max(...wet) / Math.min(...wet));
  }
  const mean = widths.reduce((a, b) => a + b) / widths.length;
  const rms = Math.sqrt(widths.reduce((a, w) => a + (w - mean) ** 2, 0) / widths.length);
  assert.ok(rms / mean > .18, 'center spacing should vary visibly');
  assert.ok(joins.filter(ratio => ratio > 10).length >= 3, 'wet seams taper during a lift');
});
