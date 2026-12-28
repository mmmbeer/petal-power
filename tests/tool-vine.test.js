import assert from 'node:assert/strict';
import { paintStem } from '../src/render/stem.js';
import { brushVine } from '../src/studies/drawings.js';
import { animateVine } from '../src/ui/tool-vine.js';

function simulate(horizontal, reduced) {
  let time = 0,
    frame,
    mutate,
    change,
    painted = 0;
  const motion = { matches: reduced, addEventListener: (event, fn) => (change = fn) };
  const idle = () => {};
  const ctx = new Proxy(
    {
      createLinearGradient(...coords) {
        assert(coords.every(Number.isFinite));
        return { addColorStop: idle };
      },
      drawImage() {
        painted++;
      },
    },
    { get: (o, p) => o[p] || idle },
  );
  const buttons = Array.from({ length: 8 }, (_, i) => {
    const b = {
      selected: i === 0,
      childNodes: [],
      offsetWidth: 70,
      offsetHeight: 48,
      offsetLeft: horizontal ? 75 * i : 58,
      offsetTop: horizontal ? 0 : 60 * i,
      classList: { contains: () => b.selected },
      append: (el) => (b.inner = el),
      addEventListener: (evt, fn) => (b[evt] = fn),
    };
    return b;
  });
  const geom = {
    len: 500,
    origin: [200, 500],
    pt: (u) => [200, 500 - 500 * u],
    parts: [
      {
        origin: [200, 316],
        edge: [
          [180, 280],
          [200, 316],
        ],
        tip: [180, 280],
      },
    ],
    rim: (s) => [
      [200 + s, 500],
      [200 + s, 250],
      [200 + s, 0],
    ],
  };
  const env = {
    $: (q) =>
      q === '.branch'
        ? {
            clientWidth: horizontal ? 600 : 218,
            clientHeight: horizontal ? 80 : 480,
            addEventListener: idle,
          }
        : { getContext: () => ctx, style: {} },
    all: () => buttons,
    window: { devicePixelRatio: 1 },
    document: {
      createElement: () => ({
        style: {},
        append(...children) {
          this.highlight = children.at(-1);
        },
      }),
    },
    matchMedia: (q) => (q.includes('motion') ? motion : { matches: horizontal && q.includes('900px') }),
    requestAnimationFrame: (fn) => {
      assert(!frame);
      frame = fn;
      return 1;
    },
    performance: { now: () => time },
    MutationObserver: class {
      constructor(fn) {
        mutate = fn;
      }
      observe() {}
    },
    ResizeObserver: class {
      observe() {}
    },
    surface: (width, height) => ({
      width,
      height,
      getContext: () => ctx,
      setAttribute: idle,
      style: {},
    }),
    drawStroke: (c, o) => assert.equal(o.kind, 'leaf'),
    brushVine,
    petalGeometry: () => geom,
    leafPaint: idle,
    paintStem(c, o, g, draft) {
      assert(g.stalk.flat().every(Number.isFinite));
      assert(g.len > 0 && Number.isFinite(g.len));
      assert.deepEqual(g.pt(0, -1), g.stalk[0]);
      assert.deepEqual(g.pt(1, 1), g.stalk[g.stalk.length / 2]);
      // Run the real watercolor painter on both the growing vine and its twigs.
      paintStem(c, o, g, draft);
    },
    pi: Math.PI,
    clamp: (x, l = 0, h = 1) => Math.min(h, Math.max(l, x)),
    dist: () => 40,
    interpolate: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    easePetal: (t) => Math.min(1, Math.max(t, 0)),
  };
  Object.assign(globalThis, {
    window: env.window,
    document: env.document,
    matchMedia: env.matchMedia,
    requestAnimationFrame: env.requestAnimationFrame,
    performance: env.performance,
    MutationObserver: env.MutationObserver,
    ResizeObserver: env.ResizeObserver,
  });
  animateVine(env);
  function step() {
    const fn = frame;
    frame = null;
    time += 16;
    assert(fn);
    fn(time);
  }
  function settle() {
    for (let i = 0; frame && i < 90; i++) step();
    assert(!frame, 'no animation while idle');
  }
  step();
  const styles = buttons.map((b) => b.inner.style);
  if (!reduced) {
    for (let i = 0; i < 20; i++) step();
    const first = horizontal ? 0 : 7;
    assert.notEqual(styles[first].opacity, '0');
    assert.equal(styles[7 - first].opacity, '0');
  }
  settle();
  assert(painted);
  assert(styles.every((s) => !s.transform && !s.opacity));
  const size = (i) => Number(buttons[i].inner.highlight.style.opacity);
  assert.equal(size(0), 1);
  assert.equal(size(1), 0);
  buttons[2].pointerenter({ pointerType: 'mouse' });
  settle();
  assert.equal(!!styles[2].transform, !reduced);
  assert(size(2) > 0 && size(2) < 1);
  buttons[2].pointerleave();
  settle();
  assert.equal(size(2), 0);
  buttons[0].selected = false;
  buttons[1].selected = true;
  mutate();
  if (!reduced) {
    step();
    assert(styles[0].transform && styles[1].transform);
    assert(size(0) < 1 && size(0) > 0);
    assert(size(1) > 0 && size(1) < 1);
    buttons[1].selected = false;
    buttons[2].selected = true;
    mutate();
    settle();
    assert.equal(size(1), 0);
    assert.equal(size(2), 1);
    buttons[2].selected = false;
    buttons[1].selected = true;
    mutate();
    motion.matches = true;
    change();
  }
  settle();
  assert(styles.every((s) => !s.transform && !s.opacity));
  assert.equal(size(0), 0);
  assert.equal(size(1), 1);
  assert.equal(size(2), 0);
}
for (const horizontal of [false, true])
  for (const reduced of [false, true]) simulate(horizontal, reduced);
console.log('Passed stagger, hover, switch, reduced motion and idle checks on both axes');
