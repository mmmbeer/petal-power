import { clamp, mix, pi, randomSource } from '../core/math.js';
import { shape } from './canvas.js';

// Pigment coordinates are independent of brush bristle counts, preview
// resolution and medium. Switching styles keeps every branch and spot in place.
function petalPigment(o, g) {
  const { pattern, pleats } = g.form;
  const rng = randomSource((o.variation ? o.seed : 632) ^ 0x5271);
  const jitter = () => ((rng() - 0.5) * o.variation) / 100;
  const guides = pattern === 'guides',
    chains = pattern === 'chains';
  const fan = pattern === 'fan' || guides || chains || pattern === 'spray';
  const count = guides ? 5 : fan ? 7 : pattern === 'wash' ? 3 : Math.max(3, pleats + 1);
  const veins = [],
    spots = [];
  for (let i = 0; i < count; i++) {
    const side = ((i - (count - 1) / 2) * 1.68) / (count - 1) + 0.1 * jitter();
    const finish = clamp(
      (guides ? 0.78 : fan ? 0.85 : 0.94) - Math.abs(side) * 0.21 + jitter() * 0.18,
      0.4,
      0.98,
    );
    const bow = 0.094 * jitter() - 0.065 * side;
    const path = (u) => [
      0.02 + (finish - 0.02) * u,
      side * (fan ? 0.24 + 0.76 * Math.sqrt(u) : 0.78 + 0.22 * u) + bow * Math.sin(pi * u),
    ];
    const points = Array.from(
      {
        length: 17,
      },
      (_, j) => path(j / 16),
    );
    veins.push({
      points,
      major: true,
    });
    if (fan)
      for (const sign of [-1, 1]) {
        const k = sign === 1 ? 9 : 6,
          from = k / 16;
        const branch = Array.from(
          {
            length: 9,
          },
          (_, j) => {
            const u = j / 8,
              [t, s] = path(from + u * 0.33);
            return [t, s + sign * 0.126 * u * (2 - u)];
          },
        );
        veins.push({
          points: branch,
          major: false,
        });
      }
    if (chains)
      for (let j = 0; j < 7; j++) {
        const [t, s] = path(0.19 + 0.092 * j + 0.085 * jitter());
        spots.push([t, s + 0.15 * jitter(), 0.7 + rng() * 0.5 - 0.052 * j]);
      }
  }
  // Keep spots close to the throat. Axial freckles flank a clear central
  // channel, while an azalea spray sits on one side of the blade.
  if (pattern === 'freckles' || pattern === 'spray') {
    const spray = pattern === 'spray';
    for (let j = 0; j < 94 && spots.length < (spray ? 34 : 44); j++) {
      const t = 0.19 + Math.sqrt(rng()) * 0.5;
      const s = spray ? 0.29 + (rng() - 0.5) * 1.02 : (rng() < 0.5 ? -1 : 1) * (0.13 + rng() * 0.66);
      const size = (0.46 + rng() * 0.85) * (1.32 - 0.78 * t);
      if (spots.every(([a, b]) => Math.abs(a - t) > 0.032 || Math.abs(b - s) > 0.087))
        spots.push([t, s, size]);
    }
  }
  return {
    veins,
    spots,
  };
}
function paintThroat(c, o, g, base, white) {
  const {
    pt,
    form: { reach, pattern, phase },
  } = g;
  if (!reach) return;
  const vector = o.mode === 2,
    steps = vector ? 3 : 10;
  if (o.tulip || o.bloom?.form === 'bell' || o.bloom?.form === 'standard') return;
  if (o.bloom?.form === 'face') {
    const blotch = [];
    for (let i = 0; i <= 52; i++) {
      const v = i / 26 - 1;
      const t = 0.052 + (0.46 + 0.16 * Math.abs(v) + 0.045 * Math.cos(v * 11)) * (1 - v * v) ** 0.58;
      blotch.push(pt(t, v * 0.82));
    }
    shape(c, blotch.concat([pt(0.01, 0)]), mix(o.color, '#210e32', 0.82), vector ? 0.96 : 0.81);
  }
  const narrow = pattern === 'beard',
    fade = pattern === 'wash' || pattern === 'rib';
  const wide = narrow ? 0.23 : pattern === 'guides' ? 0.79 : fade ? 0.98 : 0.86;
  for (let i = 0; i < steps; i++) {
    const f = i / steps,
      h = reach * (1 - 0.76 * f),
      points = [];
    for (let j = 0; j <= 44; j++) {
      const s = j / 22 - 1;
      let taper = Math.pow(Math.max(0, 1 - s * s), fade ? 0.64 : 0.42);
      if (vector && !narrow && pattern !== 'blotch') {
        const ridge = 0.5 + 0.5 * Math.cos(s * 12 + phase * 0.3);
        taper *= 0.81 + 0.19 * ridge ** 1.55;
      }
      if (pattern === 'guides') taper *= 0.89 + 0.16 * Math.cos(s * 7.8);
      if (pattern === 'blotch')
        taper *= 0.94 + 0.061 * Math.sin(s * 11 + phase) + 0.041 * Math.cos(s * 22);
      if (narrow) taper *= 0.93 + 0.065 * Math.sin(47 * s + phase);
      points.push(pt(h * taper, s * wide * (1 - 0.22 * f)));
    }
    shape(c, points, base, vector ? (fade ? 0.34 : 0.66) : fade ? 0.165 : 0.29);
  }
  if (narrow) {
    for (let j = 0; j < 29; j++) {
      const u = j / 29,
        t = 0.09 + reach * 0.76 * u;
      const side = 0.11 * Math.sin(phase + j * 2.4);
      const end = t + 0.025 + 0.018 * Math.sin(phase + 1.8 * j);
      shape(
        c,
        [pt(t, side * 0.62), pt(end, side - 0.025), pt(end + 0.011, side + 0.01), pt(end, side + 0.036)],
        j % 3 ? white : '#d88a25',
        0.84,
      );
    }
  }
}

export { paintThroat, petalPigment };
