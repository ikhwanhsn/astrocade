// Simulated players of different skill. Each decides from a snapshot of the game that is `delay` seconds old
// (about 0.3 s for a casual player), and sometimes slips.
export const SKILLS = {
  clumsy:   { delay: 0.55, hold: 0.0, slip: 0.30, slipFor: 0.34, upg: ['heart', 'chew', 'teacher', 'grace', 'bonus'] },
  newcomer: { delay: 0.42, hold: 0.0, slip: 0.14, slipFor: 0.26, upg: ['heart', 'chew', 'teacher', 'grace', 'bonus'] },
  casual:   { delay: 0.30, hold: 0.04, slip: 0.05, slipFor: 0.2, upg: ['chew', 'teacher', 'heart', 'grace', 'bonus'] },
  good:     { delay: 0.16, hold: 0.02, slip: 0.01, slipFor: 0.15, upg: ['chew', 'teacher', 'grace', 'bonus', 'heart'] },
};
export function makeBrain(skill, seed) {
  const sk = SKILLS[skill] || SKILLS.casual;
  let rnd = (seed || 12345) >>> 0; const rand = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; };
  let slipT = 0;
  return function think(s, dt) {
    if (!s || s.phase !== 'play') return false;
    if (slipT > 0) { slipT -= dt; return true; }
    if (s.eyesOn) { if (rand() < sk.slip * dt) { slipT = sk.slipFor * (0.6 + rand() * 0.8); return true; } return false; }
    if (s.ts === 'turn' || s.ts === 'peekTurn') return s.warnLeft > sk.hold;
    return true;
  };
}
