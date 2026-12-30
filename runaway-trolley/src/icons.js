// Small vector icons for the upgrade cards and the HUD buttons.
import { INK, rr } from './items.js';

export function drawUpIcon(c, id, s) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const lw = s * 0.14;
  if (id === 'turn') {
    c.strokeStyle = INK; c.lineWidth = s * 0.28; c.beginPath(); c.arc(0, 0, s * 0.72, 0, 6.2832); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = s * 0.12; c.beginPath(); c.arc(0, 0, s * 0.72, 0, 6.2832); c.stroke();
    c.strokeStyle = INK; c.lineWidth = lw;
    for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * s * 0.68, Math.sin(a) * s * 0.68); c.stroke(); }
    c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, 0, s * 0.26, 0, 6.2832); c.fill(); c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.stroke();
  } else if (id === 'grip') {
    c.fillStyle = '#333a48'; c.beginPath(); c.arc(0, 0, s * 0.74, 0, 6.2832); c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    c.fillStyle = '#8a94a6'; c.beginPath(); c.arc(0, 0, s * 0.34, 0, 6.2832); c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = lw * 0.7;
    for (let i = 0; i < 8; i++) { const a = i * 0.785; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48); c.lineTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72); c.stroke(); }
  } else if (id === 'speed') {
    c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(s * 0.14, -s * 0.9); c.lineTo(-s * 0.5, s * 0.1); c.lineTo(-s * 0.06, s * 0.1); c.lineTo(-s * 0.18, s * 0.9); c.lineTo(s * 0.55, -s * 0.16); c.lineTo(s * 0.1, -s * 0.16); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
  } else if (id === 'wobble') {
    c.fillStyle = '#ff6b4a'; c.beginPath(); c.moveTo(-s * 0.78, -s * 0.42); c.lineTo(s * 0.78, -s * 0.42); c.lineTo(s * 0.58, s * 0.62); c.lineTo(-s * 0.58, s * 0.62); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = lw * 0.7;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.34, -s * 0.36); c.lineTo(i * s * 0.26, s * 0.56); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.moveTo(0, -s * 0.42); c.lineTo(0, -s * 0.78); c.stroke();
    c.fillStyle = '#ffd23a'; c.fillRect(-s * 0.3, -s * 0.86, s * 0.6, s * 0.16);
  } else if (id === 'magnet') {
    c.strokeStyle = '#ef3b4e'; c.lineWidth = s * 0.36; c.beginPath(); c.arc(0, s * 0.05, s * 0.56, Math.PI, 0); c.stroke();
    c.fillStyle = '#ef3b4e'; c.fillRect(-s * 0.74, s * 0.02, s * 0.36, s * 0.42); c.fillRect(s * 0.38, s * 0.02, s * 0.36, s * 0.42);
    c.fillStyle = '#fff'; c.fillRect(-s * 0.74, s * 0.44, s * 0.36, s * 0.22); c.fillRect(s * 0.38, s * 0.44, s * 0.36, s * 0.22);
    c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.strokeRect(-s * 0.74, s * 0.44, s * 0.36, s * 0.22); c.strokeRect(s * 0.38, s * 0.44, s * 0.36, s * 0.22);
  } else if (id === 'combo') {
    c.strokeStyle = INK; c.lineWidth = s * 0.26;
    for (let i = 0; i < 3; i++) { const x = -s * 0.5 + i * s * 0.45; c.beginPath(); c.moveTo(x - s * 0.12, -s * 0.52); c.lineTo(x + s * 0.24, 0); c.lineTo(x - s * 0.12, s * 0.52); c.stroke(); }
    c.strokeStyle = '#ffd23a'; c.lineWidth = s * 0.1;
    for (let i = 0; i < 3; i++) { const x = -s * 0.5 + i * s * 0.45; c.beginPath(); c.moveTo(x - s * 0.12, -s * 0.52); c.lineTo(x + s * 0.24, 0); c.lineTo(x - s * 0.12, s * 0.52); c.stroke(); }
  } else {
    c.save(); c.rotate(0.2);
    rr(c, -s * 0.36, -s * 0.74, s * 0.72, s * 1.48, s * 0.16); c.fillStyle = '#ef3b4e'; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    rr(c, -s * 0.36, -s * 0.16, s * 0.72, s * 0.32, 0); c.fillStyle = '#fff4e0'; c.fill();
    const b = [[-0.12, -0.5, 0.09], [0.16, -0.34, 0.07], [-0.2, 0.34, 0.08], [0.14, 0.5, 0.06]];
    for (const q of b) { c.beginPath(); c.arc(q[0] * s, q[1] * s, q[2] * s, 0, 6.2832); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
  }
  c.restore();
}
