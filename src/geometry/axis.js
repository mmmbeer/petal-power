import { clamp, dist, pi } from '../core/math.js';

function traceTip(points, p) {
  // Discard the retraced tail. Moving back through the base starts a
  // short new petal on the other side, regardless of path length.
  while (points.length > 1) {
    const last = points.at(-1),
      prior = points.at(-2);
    if ((last[0] - prior[0]) * (p[0] - last[0]) + (last[1] - prior[1]) * (p[1] - last[1]) >= 0) break;
    points.pop();
  }
  points.push(p);
  return points.length > 180 ? points.filter((v, i) => i % 2 === 0) : points;
}
// Fit in the base-to-current-tip frame. A return stroke shortens the petal.
// Its old excursion never increases the width or reverses the cross-sections.
function axis(points, edit) {
  const start = points[0],
    tip = points.at(-1),
    len = dist(start, tip);
  const dx = (tip[0] - start[0]) / (len || 1),
    dy = (tip[1] - start[1]) / (len || 1);
  // Regress one smooth bend against forward progress, not event count.
  let weight = 0,
    sum = 0,
    last = 0;
  for (let i = 1; i < points.length; i++) {
    const x = points[i][0] - start[0],
      y = points[i][1] - start[1];
    const u = clamp((x * dx + y * dy) / (len || 1));
    if (u <= last) continue;
    const t = (u + last) / 2,
      prev = points[i - 1],
      cross = dx * y - dy * x;
    const prevCross = dx * (prev[1] - start[1]) - dy * (prev[0] - start[0]);
    const f = 4 * t * (1 - t);
    sum += ((u - last) * f * (cross + prevCross)) / 2;
    weight += (u - last) * f * f;
    last = u;
    if (u === 1) break;
  }
  const bend = clamp((0.97 * sum) / (weight || 1), -len * 0.34, len * 0.34);
  function sample(t) {
    let h = 4 * t * (1 - t) * bend;
    if (edit) {
      // Cubic interpolation through two lateral controls at 1/3 and 2/3.
      // Curl shifts the shoulder and tip in opposite directions.
      const f = 13.5 * t * (1 - t);
      h +=
        len *
        (f * ((2 / 3 - t) * (edit.bend1 || 0) + (t - 1 / 3) * (edit.bend2 || 0)) +
          0.0028 * (edit.curl || 0) * Math.sin(pi * t) * Math.cos(2.4 * t));
    }
    return [start[0] + (tip[0] - start[0]) * t - dy * h, start[1] + (tip[1] - start[1]) * t + dx * h];
  }
  return {
    sample,
    len,
    dx,
    dy,
  };
}

export { axis, traceTip };
