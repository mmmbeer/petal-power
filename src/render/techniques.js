import { clamp, mix, randomSource } from '../core/math.js';
import { shape } from './canvas.js';
import { lead, linePoints, sweepMark } from './marks.js';

// Run the cuts along the curved surface. A widening gouge lifts a taper
// of paper out of the solid block. Leave narrow ridges between passes.
function carve(c, { pt, len, w }, r, draft) {
  const count = clamp(Math.round(len * w / 9), 7, draft ? 12 : 38);
  for (let i = 0; i < count; i++) {
    const u = 2 * (i + r() * .35) / count - .94;
    const start = .04 + r() * .33;
    const end = .63 + r() * .36;
    const path = linePoints(pt, start, end, u, -.08 * u, -.13 * u);
    const size = clamp(len * w / count * (.13 + r() * .22), .6, 4);
    sweepMark(c, path.reverse(), size, i % 4 ? '#fff6dd' : '#1d1720', .97, 4);
    if (!draft && i % 2) sweepMark(c, linePoints(pt, .97, end, u + .03), size * .42, '#fff6dd', .96, 4);
  }
}

// A broad chisel nib leaves darker overlaps and a short stop at the end.
function marker(c, { pt, color, len, w }, r) {
  const count = clamp(Math.round(len * w / 12), 5, 24);
  const ink = mix(color, '#30132e', .42);
  for (let i = 0; i < count; i++) {
    const s = i * 2 / count - 1, bow = -.14 * s;
    const stop = .87 + .13 * r();
    const pass = (u, a, b) => linePoints(pt, a, b, s + u / count, 0, bow);
    shape(c, pass(0, .02, stop).concat(pass(2.45, stop - .025, .01)),
      i % 4 === 1 ? '#fff5da' : ink, .16 + .16 * r());
    shape(c, pass(0, .08, stop).concat(pass(.23, stop, .08)), ink, .21);
  }
}

function sketch(c, { pt, len, w, edge }, r, graphite, draft) {
  const count = clamp(Math.round(len * w * (graphite ? .72 : .31)), 12, draft ? 18 : 125);
  const shade = graphite ? '#3e3a3a' : '#151621';
  for (let i = 0; i < count; i++) {
    const u = (i + r() * .5) * 2 / count - 1;
    const start = r() * .085;
    const end = .17 + .47 * u * u + .21 * r();
    const arc = linePoints(pt, start, end, u, -.06 * u, .09 * u);
    if (graphite) lead(c, arc, shade, .7 + r(), .22 + .24 * r(), r);
    else sweepMark(c, arc, clamp(len * .0028, .68, 1.4), shade, .94, 6);
    if (i % 2 === 0) {
      const top = linePoints(pt, .985, .68 + .25 * r(), u, .05, -.07);
      lead(c, top, shade, .52, graphite ? .4 : .72, r);
    }
  }
  shape(c, edge, shade, graphite ? .65 : .96, clamp(len * .007, 1.3, 3.5));
}

function glaze(c, { pt, edge, color, len, w, rose, mark }, r) {
  const lead = '#201f29';
  const width = clamp(len * .019, 2.5, 7.5);
  const seam = (path, size) => {
    shape(c, path, lead, 1, size);
    shape(c, path, '#958e82', .58, size * .16);
  };
  const veins = mark === 'leaf' ? [0] : rose || len * w < 55 ? [] : [-.48, .38];
  for (const u of veins) {
    const path = linePoints(pt, 0, 1, u, -.14, .18 + r() * .19, 40);
    shape(c, path.concat(linePoints(pt, 1, 0, 1)), u < 0 ? color : '#441537', .23);
    seam(path, width * .68);
  }
  if (len > 125 && !rose) {
    const t = .43 + r() * .24;
    const path = Array.from({length:33}, (_, i) => pt(t - .13 * Math.sin(i * Math.PI / 32), i / 16 - 1));
    shape(c, path.concat(linePoints(pt, t, 1, 1), linePoints(pt, 1, t, -1)), '#fffba8', .18);
    seam(path, width * .7);
  }
  seam(edge, width * 1.7);
}

export function technique(c, o, g, draft) {
  const r = randomSource((g.detailSeed ?? o.seed) ^ 0xdfe7);
  c.save();
  c.beginPath();
  c.moveTo(...g.edge[0]);
  for (const p of g.edge) c.lineTo(...p);
  c.closePath();
  c.clip();
  switch (o.mode) {
    case 4: carve(c, g, r, draft); break;
    case 5: marker(c, g, r); break;
    case 6:
    case 7: sketch(c, g, r, o.mode === 7, draft); break;
    case 8: glaze(c, g, r); break;
    case 9: {
      // Broad, overlapping passes build a soft highlight under the atomized paint.
      for (let j = 1; j <= 9; j++) {
        const u = j * .054;
        shape(c, linePoints(g.pt, .03, .98, -.35 - u, .24, -.1)
          .concat(linePoints(g.pt, .98, .03, -.11 + u, -.24, -.1)), '#fffce7', .067);
      }
    }
  }
  c.restore();
}
