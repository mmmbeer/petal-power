import { randomSource } from '../core/math.js';
import { surface } from './canvas.js';

// The background paper uses different frequencies of seeded, tileable value noise.
function texture() {
  let n = 512,
    surf = surface(n, n),
    ctx = surf.getContext('2d', {
      willReadFrequently: true,
    }),
    im = ctx.createImageData(n, n),
    r = randomSource(529),
    field = new Float32Array(n * n);
  for (let size of [4, 8, 16, 32, 64, 128, 256, 512]) {
    let f = Float32Array.from(
      {
        length: size * size,
      },
      () => r() - 0.5,
    );
    let strength = size > 128 ? 1.1 : 0.16;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let u = (x * size) / n,
          v = (y * size) / n,
          i = u | 0,
          j = v | 0,
          a = (i + 1) % size,
          b = (j + 1) % size;
        u -= i;
        v -= j;
        field[y * n + x] +=
          strength *
          ((f[j * size + i] * (1 - u) + f[j * size + a] * u) * (1 - v) +
            (f[b * size + i] * (1 - u) + f[b * size + a] * u) * v);
      }
  }
  for (let i = 0; i < n * n; i++) {
    let t = field[i],
      k = i * 4;
    im.data[k] = 255 + t * 9;
    im.data[k + 1] = 253 + t * 10;
    im.data[k + 2] = 248 + t * 11;
    im.data[k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return surf;
}
const paperTexture = typeof document === 'undefined' ? null : texture();
function tile(ctx, img) {
  ctx.fillStyle = ctx.createPattern(img, 'repeat');
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export { paperTexture, tile };
