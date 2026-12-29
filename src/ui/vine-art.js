export function selectionLeaf(stroke, surface, drawStroke, broad = false) {
  // A Magnolia leaf from the same brush used on the sheet. Draw the pigment
  // once at high resolution and unfold each copy around the base of its vein.
  const leaf = surface(480, broad ? 510 : 256);
  const mark = {
    ...stroke,
    kind: 'leaf',
    freehand: false,
    species: 13,
    id: 30,
    points: broad ? [[5, 301], [233, 255], [475, 209]] : [
      [5, 151],
      [233, 129],
      [475, 97],
    ],
    color: '#164730',
    variation: 8,
    seed: 681,
    size: broad ? 152 : 77,
    water: 28,
  };
  drawStroke(leaf.getContext('2d'), mark);
  return leaf;
}
export function toolNodes(all, surface) {
  return all('.branch [data-tool]').map((button) => {
    const blade = document.createElement('span');
    blade.className = 'blade';
    const highlight = surface(480, 256);
    highlight.className = 'selectionLeaf';
    highlight.setAttribute('aria-hidden', 'true');
    blade.append(...button.childNodes, highlight);
    button.append(blade);
    return {
      button,
      blade,
      highlight,
      growth: button.classList.contains('active') ? 1 : 0,
      selected: button.classList.contains('active'),
      hover: false,
      focus: false,
      pull: 0,
      kick: 0,
    };
  });
}
export function cacheLeaves(vine, stroke, surface, leafPaint) {
  // Cache the brush's actual leaves in local coordinates. During movement only
  // their attachment, angle and scale change. Never repaint the user's sheet.
  return vine.parts.map((g) => {
    const [x, y] = g.origin;
    const xs = g.edge.map((p) => p[0]),
      ys = g.edge.map((p) => p[1]);
    const l = Math.floor(Math.min(...xs)) - 4,
      t = Math.floor(Math.min(...ys)) - 4;
    const image = surface(Math.ceil(Math.max(...xs) - l) + 4, Math.ceil(Math.max(...ys) - t) + 4);
    const c = image.getContext('2d');
    c.translate(-l, -t);
    c.lineCap = c.lineJoin = 'round';
    leafPaint(c, stroke, g, false);
    return {
      image,
      length: Math.hypot(g.tip[0] - x, g.tip[1] - y),
      x: l - x,
      y: t - y,
      angle: Math.atan2(g.tip[1] - y, g.tip[0] - x),
      side: Math.sign(g.tip[0] - x),
    };
  });
}
