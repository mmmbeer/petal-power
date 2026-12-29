import { mosaicCenter } from '../mosaic/centers.js';
import { paperColumn } from '../craft/paper-column.js';
import { glassCenter } from './glass.js';
import { roseCenter } from '../rose.js';
import { centerBrushes } from './brushes.js';
import { paintPodHaloCrown, paintSeedsDiskRing, paintStars, paintTuftCone } from './disks.js';
import { paintBeardEye, paintLip, paintSpiralCurls, paintTrumpet } from './folds.js';
import { paintAnthersFork, paintCenterThroat, paintColumn, paintCup } from './stamens.js';

const painters = {
  throat: paintCenterThroat,
  column: paintColumn,
  seeds: paintSeedsDiskRing,
  disk: paintSeedsDiskRing,
  ring: paintSeedsDiskRing,
  pod: paintPodHaloCrown,
  halo: paintPodHaloCrown,
  crown: paintPodHaloCrown,
  cup: paintCup,
  anthers: paintAnthersFork,
  fork: paintAnthersFork,
  lip: paintLip,
  beard: paintBeardEye,
  eye: paintBeardEye,
  tuft: paintTuftCone,
  cone: paintTuftCone,
  trumpet: paintTrumpet,
  stars: paintStars,
  spiral: paintSpiralCurls,
  curls: paintSpiralCurls,
};
function renderCenter(c, o, draft = false) {
  const brushes = centerBrushes(c, o, draft);
  if (brushes.type === 'coil') return roseCenter(c, o);
  if (o.mode === 11 && brushes.type === 'column') return paperColumn(brushes);
  if (o.mode === 16 && !['cup','lip','cone'].includes(brushes.type))
    return mosaicCenter(brushes);
  if (o.mode === 8) return glassCenter(brushes);
  painters[brushes.type](brushes);
}

export { renderCenter };
