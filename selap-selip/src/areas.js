// The six stretches of road: who drives there, what goes wrong, and how it looks.
// wide: a one-way road with a median and traffic coming the other way beyond it. twoWay: the right lane is oncoming.
export const AREAS = {
  kampung: {
    name: 'Kampung Melati', twoWay: true, flow: 4.4,
    mix: ['mpv', 'hatch', 'angkot', 'bajaj', 'bajaj', 'pickup', 'gerobak_bakso', 'angkot'],
    extras: ['polisi', 'polisi', 'ayam', 'lubang', 'nyebrang', 'sekolah'],
    surprise: ['kawanan', 'gerimis', 'konvoi'],
    sun: [-0.55, 0.62, -0.35], sunInk: '#ffe9c4', sunPower: 2.1, sky: '#a9d8dc', skyPower: 0.92, ground: '#b98f66', fog: '#f5dfc0', fogFar: 150, top: '#5db9bd',
    road: '#5f6067', dirt: '#8aa352', path: '#cdb68e', night: 0, wet: 0, angkot: '#2f7fc0', music: 'music_day',
  },
  sawah: {
    name: 'Jalur Sawah', twoWay: true, flow: 5.6,
    mix: ['truk1', 'truk2', 'pickup', 'pickup', 'mpv', 'mpv', 'angkot', 'hatch'],
    extras: ['lubang', 'lubang', 'polisi', 'ayam', 'galian', 'nyebrang'],
    surprise: ['kawanan', 'gerimis', 'kawanan'],
    sun: [-0.7, 0.34, -0.5], sunInk: '#ffc890', sunPower: 2.3, sky: '#b9a6dc', skyPower: 0.95, ground: '#c79a62', fog: '#f3b9a0', fogFar: 170, top: '#7d86cc',
    road: '#66606a', dirt: '#86b23f', path: '#9aa24e', night: 0.05, wet: 0, angkot: '#e8a32a', music: 'music_day',
  },
  kota: {
    name: 'Jalan Raya Merdeka', wide: true, flow: 4.4,
    mix: ['mpv', 'mpv', 'hatch', 'hatch', 'taksi', 'taksi', 'bus', 'metro', 'mpv', 'pickup'],
    extras: ['zebra', 'nyebrang', 'galian', 'lubang', 'zebra'],
    surprise: ['konvoi', 'gerimis', 'konvoi'],
    sun: [0.45, 0.82, -0.2], sunInk: '#fff4dc', sunPower: 2.3, sky: '#a6cdf0', skyPower: 1.0, ground: '#a9a59b', fog: '#dcebf4', fogFar: 160, top: '#3f93dd',
    road: '#585b62', dirt: '#9a9f96', path: '#c9c2b4', night: 0, wet: 0, angkot: '#c93a3a', music: 'music_day',
  },
  pasar: {
    name: 'Pasar Senggol', flow: 3, tight: true,
    mix: ['angkot', 'angkot', 'bajaj', 'bajaj', 'mpv', 'pickup', 'hatch', 'gerobak_kelapa', 'gerobak_bakso', 'metro'],
    extras: ['nyebrang', 'lubang', 'zebra', 'galian', 'ayam', 'lubang'],
    surprise: ['kawanan', 'gerimis', 'konvoi'],
    sun: [0.32, 0.36, -0.82], sunInk: '#ffb45e', sunPower: 2.5, sky: '#d99a86', skyPower: 1.2, ground: '#b5713f', fog: '#f6a95a', fogFar: 140, top: '#e07a35',
    road: '#5e545a', dirt: '#a98a62', path: '#c7a279', night: 0.12, wet: 0, angkot: '#2fa06a', music: 'music_day',
  },
  layang: {
    name: 'Kolong Layang', wide: true, flow: 4.6,
    mix: ['mpv', 'mpv', 'hatch', 'taksi', 'metro', 'angkot', 'truk1', 'bus', 'hatch'],
    extras: ['palang', 'galian', 'nyebrang', 'zebra', 'lubang'],
    surprise: ['konvoi', 'palang', 'gerimis'],
    sun: [0.1, 0.42, -0.75], sunInk: '#ff9a7a', sunPower: 1.25, sky: '#8a6cc4', skyPower: 1.15, ground: '#7a4a78', fog: '#b65a86', fogFar: 140, top: '#4a2f86',
    road: '#4b4656', dirt: '#6a5f70', path: '#8a7d8c', night: 0.72, wet: 0, angkot: '#d8453a', music: 'music_night',
  },
  hujan: {
    name: 'Kali Meluap', flow: 3.8,
    mix: ['mpv', 'mpv', 'hatch', 'angkot', 'taksi', 'metro', 'bajaj', 'truk2', 'gerobak_nasgor'],
    extras: ['banjir', 'banjir', 'lubang', 'nyebrang', 'galian', 'zebra'],
    surprise: ['konvoi', 'kawanan', 'banjir'],
    sun: [0.2, 0.8, -0.4], sunInk: '#7fa8d8', sunPower: 0.5, sky: '#4f6f96', skyPower: 0.72, ground: '#2b3a4a', fog: '#1f3a4c', fogFar: 110, top: '#16283c',
    road: '#33383f', dirt: '#3f4a4a', path: '#59605f', night: 1, wet: 1, angkot: '#3fa0a0', music: 'music_night',
  },
};
export const ORDER = Object.keys(AREAS);

// How the endless ride strings areas together.
export const LEG = 700;
export function endlessRide() {
  const at = (s) => ORDER[Math.floor(Math.max(0, s) / LEG) % ORDER.length];
  return { endless: true, lookAt: (s) => AREAS[at(s)], areaAt: at, edges: Array.from({ length: 60 }, (_, i) => (i + 1) * LEG) };
}

export function missionRide(m) {
  const area = AREAS[m.area];
  return { ...m, lookAt: () => area, areaAt: () => m.area };
}
