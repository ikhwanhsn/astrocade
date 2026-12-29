// Who comes to be petted: how each one behaves, and what it looks like. Sizes are in heads and bellies, about 2.5 units tall.
// Rules: gap = seconds between warning looks, warn = how long the look lasts, up = stays dangerous after it, gauge = fills while petted,
// pace = likes it slow or fast, fakes = share of harmless looks, soft = how quickly it melts, easy = never warns.
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const wave = (x, y, z) => Math.sin(x * 7.1 + 1.3) * 0.5 + Math.sin(y * 5.3 + z * 4.1) * 0.5;
// Stripes across the back of head and body; none on the belly side
const stripes = (dark, every = 9, thin = 0.35, face = false) => (x, y, z, part) => { if (part === 'body' && z > 0.25 && Math.abs(x) < 0.42) return null; if (part === 'head' && !face && z > 0.3 && y < 0.18) return null; const s = Math.sin((y + Math.abs(x) * 0.35) * every + wave(x, 0, z) * 0.7); return s > 1 - thin * 2 ? rgb(dark) : null; };
const spots = (dark, size = 0.5) => (x, y, z, part) => (part !== 'arm' && wave(x * 1.1, y * 1.2, z) + wave(y, x, z * 1.4) * 0.6 > size ? rgb(dark) : null);

