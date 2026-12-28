import { Media } from '../media/finish.js';

self.onmessage = ({ data }) => {
  const result = Media.finish(data);
  self.postMessage(result, [result.buffer]);
};
