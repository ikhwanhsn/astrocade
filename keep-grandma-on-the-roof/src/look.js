// Colours and light of every world, by day and on the later rounds.
const c = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
// style: 0 asphalt, 1 dirt, 2 gravel, 3 ice, 4 coaster track, 5 rainbow, 6 dust
const L = {
  hills: { fog: 0xcdeef7, top: 0x4aa8f0, hill: 0x86c79a, hill2: 0x5fae6c, land: [0x7cc84a, 0x5fb03c, 0x9ad860], cliff: 0xb98a55, style: 0, road: [0x6d6a78, 0x757282], paint: 0xfff6dc, below: [0, 0x7cc84a, 0xc9d858], sky: 0 },
  pass: { fog: 0xd6e6f2, top: 0x3f8fe0, hill: 0x8fa8c8, hill2: 0x6f8fae, land: [0x6fae55, 0x5b9a4a, 0x8cc268], cliff: 0xa88d7c, style: 0, road: [0x625f6e, 0x6b6878], paint: 0xffe27a, below: [1, 0x3f7f4a, 0x5a9f56], sky: 0 },
  jungle: { fog: 0xbfeccf, top: 0x4fc0c8, hill: 0x5fa982, hill2: 0x3f8c62, land: [0x4fae4a, 0x3a9440, 0x74c850], cliff: 0x8a7a50, style: 1, road: [0xb58a58, 0xc49a66], paint: 0xd8b482, below: [2, 0x2f9fae, 0x55c4c0], sky: 0 },
  desert: { fog: 0xffdca8, top: 0x4fa8e6, hill: 0xe09a62, hill2: 0xcf7f4c, land: [0xf0b868, 0xe6a656, 0xf8ca80], cliff: 0xd97842, style: 0, road: [0x7d6a68, 0x887472], paint: 0xfff0c8, below: [3, 0xe8a860, 0xf4c47c], sky: 0 },
  snow: { fog: 0xe4f0fb, top: 0x6fa4e8, hill: 0xb9cfe8, hill2: 0x9dbada, land: [0xf6fbff, 0xe2effb, 0xffffff], cliff: 0x9fb4cf, style: 0, road: [0x9fb2c8, 0xacc0d4], paint: 0xffffff, below: [4, 0xd4e4f4, 0xf4f9ff], sky: 0 },
  volcano: { fog: 0xf08a5a, top: 0x5a2a5e, hill: 0x6a3a50, hill2: 0x4c2a40, land: [0x5c4450, 0x4c3844, 0x6c505a], cliff: 0x5a3c48, style: 0, road: [0x4c4450, 0x564c5a], paint: 0xffb85a, below: [5, 0xffb02e, 0x8a2f34], sky: 1 },
  city: { fog: 0x7a5ab8, top: 0x1c1850, hill: 0x3d2f86, hill2: 0x2a2166, land: [0x4a4690, 0x403c82, 0x56529c], cliff: 0x3a3678, style: 0, road: [0x4a4870, 0x524f7a], paint: 0x7ff4ff, below: [6, 0x2a2468, 0xffd36a], sky: 2 },
  park: { fog: 0xffd0e4, top: 0x58b4f4, hill: 0xf2a0c4, hill2: 0xd884b8, land: [0xffffff, 0xf4e8f4, 0xffffff], cliff: 0xef5a7a, style: 4, road: [0xf6c84a, 0xf0b838], paint: 0xe8415a, below: [0, 0x7ed07a, 0xffa6c8], sky: 0 },
  dino: { fog: 0xf6e2a8, top: 0x58b8a8, hill: 0xa8b070, hill2: 0x86985a, land: [0x9cb850, 0x86a444, 0xb4cc62], cliff: 0xb48858, style: 1, road: [0xc49c6c, 0xd0aa7a], paint: 0xe4c49a, below: [1, 0x5f9448, 0x84b04e], sky: 1 },
  sea: { fog: 0xc8f0f6, top: 0x2f9cee, hill: 0x8fd0e0, hill2: 0x6fbcd4, land: [0xf6e2b0, 0xeed49c, 0xfceec4], cliff: 0xd8b888, style: 0, road: [0x8a7f88, 0x968a92], paint: 0xffffff, below: [2, 0x1f8fd0, 0x3fb8e0], sky: 0 },
  sky: { fog: 0xf4e4ff, top: 0x6aa0f8, hill: 0xffffff, hill2: 0xf0e6ff, land: [0xffffff, 0xf0eaff, 0xffffff], cliff: 0xe0d6fa, style: 5, road: [0xffffff, 0xffffff], paint: 0xffffff, below: [7, 0xb8d4fa, 0xffffff], sky: 0 },
  moon: { fog: 0x2a2850, top: 0x07071c, hill: 0x6a6a8c, hill2: 0x55557a, land: [0xc2c2d0, 0xacacbe, 0xd4d4de], cliff: 0x8c8ca4, style: 6, road: [0x9a9ab0, 0xa6a6ba], paint: 0xffe27a, below: [8, 0x77778c, 0x9a9aae], sky: 3 },
};
const LIGHT = { day: { sky: [0.84, 0.86, 0.92], low: [0.5, 0.46, 0.56], sun: [0.46, 0.42, 0.3] }, volcano: { sky: [0.78, 0.6, 0.66], low: [0.66, 0.36, 0.36], sun: [0.5, 0.34, 0.2] }, city: { sky: [0.72, 0.68, 0.98], low: [0.56, 0.4, 0.72], sun: [0.4, 0.36, 0.42] }, moon: { sky: [0.74, 0.76, 0.92], low: [0.34, 0.34, 0.54], sun: [0.62, 0.6, 0.54] } };
export function lookOf(id, lap) {
  const l = L[id]; const light = LIGHT[id] || LIGHT.day; const f = [[1, 1, 1], [1.05, 0.8, 0.86], [0.55, 0.6, 0.95]][lap % 3]; const t = (h) => c(h).map((v, i) => Math.min(1, v * f[i]));
  return { ...l, fog: t(l.fog), top: t(l.top), hill: t(l.hill), hill2: t(l.hill2), land: l.land.map(c), cliff: c(l.cliff), road: l.road.map(c), paint: c(l.paint), below: [l.below[0], t(l.below[1]), t(l.below[2])], light: { sky: light.sky.map((v, i) => v * (lap % 3 ? 0.5 + f[i] * 0.45 : 1)), low: light.low.map((v, i) => v * (lap % 3 ? 0.5 + f[i] * 0.5 : 1)), sun: light.sun.map((v, i) => v * (lap % 3 ? f[i] : 1)) }, sky: lap % 3 === 2 && l.sky < 2 ? 2 : l.sky };
}
