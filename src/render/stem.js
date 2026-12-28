import { mix, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { leafPaint } from './leaf.js';

function paintStem(c, o, g, draft) {
  const shadow = mix(o.color, '#132f35', 0.44),
    light = mix(o.color, '#eef2a1', 0.56);
  shape(c, g.stalk, shadow);
  function band(x, y, color, alpha) {
    shape(c, g.rim(x).concat(g.rim(y).reverse()), color, alpha);
  }
  band(-0.98, 0.65, o.color, 1);
  band(-0.76, -0.34, light, 0.76);
  if (!draft && o.mode !== 2) {
    const r = randomSource(o.variation ? o.seed : 632);
    for (let j = 0; j < 6; j++) {
      const x = r() * 1.7 - 0.9;
      band(x, x + 0.08, j % 2 ? light : shadow, 0.34);
    }
  }
  for (const blade of g.parts) leafPaint(c, o, blade, draft);
}

export { paintStem };
