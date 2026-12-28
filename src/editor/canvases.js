import { surface } from '../render/canvas.js';
import { paperTexture } from '../render/paper.js';
import { $ } from '../ui/dom.js';

const S = 1800,
  art = $('#art'),
  ctx = art.getContext('2d', {
    willReadFrequently: true,
  }),
  back = surface(S, S),
  bc = back.getContext('2d', {
    willReadFrequently: true,
  }),
  view = $('#viewport'),
  paper = $('#paper'),
  cursor = $('#cursor');
const draft = $('#draft'),
  dc = draft.getContext('2d', {
    willReadFrequently: true,
  });
dc.scale(draft.width / S, draft.height / S);
// Keep released strokes visible until the full-resolution result is ready.
const pending = surface(draft.width, draft.height),
  pendingInk = pending.getContext('2d');
pending.id = 'pending';
pending.setAttribute('aria-hidden', 'true');
draft.before(pending);
pendingInk.scale(pending.width / S, pending.height / S);
paper.style.backgroundImage = 'url(' + paperTexture.toDataURL() + ')';
pending.addEventListener('contextrestored', () => pendingInk.setTransform(0.5, 0, 0, 0.5, 0, 0));
draft.addEventListener('contextrestored', () => dc.setTransform(0.5, 0, 0, 0.5, 0, 0));

export { S, art, back, bc, ctx, cursor, dc, draft, paper, pendingInk, view };
