// The collectable trolleys. Each one handles a little differently: that is the point of collecting them.
export const TROLLEYS = [
  { id: 'classic', en: 'Classic Trolley', idn: 'Troli Klasik', need: 0, shape: 'basket', body: '#ff6b4a', trim: '#fff4e0', wheel: '#2a1a30', speed: 1, turn: 1, grip: 1, wob: 1 },
  { id: 'mini', en: 'Mini Trolley', idn: 'Troli Mini', need: 4, shape: 'mini', body: '#33b6ff', trim: '#fff4e0', wheel: '#2a1a30', speed: 0.93, turn: 1.25, grip: 1.06, wob: 1.05 },
  { id: 'tall', en: 'Double-Decker', idn: 'Troli Tingkat Dua', need: 9, shape: 'tall', body: '#ffd23a', trim: '#2a1a30', wheel: '#2a1a30', speed: 1.09, turn: 0.96, grip: 0.82, wob: 1.3 },
  { id: 'garden', en: 'Garden Cart', idn: 'Gerobak Kebun', need: 15, shape: 'cart', body: '#57c95a', trim: '#fff4e0', wheel: '#4a3524', speed: 0.98, turn: 0.9, grip: 1.3, wob: 0.85 },
  { id: 'icecream', en: 'Ice-Cream Cart', idn: 'Troli Es Krim', need: 22, shape: 'basket', body: '#ff8fc8', trim: '#fff4e0', wheel: '#7a4a2a', speed: 1.05, turn: 1.1, grip: 0.7, wob: 1.05 },
  { id: 'luggage', en: 'Luggage Cart', idn: 'Troli Koper', need: 30, shape: 'flat', body: '#8f6bff', trim: '#ffd23a', wheel: '#2a1a30', speed: 1.13, turn: 0.84, grip: 1.15, wob: 0.95 },
  { id: 'tub', en: 'Bathtub Racer', idn: 'Bak Mandi Balap', need: 39, shape: 'tub', body: '#e8f6ff', trim: '#3b9be8', wheel: '#2a1a30', speed: 1.16, turn: 1.18, grip: 0.66, wob: 1.05 },
  { id: 'rocket', en: 'Rocket Trolley', idn: 'Troli Roket', need: 50, shape: 'rocket', body: '#ff4a4a', trim: '#fff4e0', wheel: '#2a1a30', speed: 1.26, turn: 1.0, grip: 0.86, wob: 1.1 },
];
export function trolleyById(id) { return TROLLEYS.find((t) => t.id === id) || TROLLEYS[0]; }

// Draws the trolley from above, pointing along +x. {c} is the 2D context already moved to the trolley.
import { rr, INK, drawItem } from './items.js';

