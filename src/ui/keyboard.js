import { toolKeys } from './shortcut-help.js';
import { clamp } from '../core/math.js';
import { view } from '../editor/canvases.js';
import { choose } from '../editor/choose.js';
import { editSelected } from '../editor/commands.js';
import { finish } from '../editor/pointer.js';
import { commitSlider } from '../editor/slider-session.js';
import { studio } from '../editor/state.js';
import { toolCursor } from './cursor.js';
import { $ } from './dom.js';
import { clearGhost, helpToggles, strokeHelp } from './help.js';
import { endLayerDrag, layers } from './layer-drag.js';
import { menu } from './menu.js';
import { notice } from './notice.js';
import { closePanels, compact, togglePanel } from './panels.js';
import { setTool } from './tools.js';
window.addEventListener('keyup', (e) => {
  if (studio.sliderEdit?.nudge && directions[e.key]) commitSlider();
  if (e.code === 'Space') {
    studio.space = false;
    view.style.cursor = toolCursor();
  }
});
window.addEventListener('blur', () => {
  studio.space = false;
  endLayerDrag();
  commitSlider();
  if (studio.active) finish(null, true);
});
const directions = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
function stepBracket(forward, shift) {
  if (studio.tool === 'select' && studio.items[studio.selected]) {
    const action = forward ? (shift ? 'front' : 'forward') : shift ? 'back' : 'backward';
    $('[data-order="' + action + '"]').click();
  } else if (studio.colors[studio.tool]) {
    const size = $('#size');
    size.value = +size.value + (forward ? 5 : -5);
    size.oninput();
    if (compact.matches) notice('Brush size ' + size.value + '%');
  }
}
function handleEscape(e, panel, exporting, typing) {
  if (e.repeat) return;
  clearGhost();
  if (studio.layerDrag) endLayerDrag();
  else if (studio.active) finish(null, true);
  else if (studio.sliderEdit) commitSlider(true);
  else if (exporting) {
    menu(false);
    $('#export').focus();
  } else if (panel) closePanels(true);
  else if (typing) e.target.blur();
  else if (studio.tool === 'select' && studio.selected >= 0) choose(-1);
  else document.activeElement.blur();
}
function trapFocus(e, panel) {
  const entries = Array.from(
    (panel || $('#menu')).querySelectorAll('button:enabled,input:enabled'),
  ).filter((el) => el.offsetWidth);
  if (!panel && !$('#menu').contains(e.target)) {
    e.preventDefault();
    (e.shiftKey ? entries.at(-1) : entries[0]).focus();
    return;
  }
  if (e.target === (e.shiftKey ? entries[0] : entries.at(-1))) {
    e.preventDefault();
    (e.shiftKey ? entries.at(-1) : entries[0]).focus();
  }
}
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || $('dialog[open]')) return;
  const panel = $('aside.open'),
    exporting = !$('#menu').hidden;
  const typing =
    e.target.isContentEditable ||
    e.target.matches('textarea,select,input:not([type=checkbox],[type=range],[type=color])');
  if (e.key === 'Escape') {
    e.preventDefault();
    handleEscape(e, panel, exporting, typing);
    return;
  }
  if (e.key === 'Tab' && (panel || exporting)) {
    trapFocus(e, panel);
    return;
  }
  if (typing || studio.active || studio.layerDrag || e.altKey) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z' || k === 'y') {
      e.preventDefault();
      $(k === 'y' || e.shiftKey ? '#redo' : '#undo').click();
    }
    return;
  }
  if (k === '?') {
    e.preventDefault();
    if (!e.repeat) $('#showKeys').click();
    return;
  }
  if (toolKeys.has(k) && !e.shiftKey) {
    e.preventDefault();
    if (!e.repeat) {
      menu(false);
      closePanels();
      setTool(toolKeys.get(k));
    }
    return;
  }
  if (exporting || (panel && panel.id !== 'settings')) return;
  if (handleNavigation(e, k, panel)) return;
  const hasPart = studio.tool === 'select' && !!studio.items[studio.selected];
  if (e.repeat) return;
  if (k === 'n' && e.shiftKey) {
    e.preventDefault();
    $('#new').click();
    return;
  }
  if (e.shiftKey) return;
  switch (k) {
    case 'd':
      if (hasPart) editSelected('duplicate', [24, 24]);
      break;
    case 'f':
      togglePanel('library', compact.matches ? $('#showFlowers') : $('#species'));
      $('#find').focus();
      break;
    case 'i':
      $('#medium').click();
      break;
    case 'x':
      $('#export').click();
      break;
    case 'n':
      $('#snap').click();
      notice($('#snap').checked ? 'Snap on' : 'Snap off');
      break;
    case 'j':
      helpToggles[0].click();
      notice(strokeHelp ? 'Stroke help on' : 'Stroke help off');
      break;
    default:
      return;
  }
  e.preventDefault();
});
function handleNavigation(e, k, panel) {
  if (e.code === 'Space') {
    if (!e.target.closest('input') && !e.target.matches('button:focus-visible')) {
      e.preventDefault();
      studio.space = true;
      view.style.cursor = 'grab';
    }
    return true;
  }
  if (e.target.matches('input[type=range]') && (directions[e.key] || k === 'pageup' || k === 'pagedown'))
    return true;
  if (studio.tool === 'select' && studio.items.length && (k === 'pageup' || k === 'pagedown')) {
    e.preventDefault();
    const step = k === 'pageup' ? 1 : -1;
    choose(
      studio.selected < 0
        ? step === 1
          ? 0
          : studio.items.length - 1
        : clamp(studio.selected + step, 0, studio.items.length - 1),
    );
    if (!compact.matches || panel)
      layers.children[studio.items.length - 1 - studio.selected].scrollIntoView({
        block: 'nearest',
      });
    return true;
  }
  const hasPart = studio.tool === 'select' && !!studio.items[studio.selected];
  if (hasPart && directions[e.key]) {
    e.preventDefault();
    editSelected(
      'move',
      directions[e.key].map((n) => n * (e.shiftKey ? 10 : 1)),
    );
    return true;
  }
  if (k === '[' || k === ']' || k === '{' || k === '}') {
    e.preventDefault();
    stepBracket(k === ']' || k === '}', e.shiftKey);
    return true;
  }
  if (k === '+' || k === '=' || k === '-' || k === '0') {
    e.preventDefault();
    $(k === '0' ? '#fit' : k === '-' ? '#minus' : '#plus').click();
    return true;
  }
  if (k === 'backspace' || k === 'delete') {
    e.preventDefault();
    if (hasPart && !e.repeat) editSelected('delete');
    return true;
  }
  return false;
}
