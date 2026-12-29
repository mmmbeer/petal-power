import { profiles } from './species.js';

export function slug(id) {
  return profiles[id][0].toLowerCase().replaceAll(' ', '-');
}
