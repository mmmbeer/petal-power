import { redRose } from '../catalog/rose.js';
import { clamp, dist, randomSource } from '../core/math.js';

// Spacing and height are in paper units. A separate seed keeps an edit to
// the silhouette from rerolling the stalk or the leaves of a vine.
function texture(species, width) {
  if (species === redRose || species === 1)
    return { gap: clamp(width * 13, 48, 105), reach: 2.9, root: .65, hook: .86 };
  if (species === 4) return { gap: 26, reach: .84, root: .54, hook: .18 }; // Lotus
  if (species === 5) return { gap: 9, reach: 1.32, root: .12, hook: 0 }; // Poppy
  if (species === 12) return { gap: 8, reach: .78, root: .19, hook: -.34 }; // Sunflower
}

// Insert the two curved flanks into the actual outline. All media, hit
// testing, selection, shadow bounds and SVG export use this same path.
export function stemOutline(o, { pt, len, tangent, steps, width, rim }) {
  const style = o.kind === 'stem' && texture(o.species ?? o.id, width);
  if (!style || len < 38) return rim(-1).concat(rim(1).reverse());
  const { gap, reach, root, hook } = style;
  const rand = randomSource((o.variation ? o.seed : 632) ^ 0x73b194);
  const sides = [[], []];
  let side = rand() < .5 ? 0 : 1;
  const inset = Math.min(len * .2, gap * .55);
  for (let d = inset + gap * rand() * .36; d < len - inset; d += gap * (.73 + .56 * rand())) {
    const t = d / len;
    const radius = dist(pt(t), pt(t, 1));
    const h = Math.min(gap * .31, len * .096, radius * reach * (.89 + .45 * rand()));
    const half = h * root / len;
    const back = hook + (rand() - .5) * .35;
    sides[side].push({ t, half, h, back });
    if (rand() < .84) side = 1 - side;
  }

  function outline(sign, marks) {
    const edge = [];
    let i = 0;
    for (const { t, half, h, back } of marks) {
      const start = t - half, end = t + half;
      while (i / steps < start) edge.push(pt(i++ / steps, sign));
      const [x, y] = pt(t, sign), [u, v] = tangent(t);
      const local = (along, out) => [
        x + h * (along * u - sign * out * v),
        y + h * (along * v + sign * out * u),
      ];
      const tip = local(-back, 1);
      const a = pt(start, sign), b = pt(end, sign);
      edge.push(a);
      if (root > .5) {
        // The concave underside turns toward the base. The upper flank
        // sweeps out of a broad foot and meets it at a sharp point.
        curve(edge, a, local(.04, .14), tip);
        curve(edge, tip, local(root * .55, .48), b);
      } else edge.push(tip, b);
      i = Math.floor(end * steps) + 1;
    }
    for (; i <= steps; i++) edge.push(pt(i / steps, sign));
    return edge;
  }
  return outline(-1, sides[0]).concat(outline(1, sides[1]).reverse());
}

function curve(edge, a, control, b) {
  for (let i = 1; i <= 5; i++) {
    const t = i / 5, s = 1 - t;
    edge.push(a.map((x, k) => s * s * x + 2 * t * s * control[k] + t * t * b[k]));
  }
}
