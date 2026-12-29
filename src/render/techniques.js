import { paintCraft } from './craft/index.js';
import { woodOutline } from './wood-key.js';
import { hatchSurface, dryEdge, nibScale } from './dry-media.js';
import { clamp, mix, randomSource } from '../core/math.js';
import { penRibbon } from './ink-contour.js';
import { shape } from './canvas.js';
import { lead, linePoints, sweepMark } from './marks.js';

import { woodcut } from './woodcut.js';
import { glassPanes } from './glass.js';
import { graffiti, underpaint } from './graffiti.js';
import { aerosol } from './aerosol.js';
import { throats } from '../catalog/species.js';
import { coil } from './rose.js';
import { marker } from './marker.js';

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
}

export function technique(c, o, g, draft) {
  const seed = (o.mode === 4 || o.mode >= 10) && !o.variation ? 632 : o.seed;
  const r = randomSource((g.detailSeed ?? seed) ^ 0xdfe7);
  if (o.mode >= 10) {
    paintCraft(c, o, g, r, draft);
    if (g.rose && !g.rose.side) coil(c, o, g.project, g.len);
    return;
  }
  c.save();
  if (o.mode === 9) underpaint(c,o,g,draft);
  // Marker ink clips to its own smoothed boundary.
  if (o.mode !== 5) {
    c.beginPath();
    c.moveTo(...g.edge[0]);
    for (const p of g.edge) c.lineTo(...p);
    c.closePath();
    c.clip();
  }
  const throat = o.tulip || g.rose ? mix(g.color,'#530d32',.58) : throats[g.mark] || g.color;
  switch (o.mode) {
    case 4: woodcut(c, o, g, r, draft, throat); break;
    case 5: marker(c, o, g, r, throat); break;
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
  if (o.mode === 4) woodOutline(c, o, g, seed);
  // Straddle the boundary after lifting the hatch clip so fine lines
  // retain both sides of the nib, including at the petal tip.
  if (o.mode === 6) {
    const rim = clamp(g.len * .007, 1.25, 3.5);
    const weight = (g.shaft ? Math.min(rim, g.len * g.w * .24) : rim) * nibScale(o);
    const seed = g.detailSeed ?? (o.variation ? o.seed : 632);
    shape(c, penRibbon(g.edge, weight, seed), '#151621', .98);
  }
}

export const usesOwnFill = mode => mode === 4 || mode === 5 || mode === 8 || mode >= 9;
