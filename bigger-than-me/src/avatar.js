// The player's cartoon angler. Its look comes from the camera palette (dominant colour and light)
// or from the New look button when there is no camera. Nothing about the camera leaves the device.

export const ME_KG = 12;
export const HAND = { x: 62, y: -124 };

export const THEMES = {
  firecracker: { name: 'Firecracker', outfit: '#ff5a4d', dark: '#c92f2a', accent: '#ffd23f', hat: 'cap' },
  tangerine:   { name: 'Tangerine',   outfit: '#ff9a3c', dark: '#c9681a', accent: '#fff0b0', hat: 'beanie' },
  sunshine:    { name: 'Sunshine',    outfit: '#ffd23f', dark: '#d99e00', accent: '#ff8a3c', hat: 'straw' },
  greenbean:   { name: 'Green Bean',  outfit: '#4fc86a', dark: '#25873f', accent: '#c8ffb0', hat: 'frog' },
  breezy:      { name: 'Breezy',      outfit: '#2ec4d6', dark: '#147f95', accent: '#ffffff', hat: 'sailor' },
  blueberry:   { name: 'Blueberry',   outfit: '#4a7dff', dark: '#2447b8', accent: '#ffe066', hat: 'bucket' },
  wizard:      { name: 'Wizard',      outfit: '#9a63ff', dark: '#5f2ec9', accent: '#ffd23f', hat: 'wizard' },
  candy:       { name: 'Candy',       outfit: '#ff7ab8', dark: '#c9397f', accent: '#ffffff', hat: 'party' },
  classic:     { name: 'Fishfinger',  outfit: '#e8452c', dark: '#a82a1a', accent: '#ffd23f', hat: 'bucket' },
};
const ORDER = ['firecracker', 'tangerine', 'sunshine', 'greenbean', 'breezy', 'blueberry', 'wizard', 'candy', 'classic'];

export function themeForHue(hue) {
  if (hue == null) return 'classic';
  const h = ((hue % 360) + 360) % 360;
  if (h < 15 || h >= 345) return 'firecracker';
  if (h < 40) return 'tangerine';
  if (h < 70) return 'sunshine';
  if (h < 170) return 'greenbean';
  if (h < 205) return 'breezy';
  if (h < 255) return 'blueberry';
  if (h < 295) return 'wizard';
  return 'candy';
}

export function makeLook(themeKey, dark, fromCamera, rgb) {
  const th = THEMES[themeKey] || THEMES.classic;
  // only the theme word, a day/night flag and where it came from are kept; no pixel or colour sample is stored
  return { theme: themeKey in THEMES ? themeKey : 'classic', name: 'Captain ' + th.name, outfit: th.outfit, outfitDark: th.dark, accent: th.accent, hat: th.hat, dark: !!dark, fromCamera: !!fromCamera };
}

export function randomLook(rand) {
  const r = rand || Math.random;
  const key = ORDER[Math.floor(r() * ORDER.length)];
  return makeLook(key, r() < 0.25, false, null);
}

// Reads the palette of one camera frame: average light, and the most colourful hue.
export function sensePixels(data, w, h) {
  let lum = 0, n = 0;
  const bins = new Float64Array(24), br = new Float64Array(24), bg = new Float64Array(24), bb = new Float64Array(24);
  let colourWeight = 0;
  const step = 2;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      lum += (0.299 * r + 0.587 * g + 0.114 * b); n++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const c = mx - mn;
      if (mx > 26 && c > 34) {
        let hue;
        if (mx === r) hue = ((g - b) / c + (g < b ? 6 : 0)) * 60;
        else if (mx === g) hue = ((b - r) / c + 2) * 60;
        else hue = ((r - g) / c + 4) * 60;
        const k = Math.floor(hue / 15) % 24;
        const wt = c * (mx / 255);
        bins[k] += wt; br[k] += r * wt; bg[k] += g * wt; bb[k] += b * wt; colourWeight += wt;
      }
    }
  }
  const brightness = n ? lum / n / 255 : 0.5;
  let best = -1, bestK = -1;
  for (let k = 0; k < 24; k++) if (bins[k] > best) { best = bins[k]; bestK = k; }
  let hue = null, rgb = null;
  if (colourWeight > 0 && best > colourWeight * 0.09) {
    hue = (bestK + 0.5) * 15;
    rgb = [Math.round(br[bestK] / best), Math.round(bg[bestK] / best), Math.round(bb[bestK] / best)];
  }
  return { brightness, hue, rgb };
}

