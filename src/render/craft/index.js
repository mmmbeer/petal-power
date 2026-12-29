import { embroidery } from './embroidery.js';
import { cutPaper, quill } from './paper.js';
import { pressed } from './pressed.js';
import { batik } from './batik.js';
import { gouache } from './gouache.js';

const painters = [embroidery, cutPaper, pressed, quill, batik, gouache];

export function paintCraft(c,o,g,r,draft) {
  c.save();
  painters[o.mode-10](c,o,g,r,draft);
  c.restore();
}