export const KINDS = {
  // garden
  puppy: { easy: true, soft: 1.25, coat: 0xe9b06a, belly: 0xfff0d8, ear: ['flop', 0xb9743a], fur: 0.09, tail: 'wag', nose: 'dog', iris: 0x5a3218, tongue: 1, voice: ['dog', 1.25] },
  cat: { coat: 0x9aa3b5, belly: 0xf4f2f0, ear: ['point', 0x9aa3b5], fur: 0.1, tail: 'long', nose: 'cat', iris: 0x9fd43a, slit: 1, paint: stripes(0x5f6880), whiskers: 1, voice: ['cat', 1] },
  bunny: { pace: 'fast', warn: 1.08, soft: 1.05, coat: 0xfff4ea, belly: 0xffffff, ear: ['long', 0xfff4ea], fur: 0.11, tail: 'puff', nose: 'cat', noseC: 0xff8fa8, iris: 0x7a3b52, teeth: 2, voice: ['squeak', 1] },
  // pond
  duck: { warn: 1.05, gap: [1.8, 3.2], coat: 0xffd84a, belly: 0xffe98c, fur: 0.08, wing: 1, beak: ['duck', 0xff8a2a], iris: 0x2b3a5a, tail: 'bird', feet: 0xff8a2a, tuft: 0xffd84a, voice: ['duck', 1.2], headR: [0.66, 0.6, 0.6] },
  goose: { fakes: 0.45, warn: 0.95, gap: [1.4, 2.6], coat: 0xffffff, belly: 0xf3f4f8, fur: 0.07, wing: 1, neck: 0.42, beak: ['duck', 0xff7a1f], iris: 0x1c2333, tail: 'bird', feet: 0xff7a1f, voice: ['goose', 0.9], headR: [0.5, 0.48, 0.5] },
  hedgehog: { up: true, gap: [1.9, 3.1], coat: 0xf2d3aa, belly: 0xfff0d8, ear: ['round', 0xd9a878, 0.6], fur: 0.05, nose: 'dog', iris: 0x2b1a10, spikes: 0x7a5138, voice: ['squeak', 0.8], no: ['head'] },
  frog: { warn: 1, coat: 0x6cc644, belly: 0xe8f59a, fur: 0, bulge: 1, iris: 0xf0b429, slit: 2, wide: 1, voice: ['frog', 0.6], tail: null },
  // farm
  sheep: { gauge: 2.6, coat: 0xfdf6ec, belly: 0xfdf6ec, face: 0x4a3c46, ear: ['flop', 0x4a3c46, 0.62], fur: 0.2, curl: 1, nose: 'cat', noseC: 0xd58aa0, iris: 0xe9b43a, slit: 2, limb: 0x4a3c46, voice: ['sheep', 1] },
  pig: { pace: 'fast', soft: 1.1, coat: 0xffa9bd, belly: 0xffc6d2, ear: ['flop', 0xf48aa4, 0.7], fur: 0, nose: 'pig', iris: 0x3a2230, tail: 'curl', voice: ['pig', 1] },
  cow: { coat: 0xfaf6f0, belly: 0xffe9dc, ear: ['side', 0x3b3138], fur: 0.05, nose: 'cow', horns: ['cow', 0xe9d7b0], iris: 0x3b2418, paint: spots(0x3b3138, 0.45), voice: ['cow', 1.1] },
  bull: { warn: 0.95, coat: 0xb5622e, belly: 0xd98b4a, ear: ['side', 0x9c4f22], fur: 0.22, nose: 'cow', horns: ['bull', 0xf0e2c0], iris: 0x2b1810, fringe: 0xcf7a35, voice: ['cow', 0.6] },
  // jungle
  sloth: { pace: 'slow', warn: 1.15, coat: 0xb49a7a, belly: 0xd8c4a4, face: 0xf0e2c8, mask: 0x6d543c, fur: 0.17, nose: 'dog', iris: 0x2b1a10, sleepy: 1, claws: 0xf0e8d0, voice: ['low', 1.3] },
  tiger: { warn: 0.88, gap: [1.6, 2.8], coat: 0xff9a3c, belly: 0xfff6ea, ear: ['round', 0xff9a3c, 0.8], fur: 0.09, tail: 'long', nose: 'cat', iris: 0xf0c02a, paint: stripes(0x33211f, 9, 0.4, true), whiskers: 1, fangs: 1, voice: ['cat', 0.55] },
  capybara: { easy: true, soft: 0.82, coat: 0xa9713f, belly: 0xc48e58, ear: ['round', 0x8a5a30, 0.42], fur: 0.07, nose: 'capy', iris: 0x24150d, sleepy: 1, orange: 1, voice: ['low', 1.6], headR: [0.62, 0.62, 0.7] },
  lion: { warn: 0.95, coat: 0xf3b95a, belly: 0xffe6b0, ear: ['round', 0xf3b95a, 0.7], fur: 0.07, mane: 0xa8501f, tail: 'long', nose: 'cat', iris: 0xe0902a, whiskers: 1, fangs: 1, voice: ['cat', 0.42] },
  // beach
  puffer: { gauge: 2.9, puffs: 1, coat: 0xffc93c, belly: 0xfffbe8, fur: 0, prick: 0xe8862a, fin: 0xff9a3c, iris: 0x1d4a6a, wide: 1, blob: 1, paint: spots(0xf09a20, 0.7), voice: ['low', 2], no: ['feet'] },
  seal: { soft: 1.05, warn: 0.95, coat: 0x8fa2b4, belly: 0xdfe8ee, fur: 0, nose: 'dog', iris: 0x16202b, whiskers: 1, flip: 1, ball: 1, voice: ['dog', 0.75], tail: 'fluke' },
  crab: { fakes: 0.35, gap: [1.4, 2.6], coat: 0xf2553d, belly: 0xffb18a, fur: 0, stalks: 1, pinch: 1, iris: 0x2b1418, wide: 1, blob: 1, voice: ['squeak', 0.5], no: ['feet'] },
  shark: { warn: 0.9, coat: 0x6f93b5, belly: 0xf6fafc, fur: 0, dorsal: 1, iris: 0x14202c, wide: 1, jaws: 1, flip: 1, voice: ['low', 0.7], tail: 'fluke' },
  // snow
  penguin: { gap: [1.6, 2.9], coat: 0x2f3b52, belly: 0xffffff, face: 0xffffff, fur: 0.05, wing: 1, beak: ['small', 0xffa32a], iris: 0x1c2333, feet: 0xffa32a, voice: ['duck', 0.75], headR: [0.62, 0.58, 0.58] },
  fox: { sly: 1, warn: 0.92, coat: 0xf0752e, belly: 0xffffff, ear: ['point', 0xf0752e, 1.15], tips: 0x3b2420, fur: 0.12, tail: 'bush', nose: 'dog', cheeks: 0xffffff, iris: 0xd9a42a, slit: 1, voice: ['squeak', 0.7] },
  yeti: { warn: 1, coat: 0xeaf6ff, belly: 0xd4ecfb, face: 0x8fc4e8, fur: 0.26, iris: 0x2a5a9a, horns: ['imp', 0x7f8fb8], fangs: 2, voice: ['low', 0.6] },
  // night
  owl: { up: true, gap: [1.7, 2.9], coat: 0x8a6a4c, belly: 0xe8d2a8, face: 0xf4e4c4, fur: 0.1, wing: 1, beak: ['hook', 0xf0b030], big: 1, iris: 0xffc21a, ear: ['tufts', 0x6d5038], feet: 0xf0b030, paint: spots(0x6d5038, 0.65), voice: ['owl', 1] },
  skunk: { stink: 1, warn: 0.92, coat: 0x2a2630, belly: 0x3a3542, ear: ['round', 0x2a2630, 0.55], fur: 0.13, tail: 'plume', stripe: 0xffffff, nose: 'dog', noseC: 0xff9db0, iris: 0x7a4a9a, voice: ['squeak', 0.9] },
  raccoon: { fakes: 0.3, coat: 0x8d8f9c, belly: 0xd3d5de, ear: ['round', 0x5a5c68, 0.7], fur: 0.12, tail: 'ring', mask: 0x33323c, cheeks: 0xf2f3f6, nose: 'dog', iris: 0x3a2a1a, voice: ['squeak', 0.6] },
  bear: { pace: 'slow', warn: 0.95, coat: 0x7a4a2c, belly: 0xb07d4e, ear: ['round', 0x7a4a2c, 0.8], fur: 0.18, nose: 'dog', iris: 0x24140c, sleepy: 1, nightcap: 1, voice: ['low', 0.55] },
  // dinosaurs
  dino: { warn: 0.95, gap: [1.6, 2.7], coat: 0x59c08a, belly: 0xf0f0b0, fur: 0, frill: 0xf08a4a, horns: ['tri', 0xfff3d6], nose: 'dots', iris: 0xd9582a, wide: 1, tail: 'dino', voice: ['low', 0.9] },
  dragon: { gauge: 2.7, fire: 1, coat: 0xd9486a, belly: 0xffd98a, fur: 0, bat: 0xa02a55, horns: ['imp', 0xffe2a0], crest: 0xffb03a, nose: 'dots', iris: 0xffd02a, slit: 1, tail: 'dino', voice: ['low', 1.1] },
  mammoth: { pace: 'fast', soft: 0.95, coat: 0x8a5232, belly: 0xa96b42, ear: ['round', 0x7a4528, 1.1], fur: 0.24, trunk: 1, tusks: 1, iris: 0x2b1810, voice: ['cow', 0.5] },
  trex: { warn: 0.88, coat: 0x7ab648, belly: 0xf3edb5, fur: 0, jaws: 1, crest: 0x4a8a3a, nose: 'dots', iris: 0xf0c02a, slit: 1, tiny: 1, wide: 1, tail: 'dino', voice: ['low', 0.45] },
  // moon
  alien: { up: true, warn: 0.95, gap: [1.5, 2.5], coat: 0x8f6bf0, belly: 0xc9f56a, fur: 0.07, antenna: 0xc9f56a, eyes3: 1, iris: 0x18e0c0, wide: 1, voice: ['alien', 1] },
  bat: { gap: [1.3, 2.4], warn: 0.95, coat: 0x54407a, belly: 0x9d82c8, ear: ['point', 0x54407a, 1.35], fur: 0.13, bat: 0x3a2a58, nose: 'pig', noseC: 0x9d6a9a, fangs: 1, iris: 0xffb52a, voice: ['squeak', 1.3] },
  moon: { warn: 0.88, gap: [1.5, 2.6], coat: 0xfff0b8, belly: 0xfff6d4, fur: 0.16, blob: 1, craters: 0xe8d28a, iris: 0x3a5ac8, glow: 1, wide: 1, voice: ['low', 0.4], no: ['feet'] },
};
export const rgbOf = rgb; export const mixOf = lerp;

