import { profiles } from '../catalog/species.js';
import { cursor, view } from '../editor/canvases.js';
import { commitSlider } from '../editor/slider-session.js';
import { studio } from '../editor/state.js';
import { toolCursor } from './cursor.js';
import { $, all, pressed } from './dom.js';
import { clearGhost, demonstrate, showBrushHelp } from './help.js';
import { refreshEditor } from './inspector.js';
import { partNames } from './labels.js';
import { showPart } from './library.js';
import { palette } from './palette.js';
import { closePanels, compact, togglePanel } from './panels.js';

$('#done').onclick = () => {
  setTool(studio.part);
  closePanels();
};
$('#sources').onclick = () => $('#references').showModal();
$('#dismiss').onclick = () => $('#references').close();
$('#snap').addEventListener('change', () => {
  if (studio.tool === 'stem' || studio.tool === 'leaf') setTool(studio.tool);
  else {
    clearGhost();
    showBrushHelp();
  }
});
function setTool(t) {
  clearGhost();
  if (studio.active) return;
  commitSlider();
  studio.hover = null;
  const changed = t !== studio.tool;
  if (changed) {
    if (!$('#library').classList.contains('open')) closePanels();
    $('#settings').scrollTop = 0;
  }
  if (studio.colors[t]) showPart(t);
  const name = profiles[studio.profile][0];
  const label = partNames[studio.part];
  $('#brushTitle').textContent = label[0].toUpperCase() + label.slice(1) + ' brush';
  $('#profileName').textContent = name;
  $('#quickName').textContent = name + ' ' + label;
  $('#species').title = 'Choose a ' + label + ' brush style';
  $('#size').parentNode.firstChild.textContent = studio.part === 'center' ? 'Size ' : 'Width ';
  studio.tool = t;
  all('[data-tool]').forEach((b) => pressed(b, t === b.dataset.tool, 'active'));
  $('#hint').textContent = {
    select: 'Select a part to edit',
    brush: 'Drag from base to tip to paint a petal',
    leaf: $('#snap').checked ? 'Tap near a stem or vine, or drag out to attach a leaf' : 'Drag from base to tip to paint a leaf',
    stem: $('#snap').checked ? 'Drag toward a flower or start on a stem to branch' : 'Drag a broad curve from base to tip',
    vine: 'Keep dragging to grow the vine around bends and loops',
    center: 'Tap to place or drag to size the center',
    eraser: 'Click or drag to erase individual strokes',
    hand: 'Drag to move the canvas',
  }[studio.tool];
  view.style.cursor = toolCursor();
  cursor.style.display = 'none';
  palette(setTool);
  refreshEditor();
  showBrushHelp();
  if (changed && (t === 'stem' || t === 'vine') && !$('#library').classList.contains('open'))
    demonstrate();
}
all('[data-tool]').forEach(
  (b) =>
    (b.onclick = () => {
      const t = b.dataset.tool;
      if (studio.tool === t && studio.colors[t]) {
        togglePanel('library', b);
        return;
      }
      if (studio.tool === t && t === 'select' && compact.matches) {
        togglePanel('settings', b);
        return;
      }
      closePanels();
      setTool(t);
    }),
);

export { setTool };
