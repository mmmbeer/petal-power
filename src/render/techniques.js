import { hatchSurface, dryEdge, nibScale } from './dry-media.js';
import { clamp, mix, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { lead, linePoints, sweepMark } from './marks.js';

import { woodcut } from './woodcut.js';
import { glassPanes } from './glass.js';
import { graffiti, underpaint } from './graffiti.js';
import { aerosol } from './aerosol.js';
import { throats } from '../catalog/species.js';
import { coil } from './rose.js';

// A broad chisel nib leaves darker overlaps and a short stop at the end.
function marker(c, { pt, color, len, w }, r, bleed = 100) {
  const count = clamp(Math.round(len * w / 12), 5, 24);
  const ink = mix(color, '#30132e', .42);
  for (let i = 0; i < count; i++) {
    const s = i * 2 / count - 1, bow = -.14 * s;
    const stop = .87 + .13 * r();
    const pass = (u, a, b) => linePoints(pt, a, b, s + u / count, 0, bow);
    shape(c, pass(0, .02, stop).concat(pass(2.45, stop - .025, .01)),
      i % 4 === 1 ? '#fff5da' : ink, .16 + .16 * r());
    shape(c, pass(0, .08, stop).concat(pass(.23, stop, .08)), ink, .21);
    // A slow chisel turn leaves a wetter heel where the nib lifts.
    shape(c, pass(0, stop-.056, stop).concat(pass(2.4, stop-.025, stop-.071)), ink, (.12 + .09*r()) * bleed / 100);
  }
}

function sketch(c, g, r, o, draft) {
  const graphite = o.mode === 7;
  const width = graphite ? 1 : nibScale(o);
  const { pt, len, w, edge } = g;
  hatchSurface(c, g, Math.floor(r()*4294967296), o.mode, draft, o.hatch, width);
  // Leave a strip of paper between the two rims of narrow stems.
  const count = clamp(Math.round(len * w * (graphite ? .72 : .23)), g.shaft ? 2 : 12, draft ? 18 : 125);
  const shade = graphite ? '#3e3a3a' : '#151621';
  for (let i = 0; i < count; i++) {
    const u = (i + r() * .5) * 2 / count - 1;
    const start = r() * .085;
    const end = .13 + .43 * u * u + .24 * r();
    const arc = linePoints(pt, start, end, u, -.06 * u, .09 * u);
    if (graphite) lead(c, arc, shade, .7 + r(), .22 + .24 * r(), r);
    else sweepMark(c, arc, clamp(len * .0022, .48, 1.25) * width, shade, .86, 6);
    if (i % 2 === 0) {
      const top = linePoints(pt, .985, .68 + .25 * r(), u, .05, -.07);
      lead(c, top, shade, .52, graphite ? .4 : .72, r);
    }
  }
  if (graphite) dryEdge(c, edge, shade, len, r);
  else {
    const rim = clamp(len * .007, 1.3, 3.5);
    shape(c, edge, shade, .96, (g.shaft ? Math.min(rim, len * w * .32) : rim) * width);
  }
}

export function technique(c, o, g, draft) {
  const r = randomSource((g.detailSeed ?? o.seed) ^ 0xdfe7);
  c.save();
  if (o.mode === 9) underpaint(c,o,g,draft);
  c.beginPath();
  c.moveTo(...g.edge[0]);
  for (const p of g.edge) c.lineTo(...p);
  c.closePath();
  c.clip();
  const throat = o.tulip || g.rose ? mix(g.color,'#530d32',.58) : throats[g.mark] || g.color;
  switch (o.mode) {
    case 4: woodcut(c, o, g, r, draft, throat); break;
    case 5: marker(c, g, r, o.bleed); break;
    case 6:
    case 7: sketch(c, g, r, o, draft); break;
    case 8: glassPanes(c, o, g, r, throat); break;
    case 9:
      aerosol(c, o, g, r, draft, throat);
      graffiti(c,o,g,draft);
      break;
  }
  if (g.rose && !g.rose.side && usesOwnFill(o.mode)) coil(c,o,g.project,g.len);
  c.restore();
}

export const usesOwnFill = mode => mode === 4 || mode === 8 || mode === 9;
