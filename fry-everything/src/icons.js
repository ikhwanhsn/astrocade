// Small drawings for the buttons.
const s = (body, box = '0 0 64 64') => '<svg viewBox="' + box + '" fill="none" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
const line = 'stroke="#fff" stroke-width="7"';
export const ICONS = {
  pause: s('<path d="M22 14v36M42 14v36" stroke="#fff" stroke-width="11"/>'),
  sound: s('<path d="M8 24h12l16-13v42L20 40H8z" fill="#fff"/><path d="M45 22q8 10 0 20M52 14q15 18 0 36" ' + line + ' stroke-width="5"/>'),
  music: s('<path d="M22 48V14l30-6v34" ' + line + '/><circle cx="15" cy="48" r="9" fill="#fff"/><circle cx="45" cy="42" r="9" fill="#fff"/>'),
  buzz: s('<rect x="20" y="8" width="24" height="48" rx="6" fill="#fff"/><path d="M10 22v20M54 22v20" ' + line + ' stroke-width="6"/>'),
  cup: s('<path d="M18 10h28v14q0 16-14 18-14-2-14-18zM32 42v10M20 54h24" ' + line + '/><path d="M18 16H8q0 14 12 14M46 16h10q0 14-12 14" ' + line + ' stroke-width="5"/>'),
  camera: s('<path d="M6 20h13l5-8h16l5 8h13v34H6z" fill="#fff"/><circle cx="32" cy="36" r="11" fill="#3a1d2a"/><circle cx="32" cy="36" r="5" fill="#8adfff"/>'),
  coin: s('<circle cx="32" cy="32" r="27" fill="#ffc21e" stroke="#a85a10" stroke-width="5"/><circle cx="32" cy="32" r="17" fill="#ffe27a"/><path d="M32 22v20M26 27q6-5 12 0-2 5-6 5-6 1-6 5 6 5 12 0" stroke="#a85a10" stroke-width="4"/>'),
  hand: s('<path d="M24 58q-12-14-15-22 4-6 11 2V13q0-6 5-6t5 6v16l18 4q7 2 6 10l-3 15z" fill="#fff" stroke="#3a1d2a" stroke-width="4"/>'),
  mouth: s('<circle cx="32" cy="32" r="27" fill="#f0b080" stroke="#3a1d2a" stroke-width="5"/><circle cx="23" cy="23" r="4" fill="#3a1d2a"/><circle cx="41" cy="23" r="4" fill="#3a1d2a"/><path d="M17 34h30q-1 17-15 17T17 34z" fill="#7a1a2c"/><path d="M25 46q7-6 14 0-3 5-7 5t-7-5z" fill="#ff8a8a"/>'),
  ladle: s('<circle cx="24" cy="40" r="17" stroke="#fff" stroke-width="6"/><path d="M14 34h20M12 42h24M18 28v24M28 27v26" stroke="#fff" stroke-width="3"/><path d="M36 28L56 8" stroke="#ffd08a" stroke-width="8"/>'),
  pour: s('<path d="M10 28q-2 26 22 26t22-26z" fill="#ff8a4a" stroke="#fff" stroke-width="5"/><circle cx="20" cy="20" r="9" fill="#ffe2a0" stroke="#a85a10" stroke-width="3"/><circle cx="42" cy="20" r="9" fill="#ffe2a0" stroke="#a85a10" stroke-width="3"/><circle cx="31" cy="13" r="9" fill="#ffd070" stroke="#a85a10" stroke-width="3"/>'),
  spice: s('<path d="M20 22h24l5 34H15z" fill="#fff"/><path d="M20 22q0-14 12-14t12 14z" fill="#ff4a4a"/><circle cx="27" cy="15" r="2" fill="#fff"/><circle cx="35" cy="14" r="2" fill="#fff"/><circle cx="32" cy="38" r="9" fill="#ffc21e" stroke="#a85a10" stroke-width="3"/>'),
  left: s('<path d="M40 12L18 32l22 20" ' + line + '/>'), right: s('<path d="M24 12l22 20-22 20" ' + line + '/>'),
};
