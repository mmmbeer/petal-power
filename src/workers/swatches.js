import { swatch } from '../render/swatch.js';

self.onmessage = ({ data }) => {
  for (const i of data) {
    const image = swatch(i);
    self.postMessage({ i, image }, [image.data.buffer]);
  }
};
