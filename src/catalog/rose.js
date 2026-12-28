// Horizontal offset and height are fractions of the first upward stroke.
// Each margin has two cubic arcs from the base to the shared tip.
// The inside margin doubles back at the lip of a wrapping petal.
export const redRose = 31;
const heart = {
  tip: [0, 1],
  left: [-.19,.13, -.26,.54, -.214,.885, -.2,.97, -.09,1, 0,1],
  right: [.25,.13, .245,.73, .19,.93, .17,.98, .08,1, 0,1],
  tone: -.38,
};

function pair(tip, outside, inside, tone) {
  // Stagger the lips and alternate which side rolls over the other.
  const middle = tone === -.085;
  const lift = middle ? .061 : -.045;
  const mirror = (a) => a.map((x, i) => i % 2 ? x + lift * x ** 2 / tip[1] ** 2 : -x);
  const facing = mirror(inside);
  facing[6] -= .063;
  facing[7] -= .068;
  const petals = [
    { tip, left: outside, right: inside, tone, side: -1 },
    { tip: mirror(tip), left: facing, right: mirror(outside), tone: tone + .07, side: 1 },
  ];
  return middle ? petals.reverse() : petals;
}

export const roseFolds = [
  heart,
  ...pair([-.25,.94],
    [-.26,.16, -.35,.53, -.32,.79, -.31,.87, -.31,.93, -.25,.94],
    [.17,.26, .2,.62, .12,.76, .045,.91, -.14,.84, -.25,.94], -.23),
  ...pair([-.425,.775],
    [-.36,.08, -.41,.38, -.405,.65, -.41,.74, -.52,.77, -.425,.775],
    [.25,.17, .27,.53, .065,.64, -.095,.74, -.26,.68, -.425,.775], -.085),
  ...pair([-.55,.57],
    [-.34,.005, -.45,.23, -.49,.42, -.51,.51, -.67,.50, -.55,.57],
    [.24,.025, .31,.31, .065,.425, -.19,.59, -.31,.42, -.55,.57], .005),
];

export const rosePlan = roseFolds.map(({ tip: [x, y], tone }) => ({
  angle: Math.atan2(x, y), length: Math.hypot(x, y), tone, width: 1, bend: 0, form: 'wrap',
}));
