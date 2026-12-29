import { choose } from '../editor/choose.js';
import { editSelected } from '../editor/commands.js';
import { studio } from '../editor/state.js';
import { $, all } from './dom.js';
for (const b of all('[data-delete]')) b.onclick = () => editSelected('delete');
for (const b of all('[data-deselect]'))
  b.onclick = () => {
    if (!studio.active && !studio.layerDrag) choose(-1);
  };
$('#smoothStem').onclick = () => editSelected('smooth');
