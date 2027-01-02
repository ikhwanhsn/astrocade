// The five places. Light numbers were measured from each panorama: sun direction, sun colour, exposure.
// deep is the water colour, blend is where the 3D water hands over to the photographed water.
export const PLACES = {
  dawn: { name: 'First Light', sun: [0.88, 0.2, 0.43], sunColor: [7.6, 4.5, 2.2], fill: 1.35, exposure: 0.92, deep: [0.018, 0.04, 0.045], clear: 1.5, waves: 1.0, blend: [9, 34], turn: 0, hum: 1 },
  grotto: { name: 'The Grotto', sun: [0.5, 0.8, 0.45], balance: [1.5, 1.08, 0.6], back: 2.1, sunColor: [1.7, 1.62, 1.25], fill: 0.95, exposure: 1.5, deep: [0.012, 0.022, 0.018], clear: 1.2, waves: 0.55, blend: [7, 24], turn: 0.5, hum: 1 },
  cove: { name: 'Boulder Cove', sun: [0.62, 0.53, 0.35], sunColor: [5.4, 4.8, 3.9], fill: 1.9, exposure: 1.2, deep: [0.05, 0.075, 0.06], clear: 0.7, waves: 0.8, blend: [8, 26], turn: -0.35, hum: 1 },
  lake: { name: 'Stillwater', sun: [0.75, 0.42, 0.5], sunColor: [1.7, 1.45, 1.15], fill: 1.05, exposure: 1.25, deep: [0.018, 0.03, 0.03], clear: 1.3, waves: 0.4, blend: [9, 34], turn: 0.25, hum: 1 },
  tide: { name: 'Ember Tide', sun: [-0.55, 0.34, -0.35], sunColor: [4.6, 2.3, 1.15], fill: 1.0, exposure: 0.85, deep: [0.05, 0.05, 0.065], clear: 1.1, waves: 1.3, blend: [26, 70], turn: -0.2, hum: 1 },
};
export const PLACE_IDS = Object.keys(PLACES);
