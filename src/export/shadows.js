import { shadowOffset, shadowBlur, shadowReach } from '../model/shadows.js';

// Use editable layer references in each mask. Restrict the blur and the
// receiver list to the local neighborhood, even on a large drawing.
export function svgShadows(settings) {
  const prior = [];
  const [dx, dy] = shadowOffset(settings);
  return (o, points) => {
    const id = prior.length;
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const x = Math.floor(Math.min(...xs)) - shadowReach;
    const y = Math.floor(Math.min(...ys)) - shadowReach;
    const X = Math.ceil(Math.max(...xs)) + shadowReach;
    const Y = Math.ceil(Math.max(...ys)) + shadowReach;
    const below = prior.filter(b => b.x < X && b.X > x && b.y < Y && b.Y > y);
    prior.push({ id, x, y, X, Y });
    if (!below.length || !settings.strength || o.castShadow === false) return '';
    const bounds = ' x="'+x+'" y="'+y+'" width="'+(X-x)+'" height="'+(Y-y)+'"';
    const use = n => '<use href="#layer'+n+'"/>';
    return '<defs><mask id="below'+id+'" mask-type="alpha" maskUnits="userSpaceOnUse"'+bounds+'>' +
      below.map(b => use(b.id)).join('') + '</mask>' +
      '<filter id="shade'+id+'" filterUnits="userSpaceOnUse"'+bounds+'>' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="'+shadowBlur/2+'"/>' +
      '<feOffset dx="'+dx.toFixed(3)+'" dy="'+dy.toFixed(3)+'"/></filter></defs>' +
      '<g mask="url(#below'+id+')" opacity="'+settings.strength/100+'">' +
      '<g filter="url(#shade'+id+')">'+use(id)+'</g></g>';
  };
}
