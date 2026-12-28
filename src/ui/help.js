import { redRose } from '../catalog/rose.js';
// Stroke help lives entirely outside the paint, history and export canvases.
import { centerRatio } from '../catalog/plans.js';
import { TAU, clamp } from '../core/math.js';
import { S, paper, view } from '../editor/canvases.js';
import { studio } from '../editor/state.js';
import { easePetal } from '../geometry/petal.js';
import { bloomGuide, guideStroke, startAngle } from '../guides/bloom.js';
import { tulipGuide } from '../guides/tulip.js';
import { surface } from '../render/canvas.js';
import { drawStroke } from '../render/stroke.js';
import { $, all } from './dom.js';

const strokeRing = document.createElement('span'),
  ghost = surface(520, 520);
strokeRing.id = 'strokeRing';
ghost.id = 'ghostStroke';
for (const el of [strokeRing, ghost]) {
  el.hidden = true;
  el.setAttribute('aria-hidden', 'true');
}
paper.append(strokeRing);
view.append(ghost);
const helpToggles = all('[data-help]');
let strokeHelp = true,
  ghostFrame = 0,
  ghostTimer = 0;
try {
  strokeHelp = localStorage.getItem('petalStudio.strokeHelp') !== 'off';
} catch {}
for (const el of helpToggles) {
  el.checked = strokeHelp;
  el.onchange = () => {
    strokeHelp = el.checked;
    for (const other of helpToggles) other.checked = strokeHelp;
    try {
      localStorage.setItem('petalStudio.strokeHelp', strokeHelp ? 'on' : 'off');
    } catch {}
    clearGhost();
    showBrushHelp();
  };
}
function clearGhost() {
  cancelAnimationFrame(ghostFrame);
  clearTimeout(ghostTimer);
  ghost.hidden = true;
  ghost.style.opacity = '';
}
function demonstrate() {
  clearGhost();
  if (!strokeHelp || !studio.colors[studio.tool]) return;
  // Fit the example to the visible paper, including when zoomed or panned.
  const b = paper.getBoundingClientRect(),
    v = view.getBoundingClientRect();
  const x = Math.max(b.left, v.left),
    y = Math.max(b.top, v.top);
  const w = Math.min(b.right, v.right) - x,
    h = Math.min(b.bottom, v.bottom) - y;
  const size = Math.min(308, 0.87 * w, 0.87 * h);
  if (size < 60) return;
  Object.assign(ghost.style, {
    left: x - v.left + (w - size) / 2 + 'px',
    top: y - v.top + (h - size) / 2 + 'px',
    width: size + 'px',
    height: size + 'px',
  });
  ghost.hidden = false;
  const uprightCenter = studio.tool === 'center' && [8, redRose].includes(studio.profile);
  const angle =
    studio.tool === 'leaf'
      ? -0.97
      : studio.tool === 'center' && !uprightCenter
        ? -1.2
        : startAngle(studio.profile);
  const cup = studio.tool === 'brush' && ([8, 26, redRose].includes(studio.profile));
  const center = studio.tool === 'center' && !uprightCenter,
    length = cup || uprightCenter ? 265 : studio.tool === 'leaf' ? 244 : center ? 106 : 176;
  const start = [
    260,
    center
      ? 260
      : cup && studio.profile === 26
        ? 130
        : cup || uprightCenter
          ? 390
          : studio.tool === 'leaf'
            ? 350
            : 307,
  ];
  const point = (t) => [
    start[0] + Math.cos(angle) * length * t,
    start[1] + Math.sin(angle) * length * t,
  ];
  const o = {
    id: studio.tool === 'leaf' ? 30 : studio.profile,
    kind: studio.tool,
    species: studio.profile,
    seed: 632,
    variation: 32,
    color: studio.colors[studio.tool],
    size: 100,
    opacity: 100,
    mode: 2,
    angle,
    radius: length,
    points: [start, point(1)],
  };
  const sample = guideStroke(o, [], true, false);
  const pigment = surface(520, 520),
    pc = pigment.getContext('2d');
  drawStroke(pc, sample, 1, true);
  const c = ghost.getContext('2d'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let started;
  function display(now) {
    started ??= now;
    const ms = now - started,
      t = reduced ? 1 : easePetal((ms - 125) / 980);
    const end = point(t);
    c.clearRect(0, 0, 520, 520);
    c.save();
    // Reveal pigment along the demonstrated drag. A pale border keeps the
    // path legible over an existing painting, even for white flower brushes.
    c.save();
    c.translate(...start);
    c.rotate(angle);
    c.beginPath();
    if (center) c.arc(0, 0, length * t * 1.25, 0, TAU);
    else c.rect(-70, -250, 70 + length * t * 1.1, 500);
    c.clip();
    c.rotate(-angle);
    c.translate(-start[0], -start[1]);
    c.globalAlpha = 0.78;
    c.drawImage(pigment, 0, 0);
    c.restore();
    c.lineCap = c.lineJoin = 'round';
    for (const [ink, line] of [
      ['#fffcf4', 12],
      ['#244f40', 5],
    ]) {
      c.setLineDash([10, 14]);
      c.strokeStyle = ink;
      c.lineWidth = line;
      c.beginPath();
      c.moveTo(...start);
      c.lineTo(...point(1));
      c.stroke();
      c.setLineDash([]);
      if (t > 0.92) {
        c.save();
        c.translate(...point(1));
        c.rotate(angle);
        c.beginPath();
        c.moveTo(-24, -16);
        c.lineTo(0, 0);
        c.lineTo(-24, 16);
        c.stroke();
        c.restore();
      }
    }
    function dotAt(p, r, fill, border) {
      c.beginPath();
      c.arc(...p, r, 0, TAU);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = border;
      c.lineWidth = 5;
      c.stroke();
    }
    dotAt(start, 14, '#fffdf5', '#275841');
    if (!reduced && t < 0.97) dotAt(end, 10, '#275841', '#fffdf5');
    c.restore();
    ghost.style.opacity = String(reduced ? 1 : clamp((2430 - ms) / 410));
    if (reduced) ghostTimer = setTimeout(clearGhost, 2350);
    else if (ms < 2430) ghostFrame = requestAnimationFrame(display);
    else clearGhost();
  }
  ghostFrame = requestAnimationFrame(display);
}
function showBrushHelp() {
  strokeRing.hidden = true;
  const brush = !!studio.colors[studio.tool];
  $('#hint').style.visibility = brush && !strokeHelp ? 'hidden' : '';
  if (studio.tool === 'center' && studio.profile === redRose) {
    $('#hint').textContent = 'Tap or drag up for the bud · Switch to Petal to wrap it';
    return;
  }
  if (studio.tool === 'center' && studio.profile === 8) {
    $('#hint').textContent = $('#snap').checked
      ? 'Tap a tulip or drag from base to rim'
      : 'Drag from the base to the rim';
    return;
  }
  if (!brush || !strokeHelp || studio.tool !== 'brush') return;
  const snap = $('#snap').checked;
  const last = studio.items.findLast((p) => p.id === studio.profile && (p.tulip || p.bloom));
  const guide =
    snap && last
      ? studio.profile === 8
        ? tulipGuide(last, studio.items)
        : bloomGuide(last, studio.items)
      : null;
  const direction =
    studio.profile === 26
      ? 'down'
      : studio.profile === 19 || studio.profile === 24
        ? 'up and left'
        : 'up';
  let message = snap ? 'Draw ' + direction + ', then tap the ring' : 'Drag from base to tip';
  let ring = false;
  if (guide) {
    if (studio.profile === 8) {
      ring = !guide.front;
      message = guide.available.length
        ? 'Tap the ring for a side petal'
        : ring
          ? 'Tap for an optional front petal'
          : 'Draw a new tulip';
    } else if (guide.next >= 0) {
      ring = true;
      message = 'Tap the ring for petal ' + (guide.taken.size + 1) + ' of ' + guide.plan.length;
    } else if (!guide.center && centerRatio[studio.profile]) {
      ring = true;
      message = 'Tap the ring to add the center';
    } else message = 'Bloom complete · Draw another';
  }
  if (ring) {
    const [x, y] = last.points[0];
    strokeRing.style.left = (100 * x) / S + '%';
    strokeRing.style.top = (100 * y) / S + '%';
    strokeRing.hidden = false;
  }
  $('#hint').textContent = message;
}

export { clearGhost, demonstrate, helpToggles, showBrushHelp, strokeHelp };
