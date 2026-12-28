import test from 'node:test';
import assert from 'node:assert/strict';
import { pigments } from '../src/render/palette.js';

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

test('Spray and glass preserve vivid shade colours across the opening bouquet', () => {
  for (const color of ['#fa6580', '#ff9967', '#8661ba', '#479581']) {
    const { shadow, deep, light } = pigments(color);
    const values = rgb(shadow);
    assert.ok(Math.max(...values) - Math.min(...values) > 90);
    assert.ok(Math.max(...rgb(deep)) < Math.min(...rgb(light)));
  }
});

test('Neutral and extreme custom colours give valid gradient stops', () => {
  for (const hex of ['#000000', '#ffffff', '#807f80', '#ff0000', '#00ff00', '#0000ff']) {
    for (const stop of Object.values(pigments(hex))) assert.match(stop, /^#[0-9a-f]{6}$/);
  }
});
