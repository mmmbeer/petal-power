import { centerSpec, leafSpec, profiles } from '../catalog/species.js';
import { mix } from '../core/math.js';

function naturalColors(id) {
  return {
    brush: profiles[id][1],
    leaf: leafSpec(id)[0],
    center: centerSpec(id)[1],
    stem: mix(leafSpec(id)[0], '#585525', 0.33),
    vine: leafSpec(id)[0],
  };
}

// A style belongs to the drawing. Snapshot it with history, never bake it
// into the generative paths. Legacy drawings inherit their most recent style.
function snapshot() {
  return {
    items: studio.items,
    mode: studio.mode,
    options: studio.options,
    selected: studio.selected,
    selection: studio.selection,
    savedDrawing: studio.savedDrawing,
  };
}
const studio = {
  historyItems: [],
  future: [],
  items: [],
  active: null,
  zoom: 1,
  fitSize: 0,
  pan: [0, 0],
  tool: 'brush',
  mode: 0,
  options: {},
  profile: 0,
  space: false,
  part: 'brush',
  colors: naturalColors(0),
  savedDrawing: null,
  selected: -1,
  selection: [],
  hover: null,
  handles: {},
  sliderEdit: null,
  layerDrag: null,
};
const modes = ['Watercolor', 'Colored pencil', 'Vector', 'Oil paint',
  'Woodblock ink', 'Markers', 'Pen', 'Graphite', 'Stained glass', 'Spray paint',
  'Embroidery', 'Cut paper', 'Pressed flowers', 'Quilling', 'Batik', 'Gouache', 'Tile mosaic'];

export { modes, naturalColors, snapshot, studio };