export function drawTrolley(c, def, o) {
  const steer = o.steer || 0, tip = o.tip || 0, t = o.t || 0;
  c.lineJoin = 'round';
  // wheels
  const wheel = (x, y, turn) => {
    c.save(); c.translate(x, y); if (turn) c.rotate(steer * 0.55);
    c.fillStyle = def.wheel; rr(c, -7, -4.5, 14, 9, 4); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.restore();
  };
  if (def.shape === 'tub') {
    wheel(-16, -25, false); wheel(-16, 25, false); wheel(15, -24, true); wheel(15, 24, true);
    c.beginPath(); c.ellipse(0, 0, 33, 25, 0, 0, 6.2832); c.fillStyle = def.body; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.ellipse(1, 0, 25, 18, 0, 0, 6.2832); c.fillStyle = def.trim; c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-9, -7, 10, 4, 0.4, 0, 6.2832); c.fill();
    // rubber duck
    c.save(); c.translate(4, 0); c.fillStyle = '#ffd934'; c.beginPath(); c.arc(0, 0, 9, 0, 6.2832); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(8, -3); c.lineTo(15, 0); c.lineTo(8, 3); c.closePath(); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(4, -2, 1.6, 0, 6.3); c.fill(); c.restore();
  } else {
    wheel(-17, -24, false); wheel(-17, 24, false); wheel(16, -23, true); wheel(16, 23, true);
    if (def.shape === 'rocket') {
      c.fillStyle = def.body;
      c.beginPath(); c.moveTo(40, 0); c.lineTo(8, -20); c.lineTo(-26, -20); c.lineTo(-26, 20); c.lineTo(8, 20); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#fff4e0'; rr(c, -22, -14, 16, 28, 5); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#ff4a4a'; c.beginPath(); c.moveTo(-18, -20); c.lineTo(-34, -30); c.lineTo(-26, -8); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-18, 20); c.lineTo(-34, 30); c.lineTo(-26, 8); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#5fd0ff'; c.beginPath(); c.arc(20, 0, 8, 0, 6.2832); c.fill(); c.stroke();
    } else if (def.shape === 'cart') {
      c.fillStyle = def.body; rr(c, -27, -21, 56, 42, 8); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.strokeStyle = 'rgba(42,26,48,.35)'; c.lineWidth = 2.5;
      for (let i = -14; i <= 14; i += 14) { c.beginPath(); c.moveTo(i, -18); c.lineTo(i, 18); c.stroke(); }
      c.fillStyle = def.trim; rr(c, -35, -24, 8, 48, 4); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
    } else if (def.shape === 'flat') {
      c.fillStyle = def.body; rr(c, -30, -17, 62, 34, 6); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = def.trim; rr(c, 24, -15, 9, 30, 3); c.fill(); c.stroke();
      c.fillStyle = '#e8b24a'; rr(c, -22, -12, 18, 24, 3); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#ff8fc8'; rr(c, -1, -11, 17, 22, 3); c.fill(); c.stroke();
    } else if (def.shape === 'tall') {
      c.fillStyle = '#ffb23a'; rr(c, -21, -19, 46, 38, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
      c.fillStyle = def.body; rr(c, -26, -22, 52, 44, 8); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.strokeStyle = 'rgba(42,26,48,.25)'; c.lineWidth = 2.5;
      for (let i = -14; i <= 14; i += 14) { c.beginPath(); c.moveTo(i, -20); c.lineTo(i, 20); c.stroke(); }
      c.beginPath(); c.moveTo(-24, 0); c.lineTo(24, 0); c.stroke();
      c.fillStyle = def.trim; rr(c, -35, -25, 8, 50, 4); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
    } else {
      const hw = def.shape === 'mini' ? 17 : 21, len = def.shape === 'mini' ? 22 : 26;
      c.fillStyle = def.body; rr(c, -len, -hw, len * 2, hw * 2, 8); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.strokeStyle = 'rgba(42,26,48,.22)'; c.lineWidth = 2.5;
      for (let i = -len + 10; i < len; i += 11) { c.beginPath(); c.moveTo(i, -hw + 3); c.lineTo(i, hw - 3); c.stroke(); }
      for (let j = -hw + 11; j < hw; j += 11) { c.beginPath(); c.moveTo(-len + 3, j); c.lineTo(len - 3, j); c.stroke(); }
      c.fillStyle = def.trim; rr(c, -len - 10, -hw - 4, 8, hw * 2 + 8, 4); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
      c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-len - 3, -hw + 4); c.lineTo(-len - 10, -hw + 2); c.moveTo(-len - 3, hw - 4); c.lineTo(-len - 10, hw - 2); c.stroke();
    }
  }
  // cargo peeking out of the basket
  if (o.cargo && o.cargo.length) {
    const n = Math.min(5, o.cargo.length);
    for (let i = 0; i < n; i++) {
      const k = o.cargo[o.cargo.length - 1 - i];
      const s = def.shape === 'mini' ? 7 : 8.5;
      drawItem(c, k.type, -4 + (k.ox || 0) * 0.7, (k.oy || 0) * 0.9, s, 0);
    }
  }
  // face
  const wob = o.wob || 0;
  const blink = (Math.sin(t * 1.7) > 0.985) ? 0.15 : 1;
  if (tip > 0) {
    // dizzy X eyes
    c.strokeStyle = INK; c.lineWidth = 3.2;
    for (const sy of [-8, 8]) { c.beginPath(); c.moveTo(12, sy - 5); c.lineTo(22, sy + 5); c.moveTo(22, sy - 5); c.lineTo(12, sy + 5); c.stroke(); }
  } else {
    for (const sy of [-8, 8]) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(15, sy, 6.6, 0, 6.2832); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke();
      if (blink > 0.5) {
        const px = 15 + steer * 2.4 + Math.max(-1.5, Math.min(1.5, (o.vl || 0) * 0.006));
        c.fillStyle = INK; c.beginPath(); c.arc(px, sy, 3.1, 0, 6.2832); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(px + 1, sy - 1, 1.1, 0, 6.2832); c.fill();
      } else { c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(10, sy); c.lineTo(20, sy); c.stroke(); }
    }
    // mouth: nervous smile, bigger when wobbling
    c.strokeStyle = INK; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath();
    if (wob > 0.55) { c.arc(24, 3, 4, 0, 6.2832); } else { c.moveTo(22, -3); c.quadraticCurveTo(26, 2, 22, 5); }
    c.stroke();
  }
  // boost flames
  if (o.boost && !tip) {
    const f = 0.7 + Math.sin(t * 42) * 0.3;
    c.fillStyle = 'rgba(255,180,40,.95)';
    c.beginPath(); c.moveTo(-32, -10); c.lineTo(-32 - 34 * f, 0); c.lineTo(-32, 10); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,245,170,.95)';
    c.beginPath(); c.moveTo(-32, -5); c.lineTo(-32 - 18 * f, 0); c.lineTo(-32, 5); c.closePath(); c.fill();
  }
  // squeak lines when the caster is working hard
  if (Math.abs(steer) > 0.65 && (o.sp || 0) > 180 && !tip) {
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const a = (i ? 1 : -1) * (0.6 + 0.18 * Math.sin(t * 30 + i)); c.beginPath(); c.arc(15, 0, 30 + i * 6, a - 0.2, a + 0.2); c.stroke(); }
  }
}