// Not animals at all. Petting one is a mistake; the longer you play the better they dress up.
export const FOOLS = ['mop', 'cactus', 'boss', 'toy'];
export const BOSS = { fool: { gap: [9, 9], warn: 1 } };
// cast: who lives here; boss: the big one at the end
export const PLACES = [
  { id: 'garden', cast: ['puppy', 'cat', 'bunny'], boss: 'cat', fools: ['mop'] },
  { id: 'pond', cast: ['duck', 'goose', 'hedgehog'], boss: 'frog', fools: ['mop', 'cactus'] },
  { id: 'farm', cast: ['sheep', 'pig', 'cow'], boss: 'bull', fools: ['mop', 'boss'] },
  { id: 'jungle', cast: ['sloth', 'tiger', 'capybara'], boss: 'lion', fools: ['cactus', 'boss'] },
  { id: 'beach', cast: ['puffer', 'seal', 'crab'], boss: 'shark', fools: ['toy', 'mop'] },
  { id: 'snow', cast: ['penguin', 'fox', 'puppy'], boss: 'yeti', fools: ['boss', 'toy'] },
  { id: 'night', cast: ['owl', 'skunk', 'raccoon'], boss: 'bear', fools: ['toy', 'cactus'] },
  { id: 'dino', cast: ['dino', 'dragon', 'mammoth'], boss: 'trex', fools: ['toy', 'boss'] },
  { id: 'moon', cast: ['alien', 'bat', 'bunny'], boss: 'moon', fools: ['toy', 'mop'] },
];
