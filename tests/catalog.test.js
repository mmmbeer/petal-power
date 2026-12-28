import assert from 'node:assert/strict';
import test from 'node:test';
import { flowerIds, profiles, leafSpec, centerSpec } from '../src/catalog/species.js';
import { petalForms } from '../src/catalog/forms.js';
import { bloomPlans, centerRatio } from '../src/catalog/plans.js';

test('every selectable brush has a complete profile and a stable ID', () => {
  assert.equal(profiles[30][0], 'Leaf');
  assert.equal(profiles[8][0], 'Tulip');
  assert.equal(new Set(profiles.map(([name]) => name)).size, profiles.length);
  for (const id of flowerIds) {
    const [name] = profiles[id];
    assert.ok(leafSpec(id) && centerSpec(id) && petalForms[name], name);
    if (id !== 8) assert.ok(bloomPlans[name]?.length, name);
    assert.ok(Number.isFinite(centerRatio[id]), name);
  }
});
