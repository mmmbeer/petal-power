import { randomSource, TAU } from '../../core/math.js';
import { grain } from '../../media/fields.js';
import { surface, shape } from '../canvas.js';
import { level } from './paths.js';

const tiles = new Map();
const size = 384;

// Periodic value noise lets the lengthwise ridges and pulp clouds cross
// the repeat boundary without revealing a straight seam.
function field(x, y, nx, ny, seed) {
  const u = x*nx/size, v = y*ny/size;
  const i = Math.floor(u), j = Math.floor(v);
  const a = u-i, b = v-j;
  const row = k => (1-a)*grain(i%nx,k%ny,seed) + a*grain((i+1)%nx,k%ny,seed);
  return (1-b)*row(j)+b*row(j+1)-.5;
}

function makeTile(type) {
  const pulp = type === 'construction', crepe = type === 'crepe';
  const tile = surface(size,size), ctx = tile.getContext('2d');
  const pixels = ctx.createImageData(size,size);
  const r = randomSource(91685);
  for (let y=0,k=0;y<size;y++) for (let x=0;x<size;x++,k+=4) {
    let value;
    if (crepe) {
      // Short, uneven pleats along the grain. Adjacent ridges bunch and
      // spread independently. The lit shoulder is narrower than the trough.
      const warp = 4*field(x,y,7,12,32) + 1.3*field(x,y,25,47,42);
      const phase = TAU*(y+warp)/6 + 4*field(x,y,4,34,63);
      value = (Math.sin(phase)+.45*Math.sin(2*phase))*(25+24*field(x,y,15,37,12))
        + field(x,y,23,139,934)*33 + (r()-.5)*14;
    } else {
      value = (field(x,y,15,17,91)*.52 + field(x,y,54,66,187)*.81 +
        field(x,y,109,157,962) + (r()-.5)*.8) * (pulp ? 28 : 10);
    }
    const ink = value>0 ? 255 : 0;
    pixels.data.set([ink,ink,ink,Math.abs(value)],k);
  }
  ctx.putImageData(pixels,0,0);
  if (pulp) {
    for (let i=0;i<4400;i++) {
      const x = size*r(), y = size*r(), a = TAU*r(), len = 1+6*r()**2;
      const dx = Math.cos(a)*len, dy = Math.sin(a)*len;
      const path = [[x,y],[x+.5*dx+.7*r(),y+.5*dy],[x+dx,y+dy]];
      shape(ctx,path,r()<.55 ? '#fff9eb' : '#160e11',.045+.16*r(),.42+.91*r());
    }
  }
  return tile;
}

// Anchor the grain to the cutout. Two overlapping petals never share a
// continuous texture. Pattern coordinates follow rotation and stamp scale.
export function paperGrain(c,o,edge,start,end,phase,opacity=1) {
  if (!c.createPattern || !level(o,'paperTexture')) return;
  const type = o.paperType ?? 'cardstock';
  if (!tiles.has(type)) tiles.set(type,makeTile(type));
  const fill = c.createPattern(tiles.get(type),'repeat');
  if (!fill) return;
  const angle = Math.atan2(end[1]-start[1],end[0]-start[0]);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  fill.setTransform({a:cos,b:sin,c:-sin,d:cos,e:start[0]+phase*(241*cos+197*sin),f:start[1]+phase*(241*sin-197*cos)});
  shape(c,edge,fill,.5*level(o,'paperTexture')*opacity);
}
