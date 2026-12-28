import { ctx } from '../editor/canvases.js';
import { storeDrawing } from '../editor/storage.js';
import { $ } from './dom.js';

function projectSize() {
  let c = ctx;
  c.font = getComputedStyle($('#project')).font || '500 14px Arial';
  $('#project').style.width = c.measureText($('#project').value).width + 14 + 'px';
}
$('#project').oninput = projectSize;
$('#project').onblur = () => {
  $('#project').value = $('#project').value.trim() || 'Untitled garden';
  projectSize();
  storeDrawing();
};
$('#project').onkeydown = (e) => {
  if (e.key === 'Enter') e.target.blur();
};

export { projectSize };
