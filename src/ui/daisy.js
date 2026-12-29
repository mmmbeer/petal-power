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
  return `<svg viewBox="0 0 1800 2700" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <defs>${paths}</defs>
    <g aria-hidden="true">
      <path d="M900 930 C820 1470 1230 1930 926 2670" fill="none" stroke="#386443" stroke-width="54"/>
      <path d="M892 930 C812 1470 1222 1930 918 2660" fill="none" stroke="#91ac56" stroke-width="17"/>
      <path d="M1017 2170 Q1040 1730 1650 1680 Q1440 2135 1017 2170" fill="#49805a"/>
      <path d="M1026 2160 Q1190 1910 1595 1710 Q1055 1775 1026 2160" fill="#9db759"/>
      <path d="M1020 2380 Q570 2430 275 1935 Q990 1990 1020 2380" fill="#46734c"/>
      <path d="M1000 2360 Q730 2110 300 1950 Q960 2020 1000 2360" fill="#90ac57"/>
    </g>
    ${rays.join('')}<use href="#daisyDisk"/>
  </svg>`;
}
