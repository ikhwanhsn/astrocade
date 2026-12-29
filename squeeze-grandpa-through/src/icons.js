// Icons drawn for this game on a 64 grid.
const svg = (s) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + s + '</svg>';
export const ICONS = {
  gear: svg('<path d="M28 5h8l2 8 6 3 8-3 5 7-5 6v7l5 6-5 7-8-3-6 3-2 8h-8l-2-8-6-3-8 3-5-7 5-6v-7l-5-6 5-7 8 3 6-3z" fill="#fff"/><circle cx="32" cy="30" r="8" fill="#38407e"/>'),
  pause: svg('<rect x="15" y="12" width="12" height="40" rx="5" fill="#fff"/><rect x="37" y="12" width="12" height="40" rx="5" fill="#fff"/>'),
  cup: svg('<path d="M18 8h28v14c0 12-6 20-14 20s-14-8-14-20z" fill="#ffd257"/><path d="M18 13H8c0 11 4 16 12 17M46 13h10c0 11-4 16-12 17" stroke="#ffd257" stroke-width="5" fill="none"/><path d="M28 40h8v9h9v7H19v-7h9z" fill="#ffd257"/>'),
  back: svg('<path d="M40 10 18 32l22 22" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  share: svg('<path d="M32 6v32M20 17 32 6l12 11" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 30v24h36V30" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  sound: svg('<path d="M8 24h11l15-13v42L19 40H8z" fill="#fff"/><path d="M43 22c5 6 5 14 0 20M50 14c10 11 10 25 0 36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'),
  music: svg('<path d="M22 12 52 6v36" stroke="#fff" stroke-width="6" fill="none"/><path d="M22 12v38" stroke="#fff" stroke-width="6"/><circle cx="15" cy="50" r="9" fill="#fff"/><circle cx="45" cy="43" r="9" fill="#fff"/>'),
  buzz: svg('<rect x="20" y="8" width="24" height="48" rx="5" fill="#fff"/><path d="M11 22v20M53 22v20M4 27v10M60 27v10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'),
  bin: svg('<path d="M14 18h36l-4 40H18zM10 10h44v7H10zM25 5h14v6H25z" fill="#fff"/>'),
  hand: svg('<path d="M24 34V12c0-7 9-7 9 0v16l14 4c6 2 7 6 6 11l-3 15H27L12 42c-4-5 2-10 7-6z" fill="#fff" stroke="#29306b" stroke-width="3" stroke-linejoin="round"/>'),
  lock: svg('<rect x="14" y="28" width="36" height="28" rx="7" fill="#fff"/><path d="M21 28v-8a11 11 0 0 1 22 0v8" stroke="#fff" stroke-width="6" fill="none"/>'),
  star: svg('<path d="M32 5l8 17 19 3-14 13 4 19-17-9-17 9 4-19L5 25l19-3z" fill="#ffc92e" stroke="#2a1a30" stroke-width="3"/>'),
  day: svg('<rect x="8" y="12" width="48" height="44" rx="7" fill="#fff" stroke="#2a1a30" stroke-width="4"/><path d="M8 19c0-4 3-7 7-7h34c4 0 7 3 7 7v7H8z" fill="#ef4b4b" stroke="#2a1a30" stroke-width="4"/><path d="M20 6v10M44 6v10" stroke="#2a1a30" stroke-width="5" stroke-linecap="round"/><path d="M32 30l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#ffc92e"/>'),
  map: svg('<path d="M32 58C16 40 12 32 12 24a20 20 0 0 1 40 0c0 8-4 16-20 34z" fill="#ef4b4b" stroke="#2a1a30" stroke-width="4"/><circle cx="32" cy="24" r="8" fill="#fff"/>'),
  hat: svg('<path d="M10 44h44v9H10z" fill="#fff"/><path d="M17 44V16c0-8 30-8 30 0v28z" fill="#fff"/><path d="M17 34h30v7H17z" fill="#ef4b4b"/>'),
  book: svg('<path d="M10 10h18c3 0 4 2 4 4v42c0-3-2-5-5-5H10zM54 10H36c-3 0-4 2-4 4v42c0-3 2-5 5-5h17z" fill="#fff"/><path d="M41 21l2.500 5 5.500.8-4 4 1 5.500-5-2.600-5 2.600 1-5.500-4-4 5.500-.8z" fill="#ffc92e"/>'),
  again: svg('<path d="M50 24A20 20 0 1 0 52 36" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M56 8v20H36z" fill="#fff"/>'),
};
