import { centerBox } from '../geometry/center.js';
import { defaultShadow } from '../model/shadows.js';
import { svgShadows } from './shadows.js';
import { vectorPen } from '../media/options.js';
import { petalGeometry } from '../geometry/shape.js';
import { renderCenter } from '../render/centers/index.js';
import { renderPetal } from '../render/petal.js';

// Record the same vector paths as the canvas renderer in an editable SVG.
function* recordLayers(items, options, shadow = defaultShadow) {
  const cast = svgShadows(shadow);
  let out = [],
    clips = 0,
    path = '',
    pen = {
      globalAlpha: 1,
      bezierCurveTo(...args) {
        path += 'C' + args.map((v) => v.toFixed(2)).join(' ');
      },
      beginPath() {
        path = '';
      },
      moveTo(x, y) {
        path += 'M' + x.toFixed(2) + ' ' + y.toFixed(2);
      },
      lineTo(x, y) {
        path += 'L' + x.toFixed(2) + ' ' + y.toFixed(2);
      },
      closePath() {
        path += 'Z';
      },
      arc(x, y, r) {
        let a = r.toFixed(2);
        path =
          'M' +
          (x - r).toFixed(2) +
          ' ' +
          y.toFixed(2) +
          'a' +
          a +
          ' ' +
          a +
          ' 0 1 0 ' +
          (2 * r).toFixed(2) +
          ' 0a' +
          a +
          ' ' +
          a +
          ' 0 1 0 ' +
          (-2 * r).toFixed(2) +
          ' 0';
      },
      stroke() {
        out.push(
          '<path d="' +
            path +
            '" fill="none" stroke="' +
            this.strokeStyle +
            '" stroke-width="' +
            this.lineWidth.toFixed(2) +
            '" opacity="' +
            this.globalAlpha.toFixed(2) +
            '"/>',
        );
      },
      fill() {
        out.push(
          '<path d="' +
            path +
            '" fill="' +
            this.fillStyle +
            '" opacity="' +
            this.globalAlpha.toFixed(2) +
            '"/>',
        );
      },
      save() {},
      clip() {
        clips++;
        out.push(
          '<clipPath id="c' +
            clips +
            '"><path d="' +
            path +
            '"/></clipPath><g clip-path="url(#c' +
            clips +
            ')">',
        );
      },
      restore() {
        out.push('</g>');
      },
    };
  const styled = vectorPen(pen, options);
  for (const [index, item] of items.entries()) {
    let o = {
      ...item,
      mode: 2,
    };
    const geometry = o.kind === 'center' ? null : petalGeometry(o);
    out.push(cast(o, geometry?.edge ?? centerBox(o)));
    out.push('<g opacity="' + o.opacity / 100 + '" id="layer' + index + '">');
    if (o.kind === 'center') renderCenter(styled, o);
    else renderPetal(styled, o, geometry);
    out.push('</g>');
    yield;
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1800" viewBox="0 0 1800 1800" stroke-linecap="round" stroke-linejoin="round">' +
    out.join('') +
    '</svg>'
  );
}

// The studio artwork and synchronous callers use the same path recorder.
export function vectorFile(...args) {
  const layers = recordLayers(...args);
  let step;
  do step = layers.next(); while (!step.done);
  return step.value;
}

// Large downloads give the browser time to paint between groups of layers.
export async function vectorDownload(...args) {
  const layers = recordLayers(...args);
  let until = performance.now() + 12;
  for (;;) {
    const step = layers.next();
    if (step.done) return step.value;
    if (performance.now() >= until) {
      await new Promise(resolve => setTimeout(resolve, 0));
      until = performance.now() + 12;
    }
  }
}
