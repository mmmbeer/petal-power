// Relative caliper, edge fuzz and stiffness for the three paper finishes.
// These are drawing controls, not physical measurements.
export const stocks = {
  cardstock: { name: 'Cardstock', thickness: 1.55, fuzz: .34, lift: 1, fold: 1 },
  construction: { name: 'Construction paper', thickness: .89, fuzz: 1.35, lift: .65, fold: .71 },
  crepe: { name: 'Crepe paper', thickness: .54, fuzz: .85, lift: 1.1, fold: .47 },
};

export const stockOf = o => Object.hasOwn(stocks, o.paperType) ? stocks[o.paperType] : stocks.cardstock;
