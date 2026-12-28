import { profiles, centerSpec } from '../catalog/species.js';
import { vectorFile } from '../export/svg.js';

// Run the actual Daisy brush and center through the studio's SVG recorder.
// Reuse the stroke around the disk so the loader can start before JS loads.
export function daisyMarkup() {
  const species = profiles.findIndex(([name]) => name === 'Daisy');
  const brush = { species, id: species, opacity: 100, variation: 45, seed: 316, size: 126 };
  const art = vectorFile([
    { ...brush, kind: 'brush', color: profiles[species][1], points: [[900,900],[888,510],[900,108]] },
    { ...brush, kind: 'center', color: centerSpec(species)[1], points: [[900,900]], radius: 231 },
  ], {}, { strength: 0, angle: 45 });
  const paths = art.slice(art.indexOf('>') + 1, -6)
    .replaceAll('layer0', 'daisyPetal').replaceAll('layer1', 'daisyDisk')
    .replace('id="c1"', 'id="daisyClip"').replaceAll('#c1)', '#daisyClip)')
    .replace(/ d="[^"]+"/g, d => d.replace(/\d+\.\d+/g, value => Math.round(value)));
  const rays = Array.from({ length: 13 }, (_, i) => {
    const angle = (360 * i / 13).toFixed(1);
    const length = (1 + .048 * Math.sin(i * 7)).toFixed(3);
    const rise = Math.round(620 * Math.sin(4 * i) - 260);
    const spin = (i % 2 ? -1 : 1) * (110 + i * 9);
    return `<g class="gust" style="--rise:${rise}px;--spin:${spin}deg;--when:${i * 51 - 170}ms">
      <g transform="rotate(${angle} 900 900) translate(900 900) scale(1 ${length}) translate(-900 -900)">
        <use href="#daisyPetal"/>
      </g>
    </g>`;
  });
  return `<svg viewBox="0 0 1800 1800" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <defs>${paths}</defs>${rays.join('')}<use href="#daisyDisk"/>
  </svg>`;
}
