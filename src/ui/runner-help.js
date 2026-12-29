import { clamp, dist, TAU } from '../core/math.js';
import { easePetal } from '../geometry/petal.js';
import { surface } from '../render/canvas.js';
import { drawStroke } from '../render/stroke.js';
import { paintStem } from '../render/stem.js';
import { leafPaint } from '../render/leaf.js';
import { cacheLeaves } from './vine-art.js';

function stamp(marks) {
  const image = surface(520, 520), c = image.getContext('2d');
  c.scale(.5, .5);
  for (const mark of marks) drawStroke(c, mark, 1, true);
  return image;
}

function stemPainter({ stroke, geometry }) {
  const image = stamp([stroke]);
  return (c, fraction) => {
    // Both smooth stems climb monotonically. Reveal their full silhouettes,
    // including the selected species' thorns and bristles.
    const y = fraction === 1 ? 0 : geometry.pt(fraction)[1];
    c.save();
    c.beginPath();
    c.rect(0, y, 1040, 1040 - y);
    c.clip();
    c.drawImage(image, 0, 0, 1040, 1040);
    c.restore();
  };
}

function vinePainter({ stroke, geometry: g }) {
  const left = g.rim(-1), right = g.rim(1);
  const leaves = cacheLeaves(g, stroke, surface, leafPaint);
  // Find each attachment once along the brush's fitted path. At a crossing
  // reveal the later section only when the pointer reaches it.
  const samples = left.map((_, i) => g.pt(i / g.steps));
  let joint = 0;
  for (const [i, leaf] of leaves.entries()) {
    const base = g.parts[i].origin;
    for (let j = joint; j < samples.length; j++) {
      if (dist(samples[j], base) < dist(samples[joint], base)) joint = j;
    }
    leaf.base = base;
    leaf.at = joint / g.steps;
  }
  return (c, fraction) => {
    const count = 1 + Math.ceil(fraction * g.steps);
    const stalk = left.slice(0, count).concat(right.slice(0, count).reverse());
    c.save();
    paintStem(c, stroke, {
      stalk, steps: count, len: g.len * fraction, parts: [],
      pt: (t, side) => g.pt(t * fraction, side),
    }, true);
    c.restore();
    for (const leaf of leaves) {
      const scale = easePetal((fraction - leaf.at) / Math.min(.068, 1 - leaf.at));
      if (!scale) continue;
      c.save();
      c.translate(...leaf.base);
      c.scale(scale, scale);
      c.drawImage(leaf.image, leaf.x, leaf.y);
      c.restore();
    }
  };
}

function ring(c, point, moving) {
  c.beginPath();
  c.arc(...point, moving ? 18 : 23, 0, TAU);
  c.fillStyle = moving ? '#22583f' : '#fffdf5';
  c.fill();
  c.strokeStyle = moving ? '#fffdf5' : '#22583f';
  c.lineWidth = 8;
  c.stroke();
}

function trail(c, g, fraction, reduced) {
  const start = reduced ? 0 : fraction;
  const end = g.tip, before = g.pt(1 - 20 / g.len);
  const angle = Math.atan2(end[1] - before[1], end[0] - before[0]);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (const [ink, width] of [['#fffdf5', 18], ['#244f40', 7]]) {
    c.lineWidth = width;
    c.strokeStyle = ink;
    if (start < 1) {
      c.setLineDash([15, 26]);
      c.beginPath();
      c.moveTo(...g.pt(start));
      for (let i = Math.ceil(start * g.steps); i <= g.steps; i++) c.lineTo(...g.pt(i / g.steps));
      c.stroke();
      c.setLineDash([]);
    }
    c.save();
    c.translate(...end);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(-37, -25);
    c.lineTo(0, 0);
    c.lineTo(-37, 25);
    c.stroke();
    c.restore();
  }
  ring(c, g.origin, false);
  if (!reduced && fraction > 0 && fraction < .98) ring(c, g.pt(fraction), true);
  c.restore();
}

// Prepare all artwork once per example. Only the temporary help canvas
// changes during playback, even when branching from a stem.
export function runnerPlayback(demo) {
  const flower = demo.flower.length ? stamp(demo.flower) : null;
  const stages = demo.strokes.map(s => ({
    ...s, paint: s.stroke.kind === 'vine' ? vinePainter(s) : stemPainter(s),
  }));
  const last = stages.at(-1);
  return {
    duration: last.start + last.length + 1180,
    draw(c, ms, reduced) {
      c.save();
      c.scale(.5, .5);
      const progress = stages.map(s => reduced ? 1 : clamp((ms - s.start) / s.length));
      for (const [i, stage] of stages.entries()) {
        if (progress[i]) stage.paint(c, progress[i]);
      }
      if (flower) c.drawImage(flower, 0, 0, 1040, 1040);
      for (const [i, stage] of stages.entries()) {
        if (i && !reduced && ms < stage.start - 260) continue;
        if (reduced || progress[i] < 1 || ms < stage.start + stage.length + 240)
          trail(c, stage.geometry, progress[i], reduced);
      }
      c.restore();
    },
  };
}
