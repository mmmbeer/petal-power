function example() {
  // The opening study is a collection of individual editable brush paths.
  let result = [],
    seed = 241;
  function add(id, color, x, y, X, Y, width = 1, bend = 0, opacity = 100) {
    const species = id === 30 ? (x > 1060 && y > 790 ? 14 : y > 1050 && x < 700 ? 9 : 0) : id;
    result.push({
      kind: id === 30 ? 'leaf' : 'brush',
      species,
      id,
      color,
      points: [
        [x, y],
        [(x + X) / 2 + (Y - y) * bend, (y + Y) / 2 - (X - x) * bend],
        [X, Y],
      ],
      mode: 0,
      size: width * 100,
      opacity,
      variation: 72,
      seed: ++seed * 17347,
    });
  }
  function heart(x, y, r, color) {
    result.push({
      kind: 'center',
      species: x > 900 ? 14 : 9,
      points: [[x, y]],
      radius: r,
      color,
      mode: 0,
      opacity: 100,
      seed: ++seed * 944,
    });
  }
  const sage = '#719d78',
    pine = '#256a59',
    jade = '#479581',
    mint = '#87b8a1',
    olive = '#92a460';
  for (let [x, y, a, b, w, k, col] of [
    [584, 825, 156, 960, 1.1, 0.05, jade],
    [615, 792, 125, 718, 0.95, -0.12, sage],
    [540, 734, 227, 509, 1, 0.07, pine],
    [640, 710, 334, 265, 0.99, 0.08, sage],
    [671, 707, 574, 173, 0.95, -0.06, jade],
    [751, 586, 976, 121, 1, 0.08, pine],
    [963, 671, 1100, 219, 0.84, -0.03, mint],
    [1027, 663, 1442, 184, 0.89, 0.02, sage],
    [1120, 605, 1648, 423, 0.92, 0.1, jade],
    [1061, 745, 1533, 602, 1, 0.1, pine],
    [1141, 997, 1652, 722, 0.94, 0.03, olive],
    [1156, 1001, 1698, 1024, 0.86, 0.1, pine],
    [1188, 1130, 1631, 1364, 1.2, -0.08, mint],
    [1183, 1116, 1392, 1617, 0.94, -0.08, sage],
    [1103, 1146, 1000, 1640, 1, 0.06, pine],
    [1019, 1106, 771, 1542, 0.95, -0.06, jade],
    [813, 950, 519, 1481, 1.05, 0.08, pine],
    [673, 941, 197, 1288, 0.92, -0.05, olive],
    [806, 995, 835, 1403, 0.85, 0.1, sage],
    [1052, 751, 1167, 1140, 1, 0.04, sage],
  ])
    add(30, col, x, y, a, b, w, k, 96);
  for (let [x, y, a, b] of [
    [484, 535, 208, 335],
    [455, 487, 314, 192],
    [418, 540, 104, 447],
    [1373, 940, 1630, 820],
    [1372, 902, 1592, 946],
    [1210, 1311, 1234, 1641],
    [1192, 1331, 1126, 1551],
    [667, 1323, 613, 1637],
    [661, 1370, 779, 1595],
    [530, 1040, 229, 1075],
  ])
    add(30, mint, x, y, a, b, 1, 0.05, 90);
  const peach = '#ff9967',
    apricot = '#ffb87a',
    cream = '#ffddaf',
    coral = '#fa6580',
    pink = '#f87898';
  for (let [x, y, col] of [
    [1177, 159, peach],
    [1421, 319, cream],
    [1380, 590, apricot],
    [1086, 620, peach],
    [987, 366, cream],
  ])
    add(0, col, 1208, 407, x, y, 1.05, 0.055);
  for (let [x, y, col] of [
    [1156, 756, '#9272cf'],
    [1378, 821, '#ac85e1'],
    [1503, 1059, '#8661ba'],
    [1457, 1255, '#ab85dc'],
    [1252, 1412, '#8351bf'],
    [1022, 1393, '#ae8de5'],
    [850, 1164, '#7947b6'],
    [891, 946, '#a47eda'],
  ])
    add(14, col, 1170, 1090, x, y, 0.97, 0.055);
  heart(1170, 1090, 85, '#46315d');
  for (let [x, y, col] of [
    [618, 278, pink],
    [1077, 534, coral],
    [991, 1000, '#fb8593'],
    [526, 1147, coral],
    [244, 641, '#ff93a6'],
  ])
    add(0, col, 669, 717, x, y, 1.03, 0.075);
  const gold = '#ffb125',
    butter = '#ffd051';
  for (let [x, y, col] of [
    [428, 1114, gold],
    [597, 1145, butter],
    [729, 1286, gold],
    [704, 1441, butter],
    [550, 1540, gold],
    [407, 1503, butter],
    [303, 1381, gold],
    [326, 1229, butter],
  ])
    add(9, col, 507, 1327, x, y, 1.26, 0.02);
  heart(507, 1327, 47, '#ed8626');
  return result;
}

export { example };
