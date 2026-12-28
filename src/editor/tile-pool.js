import { Media } from '../media/finish.js';

// A worker may return a tile after undo or a style change has replaced its job.
export function createTilePool({ current, collect, sourceTile, schedule, restart }) {
  const workers = [];
  let parallel = typeof Worker !== 'undefined';
  function workerSlot() {
    const slot = {
      worker: new Worker(new URL('../workers/finish.js', import.meta.url), {
        type: 'module',
      }),
      task: null,
    };
    slot.worker.onmessage = ({ data }) => {
      const task = slot.task;
      slot.task = null;
      if (task.job === current()) collect(task, data);
      dispatch();
    };
    slot.worker.onerror = (e) => {
      e.preventDefault();
      fallback();
    };
    return slot;
  }
  function fallback() {
    parallel = false;
    for (const slot of workers) slot.worker.terminate();
    workers.length = 0;
    if (current()) restart();
  }
  function dispatch() {
    const job = current();
    if (!job?.tiles.length) return;
    if (!parallel) {
      const t = job.tiles.pop();
      collect(t, Media.finish(sourceTile(t)));
      if (current()) schedule();
      return;
    }
    try {
      const count = navigator.hardwareConcurrency >= 6 ? 3 : 2;
      for (let i = 0; i < count && job.tiles.length; i++) {
        const slot = workers[i] ?? (workers[i] = workerSlot());
        if (slot.task) continue;
        slot.task = job.tiles.pop();
        const input = sourceTile(slot.task);
        slot.worker.postMessage(input, [input.pixels.buffer]);
      }
    } catch {
      fallback();
    }
  }
  return { dispatch, tileSize: () => (parallel ? 288 : 128) };
}
