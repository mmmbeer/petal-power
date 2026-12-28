import assert from 'node:assert/strict';
import test from 'node:test';
import { createTilePool } from '../src/editor/tile-pool.js';

function newJob() {
  const job = { tiles: [] };
  job.tiles.push({ job });
  return job;
}

test('discard outdated worker results and recover from worker failure', (t) => {
  const workers = [];
  const original = globalThis.Worker;
  t.after(() => {
    if (original) globalThis.Worker = original;
    else delete globalThis.Worker;
  });
  globalThis.Worker = class {
    constructor(url, options) {
      assert.equal(options.type, 'module');
      assert.ok(url.pathname.endsWith('/workers/finish.js'));
      workers.push(this);
    }
    postMessage(message) {
      this.message = message;
    }
    terminate() {
      this.stopped = true;
    }
  };
  let current = newJob(),
    restarts = 0;
  const results = [];
  const pool = createTilePool({
    current: () => current,
    collect: (tile, pixels) => results.push([tile.job, pixels]),
    sourceTile: () => ({ pixels: new Uint8ClampedArray([1, 2, 3, 255]), mode: 2 }),
    schedule: () => {},
    restart: () => {
      restarts++;
      current = newJob();
    },
  });
  pool.dispatch();
  current = newJob();
  workers[0].onmessage({ data: 'stale' });
  assert.deepEqual(results, []);
  workers[0].onmessage({ data: 'fresh' });
  assert.deepEqual(results, [[current, 'fresh']]);
  workers[0].onerror({ preventDefault() {} });
  assert.equal(restarts, 1);
  assert.ok(workers[0].stopped);
  pool.dispatch();
  assert.deepEqual(results[1], [current, new Uint8ClampedArray([1, 2, 3, 255])]);
});
