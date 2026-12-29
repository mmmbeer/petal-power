import test from 'node:test';
import assert from 'node:assert/strict';
import { onRangeCommit } from '../src/ui/range-commit.js';
import { daisyMarkup } from '../src/ui/daisy.js';
import { controls, samePaint, styledStroke } from '../src/media/options.js';
import { vectorDownload, vectorFile } from '../src/export/svg.js';
import { studioStudies } from '../src/studies/drawings.js';

test('range changes wait for release and a cancelled pointer reverts the label', () => {
  const slider = { setPointerCapture(id) { assert.equal(id, 8); } };
  let commits = 0, cancellations = 0;
  onRangeCommit(slider, () => commits++, () => cancellations++);
  const e = { pointerId: 8, isPrimary: true, button: 0 };
  slider.onpointerdown(e);
  slider.onchange();
  slider.onchange();
  assert.equal(commits, 0);
  slider.onpointerup(e);
  slider.onlostpointercapture(e);
  assert.equal(commits, 1);
  slider.onpointerdown(e);
  slider.onpointercancel(e);
  slider.onlostpointercapture(e);
  assert.equal(cancellations, 1);
  assert.equal(commits, 1);
  for (let i = 0; i < 10; i++) {
    slider.onkeydown({ key: 'ArrowRight' });
    slider.onchange();
  }
  assert.equal(commits, 1);
  slider.onkeyup({ key: 'ArrowRight' });
  slider.onblur();
  assert.equal(commits, 2);
  slider.onchange();
  assert.equal(commits, 3);
});

test('a settings change reaches every layer and invalidates affected paint caches', () => {
  const strokes = studioStudies()[1].strokes;
  const before = JSON.stringify(strokes);
  const filters = ['grain','pressure','relief','gloss','carving','grainAngle','grainScale','ink','load','tooth','softness','glow','overpaint','fading','dye','cracks','pigment'];
  controls.forEach((fields, mode) => {
    const base = { mode, options: {} };
    assert.ok(samePaint(base, base));
    for (const key of Object.keys(fields)) {
      const value = key === 'overpaint' ? '#e6ad45' : 0;
      const next = { mode, options: { [mode]: { [key]: value } } };
      for (const item of strokes) {
        const stroke = styledStroke(item, next);
        assert.equal(stroke.mode, mode);
        assert.equal(stroke[key], value);
        assert.equal(stroke.points, item.points);
      }
      assert.equal(samePaint(base, next), filters.includes(key), key);
      assert.equal(samePaint(next, base), filters.includes(key), 'reset ' + key);
    }
    assert.equal(samePaint(base, { mode, options: { shadow: { strength: 0, angle: 112 } } }), false);
  });
  assert.equal(JSON.stringify(strokes), before);
});

test('zero saturation covers vector highlights, leaf veins and center accents in both exports', async () => {
  const parts = studioStudies()[0].strokes;
  const svg = vectorFile(parts, { saturation: 0 });
  assert.equal(await vectorDownload(parts, { saturation: 0 }), svg);
  const inks = [...svg.matchAll(/(?:stroke|fill)="#(..)(..)(..)"/g)];
  assert.ok(inks.length > 100);
  for (const [, r, g, b] of inks) assert.ok(r === g && g === b);
});

test('loader records one reusable Daisy stroke and a separate center without export shadows', () => {
  const svg = daisyMarkup();
  assert.equal(svg.match(/href="#daisyPetal"/g).length, 13);
  assert.match(svg, /id="daisyPetal"><path/);
  assert.match(svg, /id="daisyDisk"><path/);
  assert.match(svg, /href="#daisyDisk"/);
  assert.doesNotMatch(svg, /NaN|undefined|feGaussianBlur|#c1\)/);
});
