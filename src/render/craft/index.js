import { embroidery } from './embroidery.js';
import { cutPaper } from './paper.js';
import { quill } from './quilling.js';
import { pressed } from './pressed.js';
import { batik } from './batik.js';
import { gouache } from './gouache.js';
import { mosaic } from '../mosaic/blade.js';

const painters = [embroidery, cutPaper, pressed, quill, batik, gouache, mosaic];

export function paintCraft(c,o,g,r,draft) {
  c.save();
  painters[o.mode-10](c,o,g,r,draft);
  c.restore();
}
