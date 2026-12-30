// The yeti: a round, fluffy, extremely dyeable creature drawn with canvas paths.
// opt = { fur:[r,g,b], pose, t, look:[dx,dy], mood:'idle'|'happy'|'sad', squash }
import { rgbToCss, shade } from './paint.js';

function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
const WHITE = [1, 1, 1], BLACK = [0.08, 0.06, 0.14];

function arm(ctx, sx, sy, hx, hy, w, col, shadeCol) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = shadeCol; ctx.lineWidth = w + 6;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + hx) / 2 + (hx - sx) * 0.15, (sy + hy) / 2 + 26, hx, hy); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + hx) / 2 + (hx - sx) * 0.15, (sy + hy) / 2 + 26, hx, hy); ctx.stroke();
  // hand
  ctx.fillStyle = col; ctx.strokeStyle = shadeCol; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(hx, hy, w * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.arc(hx - w * 0.16, hy - w * 0.2, w * 0.24, 0, Math.PI * 2); ctx.fill();
}

export function drawYeti(ctx, cx, cy, s, o) {
  const fur = o.fur || [0.97, 0.97, 0.99];
  const pose = o.pose || 'idle';
  const t = o.t || 0;
  const mood = o.mood || 'idle';
  const look = o.look || [0, 0];
  const light = mix(fur, WHITE, 0.3), dark = mix(fur, BLACK, 0.2);
  const col = rgbToCss(fur), hi = rgbToCss(light), lo = rgbToCss(dark), gloss = rgbToCss(mix(fur, WHITE, 0.55));

  // motion by pose
  let bob = Math.sin(t * 2.2) * 5, sway = 0, armL = [-150, 92], armR = [150, 92], handL = null, handR = null;
  let eyes = 'open', mouth = mood === 'sad' ? 'wobble' : 'smile', jump = 0;
  if (pose === 'stretch') { bob = Math.sin(t * 2.6) * 6; armL = [-128, -186 + Math.sin(t * 5) * 14]; armR = [128, -186 + Math.cos(t * 5) * 14]; eyes = 'closed'; mouth = 'yawn'; }
  else if (pose === 'snowball') { bob = Math.sin(t * 3) * 6; armR = [126, -168]; armL = [-158, 46]; mouth = 'big'; }
  else if (pose === 'tea') { bob = Math.sin(t * 2) * 3; armL = [-156, 6]; armR = [150, 70]; mouth = 'smile'; }
  else if (pose === 'disco') { sway = Math.sin(t * 5) * 0.08; bob = Math.abs(Math.sin(t * 5)) * -10; armL = [-130, -176 + Math.sin(t * 6) * 10]; armR = [156, -34 + Math.sin(t * 6) * 18]; mouth = 'big'; }
  else if (pose === 'rush') { bob = Math.abs(Math.sin(t * 9)) * -12; armR = [176, 30]; armL = [-150, -60 + Math.sin(t * 9) * 18]; mouth = 'big'; }
  else if (pose === 'surf') { sway = Math.sin(t * 1.8) * 0.1; armL = [-176, -70 + Math.sin(t * 1.8) * 14]; armR = [176, -70 - Math.sin(t * 1.8) * 14]; mouth = 'smile'; }
  else if (pose === 'space') { bob = Math.sin(t * 1.4) * 14 - 20; armL = [-160, -40 + Math.sin(t * 1.4) * 14]; armR = [160, -40 - Math.sin(t * 1.4) * 14]; mouth = 'yawn'; }
  else if (pose === 'date') { bob = Math.sin(t * 2.4) * 5; armL = [-152, 2 + Math.sin(t * 2.4) * 6]; armR = [152, -60 + Math.sin(t * 4) * 16]; mouth = 'smile'; }
  else if (pose === 'star') { bob = Math.sin(t * 3.2) * 6; armL = [-150, -120 + Math.sin(t * 6) * 22]; armR = [148, -30]; mouth = 'big'; }
  else if (pose === 'birthday') { bob = Math.abs(Math.sin(t * 2.6)) * -8; armL = [-150, -20]; armR = [150, -90]; mouth = 'big'; }
  else if (mood === 'idle') { armL = [-154, 96 + Math.sin(t * 2.2) * 4]; armR = [154, 96 + Math.sin(t * 2.2 + 1) * 4]; }

  ctx.save();
  ctx.translate(cx, cy + bob + jump);
  ctx.rotate(sway);
  ctx.scale(s, s);

  // shadow
  ctx.fillStyle = 'rgba(20,10,40,.18)';
  ctx.beginPath(); ctx.ellipse(0, 196, 150, 26, 0, 0, Math.PI * 2); ctx.fill();

  // surfboard under the feet
  if (pose === 'surf') {
    ctx.save(); ctx.rotate(-0.12);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(0, 188, 196, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8f5c'; ctx.beginPath(); ctx.ellipse(0, 188, 150, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // feet
  for (const sx of [-72, 72]) {
    ctx.fillStyle = lo; ctx.beginPath(); ctx.ellipse(sx, 158, 58, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sx, 152, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.ellipse(sx - 16, 142, 16, 8, -0.3, 0, Math.PI * 2); ctx.fill();
  }

  // horns
  for (const sx of [-62, 62]) {
    ctx.fillStyle = '#f1e2c4'; ctx.strokeStyle = '#c7ad83'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx - 16, -172); ctx.quadraticCurveTo(sx * 1.34, -232, sx * 1.1, -252); ctx.quadraticCurveTo(sx * 0.94, -214, sx + 16, -172); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // arms go behind the body when raised, in front otherwise
  const armsBehind = armL[1] < -40 || armR[1] < -40;
  const drawArms = () => {
    arm(ctx, -108, 4, armL[0], armL[1], 46, col, lo);
    arm(ctx, 108, 4, armR[0], armR[1], 46, col, lo);
  };
  if (armsBehind) drawArms();

  // fluffy body: scalloped outline
  ctx.fillStyle = lo;
  ctx.beginPath();
  const N = 30;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rx = 148 + Math.cos(a * 15) * 6, ry = 162 + Math.cos(a * 15) * 6;
    const px = Math.cos(a) * rx, py = Math.sin(a) * ry - 4;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  // fluffy bumps
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bx = Math.cos(a) * 146, by = Math.sin(a) * 158 - 4;
    ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createRadialGradient(-46, -70, 20, 0, 0, 230);
  g.addColorStop(0, hi); g.addColorStop(0.62, col); g.addColorStop(1, lo);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -4, 142, 156, 0, 0, Math.PI * 2); ctx.fill();
  // belly
  ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.beginPath(); ctx.ellipse(0, 46, 84, 94, 0, 0, Math.PI * 2); ctx.fill();

  if (!armsBehind) drawArms();

  // face
  const fy = -62;
  // cheeks
  ctx.fillStyle = 'rgba(255,120,140,.3)'; ctx.beginPath(); ctx.arc(-92, fy + 34, 22, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(92, fy + 34, 22, 0, Math.PI * 2); ctx.fill();
  // eyes
  for (const sx of [-48, 48]) {
    if (eyes === 'closed') {
      ctx.strokeStyle = '#33283f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(sx, fy - 6, 22, Math.PI + 0.35, Math.PI * 2 - 0.35); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(sx, fy - 10, 27, 31, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,60,.35)'; ctx.lineWidth = 3; ctx.stroke();
      const px = sx + (look[0] || 0) * 10, py = fy - 6 + (look[1] || 0) * 10;
      ctx.fillStyle = '#2b2338'; ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px - 4, py - 5, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // brows
    ctx.strokeStyle = '#3a2f47'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const lift = mood === 'sad' ? -4 : (pose === 'idle' || mood === 'happy' ? -2 : 0);
    ctx.beginPath(); ctx.moveTo(sx - 22, fy - 52 + lift + (sx < 0 ? 4 : -4)); ctx.lineTo(sx + 22, fy - 52 + lift + (sx < 0 ? -4 : 4)); ctx.stroke();
  }
  // nose
  ctx.fillStyle = '#4a3a5c'; ctx.beginPath(); ctx.moveTo(0, fy + 6); ctx.quadraticCurveTo(15, fy + 22, 0, fy + 28); ctx.quadraticCurveTo(-15, fy + 22, 0, fy + 6); ctx.fill();
  // mouth
  ctx.strokeStyle = '#3a2f47'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (mouth === 'smile') {
    ctx.beginPath(); ctx.arc(0, fy + 32, 46, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const sx of [-24, 24]) { ctx.beginPath(); ctx.moveTo(sx - 9, fy + 64); ctx.lineTo(sx + 9, fy + 64); ctx.lineTo(sx, fy + 80); ctx.closePath(); ctx.fill(); }
  } else if (mouth === 'big' || mouth === 'yawn') {
    const h = mouth === 'yawn' ? 60 : 46, w = mouth === 'yawn' ? 42 : 50;
    ctx.fillStyle = mouth === 'yawn' ? '#5a2540' : '#6a2140';
    ctx.beginPath(); ctx.ellipse(0, fy + 66, w, h, 0, 0, Math.PI * 2); ctx.fill();
    if (mouth !== 'yawn') { ctx.fillStyle = '#ff7d95'; ctx.beginPath(); ctx.ellipse(0, fy + 82, 26, 16, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    for (const sx of [-26, 26]) { ctx.beginPath(); ctx.moveTo(sx - 10, fy + 24); ctx.lineTo(sx + 10, fy + 24); ctx.lineTo(sx, fy + 46); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#3a2f47'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, fy + 66, w, h, 0, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-34, fy + 58); ctx.quadraticCurveTo(-12, fy + 44, 0, fy + 56); ctx.quadraticCurveTo(14, fy + 68, 34, fy + 52); ctx.stroke();
  }

  // poses and props
  if (pose === 'snowball') {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#bcd7ea'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(armR[0] + 4, armR[1] - 42, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(armR[0] - 8, armR[1] - 54, 12, 0, Math.PI * 2); ctx.fill();
  } else if (pose === 'tea') {
    const hx = armL[0] - 6, hy = armL[1] - 26;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(hx, hy + 34, 44, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f05d7a'; ctx.beginPath(); ctx.moveTo(hx - 28, hy - 18); ctx.lineTo(hx + 28, hy - 18); ctx.quadraticCurveTo(hx + 22, hy + 24, hx, hy + 24); ctx.quadraticCurveTo(hx - 22, hy + 24, hx - 28, hy - 18); ctx.fill();
    ctx.strokeStyle = '#f05d7a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(hx + 32, hy, 14, -1.2, 1.2); ctx.stroke();
    for (let i = 0; i < 2; i++) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.beginPath(); const sx = hx - 8 + i * 16; ctx.moveTo(sx, hy - 28); ctx.quadraticCurveTo(sx + 10, hy - 44, sx - 4, hy - 60); ctx.stroke(); }
  } else if (pose === 'disco') {
    // star glasses
    for (const sx of [-48, 48]) {
      ctx.fillStyle = '#ffd23f'; star(ctx, sx, fy - 10, 36, t * 0.4 + sx * 0.01); ctx.fill();
      ctx.fillStyle = '#ff5c7c'; star(ctx, sx, fy - 10, 20, t * 0.4 + sx * 0.01); ctx.fill();
    }
  } else if (pose === 'rush') {
    const hx = armR[0] + 6, hy = armR[1] + 26;
    ctx.fillStyle = '#6b4a2f'; ctx.strokeStyle = '#3c2717'; ctx.lineWidth = 5;
    roundRect(ctx, hx - 42, hy, 84, 62, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, 20, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(hx - 10, hy + 24, 20, 12);
    // sweat drops
    for (let i = 0; i < 2; i++) { const dx = 118 + i * 34, dy = -150 + ((t * 60 + i * 40) % 60); ctx.fillStyle = 'rgba(120,200,255,.85)'; ctx.beginPath(); ctx.ellipse(dx, dy, 7, 11, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (pose === 'space') {
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 7; ctx.fillStyle = 'rgba(180,230,255,.22)';
    ctx.beginPath(); ctx.arc(0, fy - 6, 106, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-40, fy - 66, 30, 14, -0.5, 0, Math.PI * 2); ctx.fill();
  } else if (pose === 'date') {
    // bow tie
    const by = -8;
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(-34, by - 18); ctx.lineTo(-34, by + 18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(34, by - 18); ctx.lineTo(34, by + 18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, by, 9, 0, Math.PI * 2); ctx.fill();
    // bouquet
    const hx = armL[0] - 10, hy = armL[1] - 24;
    ctx.strokeStyle = '#3fa66a'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(hx, hy + 32); ctx.lineTo(hx - 14, hy - 18); ctx.moveTo(hx, hy + 32); ctx.lineTo(hx + 16, hy - 20); ctx.stroke();
    for (let i = 0; i < 4; i++) { const fx = hx - 24 + i * 16, fy2 = hy - 28 - (i % 2) * 14; ctx.fillStyle = ['#ff5c8a', '#ffd23f', '#ff8fa3', '#ffffff'][i]; for (let p = 0; p < 5; p++) { const a = p * 1.256 + i; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 10, fy2 + Math.sin(a) * 10, 8, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(fx, fy2, 5, 0, Math.PI * 2); ctx.fill(); }
    // hearts
    for (let i = 0; i < 2; i++) { const hx2 = 96 + i * 34, hy2 = -146 - ((t * 46 + i * 40) % 72); ctx.fillStyle = 'rgba(255,110,150,.9)'; ctx.beginPath(); ctx.moveTo(hx2, hy2 + 10); ctx.bezierCurveTo(hx2 - 22, hy2 - 8, hx2 - 6, hy2 - 24, hx2, hy2 - 8); ctx.bezierCurveTo(hx2 + 6, hy2 - 24, hx2 + 22, hy2 - 8, hx2, hy2 + 10); ctx.fill(); }
  } else if (pose === 'star') {
    for (const sx of [-48, 48]) {
      ctx.fillStyle = '#22203a'; roundRect(ctx, sx - 32, fy - 26, 64, 34, 12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(sx - 22, fy - 20, 18, 8);
    }
    ctx.strokeStyle = '#22203a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-14, fy - 14); ctx.lineTo(14, fy - 14); ctx.stroke();
    const hx = armR[0] + 2, hy = armR[1] - 38;
    ctx.fillStyle = '#3b3552'; roundRect(ctx, hx - 15, hy + 10, 30, 58, 14); ctx.fill();
    ctx.fillStyle = '#cfd6e6'; ctx.beginPath(); ctx.arc(hx, hy - 6, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8b93a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx, hy - 6, 26, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.57; ctx.fillStyle = 'rgba(255,240,170,.9)'; star(ctx, Math.cos(a) * 168, Math.sin(a) * 150 - 20, 13 + 4 * Math.sin(t * 5 + i), a); ctx.fill(); }
  } else if (pose === 'birthday') {
    // party hat
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-44, -168); ctx.lineTo(0, -272); ctx.lineTo(44, -168); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5c7c'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-36 + i * 12, -178 - i * 24); ctx.lineTo(36 - i * 12, -178 - i * 24); ctx.lineTo(30 - i * 12, -192 - i * 24); ctx.lineTo(-30 + i * 12, -192 - i * 24); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#4cd4f0'; ctx.beginPath(); ctx.arc(0, -278, 15, 0, Math.PI * 2); ctx.fill();
    // cake
    const hx = armR[0] - 4, hy = armR[1] - 10;
    ctx.fillStyle = '#fff2dd'; roundRect(ctx, hx - 44, hy, 88, 40, 8); ctx.fill();
    ctx.fillStyle = '#ff8fb6'; roundRect(ctx, hx - 44, hy, 88, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff2dd'; roundRect(ctx, hx - 30, hy - 28, 60, 30, 6); ctx.fill();
    ctx.fillStyle = '#ff8fb6'; roundRect(ctx, hx - 30, hy - 28, 60, 12, 6); ctx.fill();
    for (let i = 0; i < 3; i++) { const cx2 = hx - 18 + i * 18; ctx.fillStyle = '#4cd4f0'; ctx.fillRect(cx2 - 3, hy - 48, 6, 20); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(cx2, hy - 56, 5, 9, 0, 0, Math.PI * 2); ctx.fill(); }
  }

  // gloss on the fur
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.ellipse(-64, -116, 34, 20, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y); ctx.closePath();
}
function star(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2 + (rot || 0), rr = i % 2 ? r * 0.45 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
}
export function drawMiniYeti(ctx, x, y, r, fur, pose) {
  // tiny portrait used in the scrapbook and share card
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 190, r / 190);
  drawYeti(ctx, 0, 0, 1, { fur, pose: pose || 'smile', t: 0.6, mood: 'happy' });
  ctx.restore();
}
export { roundRect, star };
