import { clamp, interpolate } from '../core/math.js';

// Layout in CSS pixels along the vine. Positive cross-axis distances always
// point toward the tools, even when the stalk turns across the narrow layout.
export function fitNode(node, horizontal, height, originX, originY, length) {
  const b = node.button, w = b.offsetWidth, h = b.offsetHeight;
  node.second = horizontal && b.offsetTop > height * 0.45;
  node.upright = horizontal && !node.second;
  const upright = node.upright;
  const width = upright ? Math.min(w * 0.79, h * 0.78, 46) : w * 1.08;
  const depth = upright ? width * 0.92 : Math.min(h * 1.22, width * 0.52);
  const left = upright ? (w - width) / 2 : -0.046 * w;
  const top = upright ? (h - 23 - depth) / 2 : (h - depth) / 2;
  Object.assign(node.highlight.style, {
    width: width + 'px', height: depth + 'px', left: left + 'px', top: top + 'px',
    transformOrigin: upright ? '41% 1%' : '1% 59%',
  });
  const along = horizontal ? b.offsetLeft - originX : originY - b.offsetTop;
  const cross = horizontal ? b.offsetTop - originY : b.offsetLeft - originX;
  const root = upright ? left + width * 0.41 : top + depth * 0.59;
  node.join = upright ? [cross + top + 1, -along - root] : [cross + left + 2, root - along];
  node.tip = upright ? [cross + h * 0.1, -along - w * 0.5] : [cross + w * 0.085, h * 0.54 - along];
  const offset = upright ? Math.min(w * 0.2, 14) : Math.min(h * 0.24, 15);
  node.u = clamp((-node.join[1] - offset) / length, 0.012, 0.97);
}

// Leave the tool side of the vine clear. Give each twig a companion leaf on
// its opposite side, sized uniformly from the actual spacing at this width.
export function fitLeaves(leaves, nodes, horizontal, short, width, length) {
  const row = nodes.filter((n) => !n.second).sort((a, b) => a.u - b.u);
  const outer = leaves.filter((l) => l.side < 0);
  if (!outer.length || !row.length) return [];
  const tip = leaves.at(-1);
  const tipSize = Math.min((1 - row.at(-1).u) * length * 0.49, horizontal ? 23 : short ? 12 : 35);
  const tipRoot = 1 - tipSize / length;
  const placed = row.map((n, i) => {
    const leaf = outer[i % outer.length];
    const span = ((row[i + 1]?.u ?? tipRoot) - n.u) * length;
    const size = Math.min(span * 0.76, horizontal ? 19 : width * (short ? 0.105 : 0.156));
    return { ...leaf, u: n.u, scale: size / leaf.length };
  });
  placed.push({ ...tip, u: tipRoot, scale: tipSize / tip.length });
  return placed;
}

// A tapered quadratic joins the moving stalk to the base of the opening leaf.
export function twigRim(node, base, progress) {
  const tip = interpolate(node.tip, node.join, node.growth);
  const mid = interpolate(base, tip, 0.5);
  mid[1] -= Math.min(9, Math.abs(tip[0] - base[0]) * 0.27);
  return (side) => Array.from({ length: 17 }, (_, i) => {
    const t = (i / 16) * progress;
    const a = interpolate(base, mid, t), b = interpolate(mid, tip, t);
    const [x, y] = interpolate(a, b, t);
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = (side * (1.04 - 0.58 * t)) / (Math.hypot(dx, dy) || 1);
    return [x - dy * k, y + dx * k];
  });
}

// Layout positions are heights, while the freehand brush samples arc length.
// The toolbar path always climbs, so each twig has a unique attachment.
export function alignVine(vine, nodes, foliage, sx, sy, length, origin, horizontal, short) {
  function position(fraction) {
    const y = vine.origin[1] - fraction * length / sy;
    let low = 0, high = 1;
    for (let i = 0; i < 15; i++) {
      const mid = (low + high) / 2;
      if (vine.pt(mid)[1] > y) low = mid;
      else high = mid;
    }
    return (low + high) / 2;
  }
  for (const node of nodes) node.u = position(node.u);
  for (const [i, leaf] of foliage.entries()) {
    const end = i === foliage.length - 1;
    leaf.u = position(leaf.u);
    const [x, y] = vine.pt(leaf.u);
    const [tx, ty] = vine.pt(Math.min(1, leaf.u + (end ? 1 : 0.025)));
    const dx = (tx - x) * sx, dy = (ty - y) * sy;
    const tilt = Math.atan2(dx, -dy);
    if (end) {
      leaf.turn = Math.atan2(dy, dx) - leaf.angle;
      leaf.scale = Math.hypot(dx, dy) / leaf.length;
    } else {
      // Fan away from each bend, retaining clearance at the outer screen edge.
      const room = horizontal ? 23 : origin + (x - vine.origin[0]) * sx + (short ? 2 : 6);
      const fan = clamp(0.94 + 0.14 * Math.sin(3.8 * i) - tilt * 0.66, 0.59, 1.35);
      leaf.turn = -Math.PI / 2 - fan - leaf.angle;
      leaf.scale = Math.min(leaf.scale * (0.89 + 0.11 * Math.cos(4.2 * i)),
        room / (leaf.length * (Math.sin(fan) + 0.12)));
    }
  }
}