export function lookFromSense(sense) {
  const key = themeForHue(sense ? sense.hue : null);
  const dark = !!sense && sense.brightness < 0.3;
  return makeLook(key, dark, true, sense ? sense.rgb : null);
}

export const SKIN = '#ffd0a0';

function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y); ctx.lineTo(x + w - q, y); ctx.quadraticCurveTo(x + w, y, x + w, y + q);
  ctx.lineTo(x + w, y + h - q); ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  ctx.lineTo(x + q, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - q);
  ctx.lineTo(x, y + q); ctx.quadraticCurveTo(x, y, x + q, y); ctx.closePath();
}

function drawHat(ctx, look, hx, hy, t) {
  const acc = look.accent, out = '#22182f';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = out; ctx.lineWidth = 6;
  if (look.dark) {
    // night headlamp band + lamp
    ctx.strokeStyle = '#3a3a55'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(hx - 48, hy - 16); ctx.quadraticCurveTo(hx, hy - 30, hx + 50, hy - 12); ctx.stroke();
    const g = ctx.createRadialGradient(hx + 6, hy - 22, 2, hx + 6, hy - 22, 46);
    g.addColorStop(0, 'rgba(255,244,180,0.9)'); g.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx + 6, hy - 22, 46, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#fff3a0'; ctx.strokeStyle = out; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(hx + 6, hy - 22, 12, 0, 6.2832); ctx.fill(); ctx.stroke();
  }
  const hat = look.dark ? (look.hat === 'cap' || look.hat === 'beanie' || look.hat === 'bucket' ? look.hat : 'beanie') : look.hat;
  ctx.strokeStyle = out;
  if (hat === 'bucket') {
    ctx.fillStyle = acc; ctx.beginPath(); ctx.ellipse(hx, hy - 34, 62, 14, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.fillStyle = look.outfit; ctx.beginPath(); ctx.moveTo(hx - 36, hy - 34); ctx.quadraticCurveTo(hx - 30, hy - 76, hx + 2, hy - 78); ctx.quadraticCurveTo(hx + 36, hy - 76, hx + 38, hy - 34); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (hat === 'cap') {
    ctx.fillStyle = look.outfit; ctx.beginPath(); ctx.arc(hx, hy - 38, 42, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = look.outfitDark; ctx.beginPath(); ctx.ellipse(hx + 46, hy - 38, 34, 10, 0.12, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(hx, hy - 46, 9, 0, 6.2832); ctx.fill();
  } else if (hat === 'beanie') {
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(hx, hy - 38, 44, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx, hy - 86, 14, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = out; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(hx - 32 + i * 16, hy - 40); ctx.lineTo(hx - 32 + i * 16, hy - 24); ctx.stroke(); }
  } else if (hat === 'straw') {
    ctx.fillStyle = acc; ctx.beginPath(); ctx.ellipse(hx, hy - 28, 76, 16, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy - 32, 38, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = look.outfit; ctx.fillRect(hx - 36, hy - 44, 72, 10); ctx.strokeRect(hx - 36, hy - 44, 72, 10);
  } else if (hat === 'sailor') {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx, hy - 38, 42, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = look.outfit; ctx.fillRect(hx - 40, hy - 46, 80, 10); ctx.strokeRect(hx - 40, hy - 46, 80, 10);
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(hx, hy - 58, 8, 0, 6.2832); ctx.fill();
  } else if (hat === 'frog') {
    ctx.fillStyle = '#58d06a'; ctx.beginPath(); ctx.arc(hx, hy - 36, 44, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(hx + s * 24, hy - 78, 15, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + s * 24, hy - 78, 9, 0, 6.2832); ctx.fill();
      ctx.fillStyle = out; ctx.beginPath(); ctx.arc(hx + s * 24, hy - 77, 4.5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#58d06a';
    }
  } else if (hat === 'wizard') {
    ctx.fillStyle = look.outfit; ctx.beginPath(); ctx.moveTo(hx - 40, hy - 34); ctx.lineTo(hx + 6, hy - 106); ctx.lineTo(hx + 42, hy - 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = look.accent; ctx.beginPath(); ctx.arc(hx + 4, hy - 74, 8, 0, 6.2832); ctx.fill();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.ellipse(hx, hy - 32, 56, 12, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  } else if (hat === 'party') {
    ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(hx - 32, hy - 32); ctx.lineTo(hx + 4, hy - 100); ctx.lineTo(hx + 36, hy - 32); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = look.outfit; ctx.beginPath(); ctx.moveTo(hx - 14, hy - 58); ctx.lineTo(hx + 2, hy - 88); ctx.lineTo(hx + 18, hy - 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + 4, hy - 102, 11, 0, 6.2832); ctx.fill(); ctx.stroke();
  }
}

// a = { x, y (feet), s (scale), t, look, pose, pull (0..1), aim (rod tip screen point) }
export function drawAngler(ctx, a) {
  const look = a.look || makeLook('classic', false, false);
  const out = '#22182f';
  const t = a.t || 0;
  const pose = a.pose || 'idle';
  const pull = Math.max(0, Math.min(1, a.pull || 0));
  ctx.save();
  ctx.translate(a.x, a.y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 0, 72, 16, 0, 0, 6.2832); ctx.fill();
  ctx.scale(a.s || 1, a.s || 1);
  let jump = 0, lurch = 0;
  if (pose === 'cheer') jump = -Math.abs(Math.sin(t * 7.5)) * 46;
  else if (pose === 'oops') lurch = 26;
  else if (pose === 'cast') lurch = -Math.sin(Math.min(1, a.castT || 0) * Math.PI) * 18;
  ctx.translate(0, jump + lurch);
  if (pose === 'pull') ctx.rotate(pull * 0.16);
  if (pose === 'oops') ctx.rotate(0.32);
  const bob = pose === 'cheer' ? 0 : Math.sin(t * 2.3) * 3;
  ctx.translate(0, bob);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = out; ctx.lineWidth = 6;

  // legs
  ctx.fillStyle = '#2b3a67';
  rr(ctx, -30, -76, 26, 62, 12); ctx.fill(); ctx.stroke();
  rr(ctx, 4, -76, 26, 62, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1a2145';
  ctx.beginPath(); ctx.ellipse(-22, -8, 22, 11, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(22, -8, 22, 11, 0, 0, 6.2832); ctx.fill(); ctx.stroke();

  // left arm (behind body)
  ctx.strokeStyle = out; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-36, -132); ctx.lineTo(-50, -92); ctx.stroke();
  ctx.strokeStyle = look.outfit; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-36, -132); ctx.lineTo(-50, -92); ctx.stroke();
  ctx.fillStyle = SKIN; ctx.strokeStyle = out; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-52, -86, 13, 0, 6.2832); ctx.fill(); ctx.stroke();

  // body (overalls)
  ctx.fillStyle = look.outfit; ctx.strokeStyle = out; ctx.lineWidth = 6;
  rr(ctx, -46, -158, 92, 96, 32); ctx.fill(); ctx.stroke();
  ctx.fillStyle = look.outfitDark;
  rr(ctx, -18, -114, 40, 34, 10); ctx.fill();
  ctx.fillStyle = look.accent; ctx.beginPath(); ctx.arc(-8, -144, 5, 0, 6.2832); ctx.arc(8, -144, 5, 0, 6.2832); ctx.fill();
  // collar
  ctx.fillStyle = look.accent; ctx.beginPath(); ctx.moveTo(-30, -156); ctx.lineTo(0, -130); ctx.lineTo(30, -156); ctx.closePath(); ctx.fill(); ctx.stroke();

  // head
  const hx = 4, hy = -214;
  ctx.fillStyle = SKIN; ctx.strokeStyle = out; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(hx - 52, hy + 8, 12, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(hx + 52, hy + 8, 12, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(hx, hy, 54, 0, 6.2832); ctx.fill(); ctx.stroke();
  // hair tuft
  ctx.fillStyle = '#3a2418';
  ctx.beginPath(); ctx.ellipse(hx - 30, hy - 44, 20, 12, -0.5, 0, 6.2832); ctx.ellipse(hx - 12, hy - 52, 16, 9, -0.2, 0, 6.2832); ctx.fill();

  drawHat(ctx, look, hx, hy, t);

  // eyes
  ctx.strokeStyle = out;
  const blink = (t * 0.37) % 1 < 0.035;
  const wide = pose === 'cheer' || pose === 'oops';
  const er = wide ? 16 : 13.5;
  const lookAt = pose === 'pull' ? -2 : a.aim ? (a.aim.x > a.x + 40 ? 3 : -3) : 0;
  if (blink && !wide) {
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx - 28, hy - 4); ctx.lineTo(hx - 8, hy - 4); ctx.moveTo(hx + 8, hy - 4); ctx.lineTo(hx + 28, hy - 4); ctx.stroke();
  } else {
    for (const ex of [-18, 20]) {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = out; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(hx + ex, hy - 6, er, er * (pose === 'pull' ? 0.7 : 1), 0, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.fillStyle = out; ctx.beginPath(); ctx.arc(hx + ex + lookAt * 1.6, hy - 4, er * 0.46, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + ex + lookAt * 1.6 - er * 0.2, hy - 8, er * 0.16, 0, 6.2832); ctx.fill();
    }
  }
  // brows
  ctx.strokeStyle = out; ctx.lineWidth = 6;
  if (pose === 'pull') { ctx.beginPath(); ctx.moveTo(hx - 32, hy - 24); ctx.lineTo(hx - 8, hy - 16); ctx.moveTo(hx + 34, hy - 24); ctx.lineTo(hx + 10, hy - 16); ctx.stroke(); }
  else if (pose === 'cast' || wide) { ctx.beginPath(); ctx.moveTo(hx - 32, hy - 28); ctx.lineTo(hx - 8, hy - 32); ctx.moveTo(hx + 34, hy - 28); ctx.lineTo(hx + 10, hy - 32); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(hx - 30, hy - 24); ctx.lineTo(hx - 8, hy - 26); ctx.moveTo(hx + 32, hy - 24); ctx.lineTo(hx + 10, hy - 26); ctx.stroke(); }

  // cheeks
  ctx.fillStyle = 'rgba(255,120,130,0.45)';
  ctx.beginPath(); ctx.ellipse(hx - 34, hy + 12, 10, 7, 0, 0, 6.2832); ctx.ellipse(hx + 36, hy + 12, 10, 7, 0, 0, 6.2832); ctx.fill();
  // mouth
  ctx.strokeStyle = out; ctx.lineWidth = 5.5; ctx.fillStyle = '#5c2330';
  if (pose === 'pull') {
    ctx.beginPath(); ctx.ellipse(hx + 2, hy + 22, 14, 8, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(hx - 8, hy + 17, 20, 5);
  } else if (pose === 'cast') {
    ctx.beginPath(); ctx.ellipse(hx + 2, hy + 22, 9, 11, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
  } else if (wide) {
    ctx.beginPath(); ctx.ellipse(hx + 2, hy + 24, 20, 16, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff8a9a'; ctx.beginPath(); ctx.ellipse(hx + 2, hy + 32, 10, 7, 0, 0, 6.2832); ctx.fill();
  } else if (pose === 'oops') {
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx - 16, hy + 28); ctx.quadraticCurveTo(hx - 6, hy + 20, hx + 2, hy + 28); ctx.quadraticCurveTo(hx + 10, hy + 36, hx + 22, hy + 26); ctx.stroke();
  } else if (pose === 'smug') {
    ctx.beginPath(); ctx.arc(hx + 2, hy + 16, 20, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(hx + 2, hy + 12, 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // right arm to the rod hand
  let hdx = HAND.x, hdy = HAND.y;
  if (pose === 'cheer') { hdx = 56; hdy = -176 - 10 * Math.sin(t * 9); }
  else if (pose === 'oops') { hdx = 76; hdy = -92; }
  else if (pose === 'cast') { hdx = 46; hdy = -164 + 26 * Math.sin(Math.min(1, a.castT || 0) * Math.PI); }
  else if (a.aim) {
    const ang = Math.atan2(a.aim.y - (a.y - 124 * (a.s || 1)), a.aim.x - a.x);
    hdx = Math.cos(ang) * 78 + 8; hdy = -122 + Math.sin(ang) * 46;
  }
  ctx.strokeStyle = out; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(36, -136); ctx.lineTo(hdx, hdy); ctx.stroke();
  ctx.strokeStyle = look.outfit; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(36, -136); ctx.lineTo(hdx, hdy); ctx.stroke();
  ctx.fillStyle = SKIN; ctx.strokeStyle = out; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(hdx, hdy, 14, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// screen position of the rod hand for the given placement
export function handPos(a) {
  return { x: a.x + HAND.x * (a.s || 1), y: a.y + HAND.y * (a.s || 1) };
}

// Mini head-and-shoulders picture for the "your look" card and share picture.
export function drawBust(ctx, look, cx, cy, s, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  drawAngler(ctx, { x: cx - 30 * s, y: cy + 190 * s, s: 1.15, t: t || 0, look, pose: 'smug' });
  ctx.restore();
}
