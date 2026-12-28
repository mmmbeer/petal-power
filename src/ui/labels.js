import { redRose } from '../catalog/rose.js';
import { profiles } from '../catalog/species.js';

const partNames = {
  brush: 'petal',
  leaf: 'leaf',
  center: 'center',
  stem: 'stem',
  vine: 'vine',
};
function partName(o) {
  const species = profiles[o.species ?? o.id]?.[0];
  if (o.id === redRose && o.bloom?.index === 0) return species + ' center';
  return (species ? species + ' ' : '') + partNames[o.kind];
}
function chip(o) {
  const span = document.createElement('span');
  span.className = 'chip';
  span.style.backgroundColor = o.color;
  return span;
}

export { chip, partName, partNames };
