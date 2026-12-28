import { clamp } from '../core/math.js';

export const defaultShadow = { angle: 45, strength: 16 };
export const shadowBlur = 12;
const distance = 10;
export const shadowReach = distance + 2 * shadowBlur;

export function readShadow(raw) {
  const valid = (v, max, fallback) => Number.isFinite(v) ? clamp(Math.round(v), 0, max) : fallback;
  return {
    angle: valid(raw?.angle, 359, defaultShadow.angle),
    strength: valid(raw?.strength, 60, defaultShadow.strength),
  };
}

export function shadowOffset({ angle } = defaultShadow) {
  const theta = angle * Math.PI / 180;
  return [Math.cos(theta) * distance, Math.sin(theta) * distance];
}
