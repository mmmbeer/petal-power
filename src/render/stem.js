import { mix, randomSource } from '../core/math.js';
import { lead, loadedBrush, linePoints } from './marks.js';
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
    if (o.mode === 3) {
      loadedBrush(c, (t, v) => g.pt(t, .8*v), Math.min(15, g.len*.012), o.color, shadow, light, r, draft);
    }
    for (let j = 0; j < 6; j++) {
      const x = r() * 1.7 - 0.9;
      if ([1,6,7].includes(o.mode)) {
        const points = linePoints(g.pt, r()*.29, .65+r()*.35, x, .04, .09, 48);
        lead(c, points, j % 2 ? light : shadow, .46 + r()*.64, .61, r);
      } else band(x, x + 0.08, j % 2 ? light : shadow, 0.34);
    }
  }
  if (o.mode === 8 || o.mode === 4) {
    const ink = o.mode === 8 ? '#121821' : '#28212a';
    const size = Math.min(3.9,g.len*.005);
    for (const s of [-1,1]) shape(c,g.rim(s),ink,1,size);
  }
  if(o.mode===9 && o.graffiti!==0){
    const strength=(o.graffiti??100)/100;
    for(const side of [-1,1])
      shape(c,g.rim(side),'#160c2b',strength,Math.min(7,g.len*.009)*strength);
  }
  for (const blade of g.parts) leafPaint(c, o, blade, draft);
}

export { paintStem };
