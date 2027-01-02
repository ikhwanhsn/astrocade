const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const ICONS = {
  sound: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'),
  mute: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>'),
  back: svg('<path d="m14.5 5-7 7 7 7"/>'),
  again: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.8 3.6v4.2h-4.2"/>'),
  home: svg('<path d="m4 11 8-7 8 7"/><path d="M6.5 9.5V20h11V9.5"/>'),
  share: svg('<path d="M12 15V4m0 0L8 8m4-4 4 4"/><path d="M5 13v6.5h14V13"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4m0 13.6v2.4M2.8 12h2.4m13.6 0h2.4M5.5 5.5l1.7 1.7m9.6 9.6 1.7 1.7m0-13-1.7 1.7m-9.6 9.6-1.7 1.7"/>'),
  stones: svg('<ellipse cx="12" cy="18" rx="7.5" ry="3"/><ellipse cx="12" cy="12" rx="5.2" ry="2.8"/><ellipse cx="12" cy="6.6" rx="3" ry="2.4"/>'),
  anchor: svg('<circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V21M8.5 11h7M4.5 13.5c0 4.5 3.5 7.5 7.5 7.5s7.5-3 7.5-7.5M4.5 13.5 3 16m1.5-2.5L7 15m12.5-1.5L21 16m-1.5-2.5L17 15"/>'),
  gem: svg('<path d="M7 4.5h10l4 5.5-9 10-9-10z"/><path d="M3 10h18M9.5 10 12 20l2.5-10L12 4.5z"/>'),
  map: svg('<path d="m3 18 6-10 4.2 7 2.3-3.6L21 18z"/><circle cx="17" cy="6" r="1.8"/>'),
  lock: svg('<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
  flame: svg('<path d="M12 3c.6 3.6 5.5 5.6 5.5 10.8A5.6 5.6 0 0 1 12 20a5.6 5.6 0 0 1-5.5-6.2c0-2 1-3.4 2-4.4.3 1.6 1 2.3 1.8 2.6C10 8.5 10.5 5.5 12 3z"/>'),
  hand: svg('<path d="M9 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v1.5m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.8a5 5 0 0 1-4-2l-3-4.2a1.5 1.5 0 0 1 2.3-1.9L9 14.5"/>'),
};
