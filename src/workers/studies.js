import { paintStudyMarks } from '../studies/paint.js';

self.onmessage = ({ data }) => {
  const queue = paintStudyMarks(data, (packet) => {
    const { pixels, mark } = packet;
    self.postMessage(packet, mark ? [mark.pixels.data.buffer, mark.time.buffer] : [pixels.buffer]);
  });
  for (const step of queue) {
    /* Drain the same queue as the time-sliced fallback. */
  }
};
