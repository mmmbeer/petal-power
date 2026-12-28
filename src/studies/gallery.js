import { progress } from '../ui/progress.js';
import { remember } from '../editor/history.js';
import { drawAll, job } from '../editor/render.js';
import { commitSlider } from '../editor/slider-session.js';
import { snapshot, studio } from '../editor/state.js';
import { setZoom } from '../editor/view.js';
import { surface } from '../render/canvas.js';
import { paintStudyMarks } from './paint.js';
import { growStudy } from './playback.js';
import { $, thumbnail } from '../ui/dom.js';
import { notice } from '../ui/notice.js';
import { closePanels } from '../ui/panels.js';
import { sync } from '../ui/settings.js';
import { setTool } from '../ui/tools.js';

function loadStudy(study) {
  if (studio.active) return;
  commitSlider();
  const before = snapshot();
  $('#studies').close();
  closePanels();
  if (study) {
    studio.savedDrawing ??= {
      items: studio.items,
      mode: studio.mode,
      options: studio.options,
    };
    studio.items = study.strokes;
    studio.mode = 0;
    studio.options = {};
  } else {
    ({ items: studio.items, mode: studio.mode, options: studio.options = {} } = studio.savedDrawing);
    studio.savedDrawing = null;
  }
  studio.selected = -1;
  setTool('select');
  setZoom(1);
  sync();
  drawAll();
  remember(before);
  notice(study ? 'Select a part to edit. Click the logo to return.' : 'Drawing restored.');
}
function paintStudies(studies) {
  const list = $('#studiesList'),
    motion = matchMedia('(prefers-reduced-motion: reduce)');
  for (const study of studies) {
    const b = document.createElement('button');
    b.onclick = () => loadStudy(study);
    const slot = document.createElement('span');
    slot.className = 'studyPreview';
    slot.textContent = 'Painting…';
    b.append(slot, study.name);
    list.append(b);
    const canvas = $('#' + study.id) || surface(260, 260);
    const c = canvas.getContext('2d', {
      willReadFrequently: true,
    });
    study.preview = {
      canvas,
      slot,
      c,
    };
    if (canvas.classList.contains('corner') && canvas.clientWidth && !motion.matches)
      study.preview.playback = growStudy(study, motion);
  }
  const jobs = studies.map(({ strokes, preview: p }) => ({
    strokes,
    w: p.canvas.width,
    animate: !!p.playback,
  }));
  function receive({ i, mark, pixels }) {
    const { c, canvas, slot, playback } = studies[i].preview;
    if (mark) {
      playback.add(mark);
      return;
    }
    const w = canvas.width,
      image = new ImageData(pixels, w, w);
    const final = playback ? surface(w, w) : canvas;
    (playback ? final.getContext('2d') : c).putImageData(image, 0, 0);
    const thumb = thumbnail(final);
    slot.replaceChildren(thumb);
    if ($('#studies').open && !list.querySelector('.studyPreview:not(:has(img))'))
      progress('studies', false);
    if (!i) $('link[rel=icon]').href = thumb.src;
    if (playback) {
      playback.finish(image);
      delete studies[i].preview.playback;
    }
  }
  if (typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined') {
    try {
      const worker = new Worker(new URL('../workers/studies.js', import.meta.url), {
        type: 'module',
      });
      let remaining = studies.length;
      worker.onmessage = ({ data }) => {
        receive(data);
        if (data.pixels && !--remaining) worker.terminate();
      };
      worker.onerror = (e) => {
        e.preventDefault();
        worker.terminate();
        // Do not duplicate strokes that were already sent before a worker failure.
        studies.forEach(({ preview: p }, i) => {
          if (p.playback) {
            p.playback.stop();
            delete p.playback;
          }
          jobs[i].animate = false;
        });
        fallback();
      };
      worker.postMessage(jobs);
      return;
    } catch {
      /* Use the same renderer in time slices below. */
    }
  }
  fallback();
  function fallback() {
    const queue = paintStudyMarks(jobs, receive);
    function batch() {
      if (studio.active || job) {
        setTimeout(batch, 80);
        return;
      }
      const end = performance.now() + 7;
      do {
        if (queue.next().done) return;
      } while (performance.now() < end);
      requestAnimationFrame(batch);
    }
    requestAnimationFrame(batch);
  }
}
$('#openStudies').onclick = $('#studiesLink').onclick = () => {
  closePanels();
  $('#returnDrawing').hidden = !studio.savedDrawing;
  $('#studies').showModal();
  if ($('#studiesList .studyPreview:not(:has(img))')) progress('studies', 'Painting studies…');
};
$('#returnDrawing').onclick = () => loadStudy(null);
$('#dismissStudies').onclick = () => $('#studies').close();

export { paintStudies };

$('#studies').addEventListener('close', () => progress('studies', false));
