// The trick sheep, in the order a player meets them. `size` is the drawn
// width; `glow` colours the halo that marks them out from the plain flock.
export const TRICKS = [
  { kind: 'popcorn', name: 'POPCORN!', size: 138, glow: '255,214,120' },
  { kind: 'giant_sheep', name: 'BIG BAA!', size: 250, glow: '214,200,255' },
  { kind: 'disco', name: 'DISCO!', size: 138, glow: '255,120,220' },
  { kind: 'thunder', name: 'STORMY!', size: 138, glow: '255,240,90' },
  { kind: 'rocket', name: 'ROCKET!', size: 150, glow: '255,130,80' },
  { kind: 'snooze', name: 'SNOOZY!', size: 138, glow: '150,220,255' },
  { kind: 'midas', name: 'KING!', size: 142, glow: '255,205,60' },
  { kind: 'rainbow', name: 'RAINBOW!', size: 138, glow: '160,255,190' },
];

export const FIRST_TRICKS = 3;
export const trickOf = (kind) => TRICKS.find((t) => t.kind === kind);

const shuffle = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// Open tricks never caught, in the order they will turn up: the newest leads,
// so every early run starts with something new.
export function uncaught(open, flock) {
  const kinds = TRICKS.slice(0, open).map((t) => t.kind).filter((k) => !flock[k]);
  return open > FIRST_TRICKS ? kinds.reverse() : kinds;
}

// Tonight's flock: uncaught tricks, then the rest in a random order.
export function lineup(open, flock) {
  return [...uncaught(open, flock), ...shuffle(TRICKS.slice(0, open).map((t) => t.kind).filter((k) => flock[k]))];
}
