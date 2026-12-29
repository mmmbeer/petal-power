import { fitNode, fitLeaves, twigRim, alignVine } from './vine-layout.js';
import { selectionLeaf, toolNodes, cacheLeaves } from './vine-art.js';
import { clamp, dist, interpolate, pi } from '../core/math.js';
import { easePetal } from '../geometry/petal.js';
import { stemFrame } from '../geometry/stem.js';
import { petalGeometry } from '../geometry/shape.js';
import { surface } from '../render/canvas.js';
import { leafPaint } from '../render/leaf.js';
import { paintStem } from '../render/stem.js';
import { drawStroke } from '../render/stroke.js';
import { brushVine } from '../studies/drawings.js';
import { $, all } from './dom.js';

function mountVine() {
  animateVine({
    $,
    all,
    surface,
    drawStroke,
    brushVine,
    petalGeometry,
    leafPaint,
    paintStem,
    shareLeaf: (image) => document.documentElement.style.setProperty('--painted-leaf', 'url(' + image.toDataURL() + ')'),
  });
}
function animateVine({ $, all, surface, drawStroke, brushVine, petalGeometry, leafPaint, paintStem, shareLeaf }) {
  const branch = $('.branch'),
    canvas = $('#toolVine'),
    ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const row = matchMedia('(max-width:900px) and (min-height:551px)');
  const short = matchMedia('(max-height:550px)');
  const stroke = {
      ...brushVine(),
      mode: 0,
    },
    vine = petalGeometry(stroke);
  const leaf = selectionLeaf(stroke, surface, drawStroke);
  shareLeaf?.(leaf);
  const broad = selectionLeaf(stroke, surface, drawStroke, true);
  const nodes = toolNodes(all, surface);
  const leaves = cacheLeaves(vine, stroke, surface, leafPaint);
  // Short climbing tendrils share the brush taper and only open in the
  // wider gaps on the outside of the vertical toolbar.
  const tendril = stemFrame({
    ...stroke, size: 30,
    points: [[0, 0], [-9, -14], [-23, -21], [-36, -18], [-41, -9],
      [-38, -1], [-30, 1], [-24, -4], [-25, -10], [-30, -12], [-33, -9]],
  });
  const left = vine.rim(-1),
    right = vine.rim(1);
  let foliage, horizontal,
    scaleX,
    scaleY,
    originX,
    originY,
    length,
    frame = 0,
    last = 0,
    start = null;
  let opening = !motion.matches;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function measure() {
    const w = branch.clientWidth,
      h = branch.clientHeight;
    if (!w || !h) return;
    horizontal = row.matches;
    const pad = 12,
      ratio = Math.min(2, window.devicePixelRatio || 1);
    // On phones the same stroke turns clockwise across the brush row.
    length = horizontal ? w - 4 : h * (short.matches ? 1 : 1.045);
    scaleY = length / (vine.origin[1] - vine.pt(1)[1]);
    scaleX = Math.min(scaleY, horizontal ? 0.072 : short.matches ? w * 0.0005 : w * 0.00102);
    originX = horizontal ? 2 : w * (short.matches ? 0.097 : 0.155);
    originY = horizontal ? -9 : length;
    const top = horizontal ? -34 : -pad;
    const width = horizontal ? w + 2 * pad : Math.ceil(w * 0.49) + 2 * pad,
      height = horizontal ? 64 : length + 2 * pad;
    Object.assign(canvas.style, {
      left: -pad + 'px',
      top: top + 'px',
      width: width + 'px',
      height: height + 'px',
    });
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, pad * ratio, -top * ratio);
    ctx.translate(originX, originY);
    if (horizontal) ctx.rotate(Math.PI / 2);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-vine.origin[0], -vine.origin[1]);
    for (const n of nodes) {
      const previous = n.upright;
      fitNode(n, horizontal, h, originX, originY, length);
      if (n.upright === previous) continue;
      const img = n.highlight;
      img.width = n.upright ? broad.height : leaf.width;
      img.height = n.upright ? broad.width : leaf.height;
      const c = img.getContext('2d');
      if (n.upright) {
        c.translate(broad.height, 0);
        c.rotate(Math.PI / 2);
      }
      c.drawImage(n.upright ? broad : leaf, 0, 0);
    }
    foliage = fitLeaves(leaves, nodes, horizontal, short.matches, w, length);
    alignVine(vine, nodes, foliage, scaleX, scaleY, length, originX, horizontal, short.matches);
    schedule();
  }

  // Pull at a single node, letting nearby leaves share a little of the motion.
  // The outer buttons stay fixed for both pointer targeting and measurement.
  function bend(u) {
    let delta = 0;
    for (const n of nodes) {
      const d = (u - n.u) * 7;
      if (Math.abs(d) < 2.6) delta += n.force * Math.exp(-d * d);
    }
    return (delta * Math.min(1, 8 * u)) / scaleX;
  }
  // Sample the visible margins after bending and growth. The main stalk
  // uses drawing units while each twig uses CSS pixels.
  function paintRibbon(inner, outer) {
    const last = inner.length - 1;
    if (!last) return;
    function pt(t, side = 0) {
      const u = t * last, i = Math.floor(u);
      const across = (j) => interpolate(inner[j], outer[j], (1 + side) / 2);
      return i === last ? across(last) : interpolate(across(i), across(i + 1), u - i);
    }
    const len = dist(pt(0), pt(1));
    if (len < 0.01) return;
    const stalk = inner.concat(outer.slice().reverse());
    paintStem(ctx, stroke, { pt, len, stalk, parts: [] }, true);
  }
  function stalk(progress) {
    const count = left.length - 1,
      inner = [],
      outer = [];
    for (let i = 0; i <= Math.ceil(count * progress); i++) {
      const u = Math.min(i / count, progress),
        j = Math.min(count - 1, Math.floor(count * u));
      const a = interpolate(left[j], left[j + 1], count * u - j);
      const b = interpolate(right[j], right[j + 1], count * u - j);
      const shift = bend(u);
      a[0] += shift;
      b[0] += shift;
      inner.push(a);
      outer.push(b);
    }
    paintRibbon(inner, outer);
  }
  function twig(n, f) {
    if (n.second || f <= 0) return;
    const [x, y] = vine.pt(n.u);
    const base = [(x + bend(n.u) - vine.origin[0]) * scaleX, (y - vine.origin[1]) * scaleY];
    const rim = twigRim(n, base, f);
    paintRibbon(rim(-1), rim(1));
  }
  function curl(u, size, age) {
    const growth = easePetal((age - u) / 0.26);
    if (!growth) return;
    const [x, y] = vine.pt(u);
    const scale = size * Math.min(1, length / 560, originX / 34);
    const rim = (side) => Array.from({ length: 41 }, (_, i) => tendril.pt(i / 40 * growth, side));
    ctx.save();
    ctx.translate((x + bend(u) - vine.origin[0]) * scaleX, (y - vine.origin[1]) * scaleY);
    ctx.scale(scale, scale);
    paintRibbon(rim(-1), rim(1));
    ctx.restore();
  }
  function unfurl(n, dt) {
    const target = n.selected ? 1 : n.hover || n.focus ? 0.5 : 0;
    const delta = target - n.growth;
    if (motion.matches || Math.abs(delta) < 0.002) n.growth = target;
    else n.growth += delta * (1 - Math.exp(-dt / (delta > 0 ? 92 : 72)));
    const k = n.growth;
    const spread = k ** 1.32;
    const style = n.highlight.style;
    style.transform =
      'rotate(' +
      (1 - k) * (n.upright ? -13 : -8) +
      'deg) scale(' +
      (n.upright ? [spread, k] : [k, spread]).join(',') +
      ')';
    style.opacity = String(Math.min(1, k * 0.7) + 0.3 * easePetal((k - 0.5) * 2));
    n.blade.style.color = !n.upright && k > 0.73 ? '#fffef0' : 'var(--ink)';
    n.blade.style.textShadow = !n.upright && k > 0.73 ? '0 1px 3px #0b3023,0 0 4px #143c27' : '';
    return k !== target;
  }
  function draw(now) {
    frame = 0;
    if (start === null) start = now;
    const dt = clamp(now - last, 1, 64);
    last = now;
    const age = opening ? (now - start) / 760 : 2;
    if (age >= 1.45) opening = false;
    let moving = opening;
    for (const n of nodes) {
      if (unfurl(n, dt)) moving = true;
      const target = motion.matches ? 0 : n.hover || n.focus ? 1 : 0;
      n.pull += (target - n.pull) * (1 - Math.exp(-dt / 82));
      if (Math.abs(n.pull - target) < 0.005) n.pull = target;
      const elapsed = Math.max(0, now - (n.when || 0));
      const kick =
        n.kick && elapsed < 480 && !motion.matches
          ? n.kick * Math.sin(elapsed * 0.018) * Math.exp(-elapsed / 145)
          : 0;
      n.force = (n.pull * 2.6 + kick) * (horizontal ? 0.56 : 1);
      if (n.pull !== target || (n.kick && elapsed < 480 && !motion.matches)) moving = true;
      const t = clamp((age - n.u - 0.045 - (n.second ? 0.09 : 0)) / 0.32);
      const open = 1 - (1 - t) ** 3;
      const stretch = 1 + 0.06 * Math.sin(t * Math.PI);
      const turn = (1 - open) * 19 - n.pull * 1.65 - kick * 0.47;
      const scale = horizontal ? [open * stretch, open] : [open, open * stretch];
      const transform = 'rotate(' + turn + 'deg) scale(' + scale.join(',') + ')';
      n.blade.style.transform = motion.matches || (t === 1 && !n.force) ? '' : transform;
      n.blade.style.opacity = t === 1 ? '' : String(clamp(t * 4));
    }
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    stalk(clamp(age));
    ctx.save();
    ctx.translate(...vine.origin);
    ctx.scale(1 / scaleX, 1 / scaleY);
    if (!horizontal && !short.matches) {
      curl(0.30, 1, age);
      curl(0.705, 0.72, age);
    }
    for (const n of nodes) twig(n, easePetal((age - n.u) / 0.15));
    ctx.restore();
    ctx.globalAlpha = 1;
    for (const leaf of foliage) {
      const u = leaf.u,
        t = clamp((age - u) / 0.29);
      if (!t) continue;
      const [x, y] = vine.pt(u),
        flex = bend(u);
      const spread = 1 - (1 - t) ** 3;
      ctx.save();
      ctx.translate(x + flex, y);
      ctx.scale(leaf.scale / scaleX, leaf.scale / scaleY);
      ctx.rotate(
        leaf.turn - leaf.side * (1 - spread) * 0.84 +
        (bend(u + 0.045) - flex) * scaleX * 0.025 + leaf.side * flex * scaleX * 0.04,
      );
      ctx.scale(spread * (1 + 0.08 * Math.sin(pi * t)), spread);
      ctx.drawImage(leaf.image, leaf.x, leaf.y);
      ctx.restore();
    }
    if (moving) schedule();
  }
  function finishOpening() {
    if (opening) {
      opening = false;
      schedule();
    }
  }
  const selection = new MutationObserver(() => {
    for (const n of nodes) {
      const selected = n.button.classList.contains('active');
      if (n.selected === selected) continue;
      n.selected = selected;
      if (motion.matches) {
        schedule();
        continue;
      }
      finishOpening();
      n.kick = selected ? 7 : -5;
      n.when = performance.now();
      schedule();
    }
  });
  for (const n of nodes) {
    const b = n.button;
    selection.observe(b, {
      attributes: true,
      attributeFilter: ['aria-pressed'],
    });
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') {
        n.hover = true;
        schedule();
      }
    });
    b.addEventListener('pointerleave', () => {
      n.hover = false;
      schedule();
    });
    b.addEventListener('focus', () => {
      n.focus = b.matches(':focus-visible');
      finishOpening();
      schedule();
    });
    b.addEventListener('blur', () => {
      n.focus = false;
      schedule();
    });
  }
  branch.addEventListener('pointerdown', finishOpening);
  motion.addEventListener('change', () => {
    opening = false;
    for (const n of nodes) {
      n.kick = 0;
      n.pull = 0;
    }
    schedule();
  });
  const observer = new ResizeObserver(measure);
  observer.observe(branch);
  for (const n of nodes) observer.observe(n.button);
  row.addEventListener?.('change', measure);
  measure();
}

export { animateVine, mountVine };
