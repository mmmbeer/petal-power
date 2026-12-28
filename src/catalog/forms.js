// Longitudinal profile and cross-section are independent. Values are artistic
// presets, not measured specimens. The same surface drives ink and SVG.
// cup, twist (radians), opening near tip, pleats, throat length, pigment family
const petalForms = {
  Plumeria: [0.43, 0.48, 0.24, 0, 0.53, 'wash'],
  'Red Rose': [0.76, -0.36, 0.04, 0, 0, 'wrap'],
  Rose: [0.71, -0.48, 0.04, 3, 0, 'roll'],
  Daisy: [0.24, 0.08, 0.12, 3, 0.16, 'rib'],
  Hibiscus: [0.34, 0.29, 0.18, 7, 0.35, 'fan'],
  Lotus: [0.68, 0.09, 0.09, 0, 0.24, 'rib'],
  Poppy: [0.29, -0.24, 0.38, 9, 0.25, 'blotch'],
  Lily: [0.52, 0.24, 0.38, 2, 0.42, 'freckles'],
  Orchid: [0.39, -0.31, 0.19, 3, 0.32, 'chains'],
  Tulip: [0.72, 0.13, 0.03, 0, 0.25, 'rib'],
  Cosmos: [0.27, -0.15, 0.32, 5, 0.26, 'fan'],
  Peony: [0.49, 0.32, 0.27, 6, 0, 'roll'],
  Iris: [0.28, -0.32, 0.43, 5, 0.66, 'beard'],
  Sunflower: [0.38, 0.16, 0.21, 3, 0.28, 'rib'],
  Magnolia: [0.68, 0.17, 0.13, 0, 0.29, 'wash'],
  Anemone: [0.32, 0.17, 0.34, 5, 0.26, 'fan'],
  Dahlia: [0.78, -0.23, 0.09, 1, 0, 'roll'],
  Cherry: [0.34, 0.08, 0.16, 2, 0.31, 'fan'],
  Marigold: [0.31, -0.28, 0.38, 6, 0.32, 'rib'],
  Gardenia: [0.47, 0.54, 0.16, 1, 0, 'roll'],
  Violet: [0.32, -0.08, 0.12, 1, 0.36, 'guides'],
  Zinnia: [0.41, 0.12, 0.14, 4, 0.25, 'rib'],
  Carnation: [0.43, 0.21, 0.38, 10, 0, 'roll'],
  Jasmine: [0.27, 0.47, 0.17, 0, 0.22, 'wash'],
  Daffodil: [0.36, -0.22, 0.27, 2, 0.32, 'rib'],
  Pansy: [0.29, 0.09, 0.19, 1, 0.46, 'guides'],
  Azalea: [0.26, 0.18, 0.31, 5, 0.26, 'spray'],
  Bluebell: [0.63, 0.23, 0.46, 1, 0.24, 'rib'],
  Camellia: [0.58, -0.16, 0.18, 3, 0, 'roll'],
  Crocus: [0.69, 0.06, 0.1, 0, 0.37, 'rib'],
  Freesia: [0.62, -0.23, 0.32, 2, 0.45, 'chains'],
};

export { petalForms };
