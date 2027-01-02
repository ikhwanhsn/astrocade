// Road and roadside surfaces, painted once per area and tiled every 24 m.
import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, RepeatWrapping, LinearMipmapLinearFilter } from '../vendor/three.js';
import { AREAS } from './areas.js';
import { groundMaterial } from './look.js';
import { dice } from './sim.js';

const TILE = 24;
const cache = {};

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const tone = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; };

function speckle(g, w, h, rnd, n, dark, light, size = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? dark : light; const s = 0.6 + rnd() * size; g.fillRect(rnd() * w, rnd() * h, s, s); }
}

function road(id) {
  const a = AREAS[id];
  const [c, g] = canvas(1024, 2048);
  const [W, H] = [1024, 2048];
  const rnd = dice(id.length * 91 + id.charCodeAt(0));
  const X = (m) => ((m + 5.4) / 10.8) * W;
  const Y = (m) => (m / TILE) * H;
  g.fillStyle = a.road; g.fillRect(0, 0, W, H);
  // Broad stains, then wheel tracks, then grit.
  for (let i = 0; i < 70; i++) { const [x, y, r] = [rnd() * W, rnd() * H, 60 + rnd() * 190]; for (const dy of [-H, 0, H]) { const q = g.createRadialGradient(x, y + dy, 0, x, y + dy, r); q.addColorStop(0, i % 2 ? 'rgba(20,16,24,.09)' : 'rgba(255,240,220,.06)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y + dy - r, r * 2, r * 2); } }
  for (const lane of [-3.3, 0, 3.3]) for (const s of [-0.75, 0.75]) { const q = g.createLinearGradient(X(lane + s - 0.4), 0, X(lane + s + 0.4), 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(12,10,16,.13)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X(lane + s - 0.4), 0, X(0.8) - X(0), H); }
  speckle(g, W, H, rnd, 26000, 'rgba(0,0,0,.11)', 'rgba(255,250,240,.09)', 2.4);
  // Patches of newer asphalt and tar-filled cracks.
  for (let i = 0; i < (a.wide ? 4 : 8); i++) { const [x, y, w, h] = [X(-5 + rnd() * 8.6), rnd() * (H - 300), 60 + rnd() * 160, 90 + rnd() * 200]; g.fillStyle = rnd() < 0.6 ? 'rgba(18,16,22,.2)' : 'rgba(235,225,215,.1)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(10,8,12,.25)'; g.lineWidth = 3; g.strokeRect(x, y, w, h); }
  g.strokeStyle = 'rgba(14,12,16,.4)'; g.lineCap = 'round';
  for (let i = 0; i < (a.wide ? 5 : 11); i++) { let [x, y] = [rnd() * W, 80 + rnd() * (H - 500)]; g.lineWidth = 2 + rnd() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (rnd() - 0.5) * 70; y += 14 + rnd() * 32; g.lineTo(x, y); } g.stroke(); }
  // Worn paint.
  const line = (x, y0, len, w, ink) => { g.fillStyle = ink; g.fillRect(X(x - w / 2), Y(y0), X(w) - X(0), Y(len)); };
  const white = 'rgba(244,240,228,.88)';
  const yellow = 'rgba(255,196,54,.92)';
  for (let k = 0; k < 4; k++) { line(-1.65, k * 6 + 1, 3, 0.13, white); if (!a.twoWay) line(1.65, k * 6 + 1, 3, 0.13, white); }
  if (a.twoWay) { line(1.55, 0, TILE, 0.1, yellow); for (let k = 0; k < 4; k++) line(1.8, k * 6 + 1, 3, 0.1, yellow); }
  line(-5.12, 0, TILE, 0.12, a.wide ? white : 'rgba(244,240,228,.4)');
  if (a.wide) line(5.12, 0, TILE, 0.12, yellow);
  for (let i = 0; i < 2600; i++) { g.fillStyle = tone(a.road, 0.9 + rnd() * 0.2); const s = 1 + rnd() * 4; const x = [-1.65, 1.65, -5.12, 1.8][i % 4]; g.fillRect(X(x) + (rnd() - 0.5) * 18, rnd() * H, s, s); }
  // Sand and damp along the kerb.
  for (const [x0, x1] of [[-5.4, -4.5], [5.4, 4.5]]) { const q = g.createLinearGradient(X(x0), 0, X(x1), 0); q.addColorStop(0, a.wide ? 'rgba(30,26,30,.42)' : 'rgba(120,92,62,.6)'); q.addColorStop(1, 'rgba(120,92,62,0)'); g.fillStyle = q; g.fillRect(Math.min(X(x0), X(x1)), 0, Math.abs(X(x1) - X(x0)), H); }
  return c;
}

// Side strip: u 0..0.05 kerb face, ..0.1 kerb top, ..0.3 pavement, the rest land.
function side(id) {
  const a = AREAS[id];
  const [W, H] = [1024, 1024];
  const [c, g] = canvas(W, H);
  const rnd = dice(id.length * 37 + 5);
  const kerb = (x, w, shade) => { for (let k = 0; k < 24; k++) { g.fillStyle = k % 2 ? tone('#f4efe4', shade) : tone(a.wide || id === 'pasar' ? '#26262b' : '#c93a2e', shade); if (id === 'layang') g.fillStyle = k % 2 ? tone('#ffcf2e', shade) : tone('#26262b', shade); g.fillRect(x, (k * H) / 24, w, H / 24 + 1); } };
  g.fillStyle = a.dirt; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const [x, y, r] = [W * 0.3 + rnd() * W * 0.7, rnd() * H, 20 + rnd() * 90]; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(0,0,0,.09)' : 'rgba(255,240,190,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (id === 'sawah') for (let k = 0; k < 4; k++) { const y = (k * H) / 4; g.fillStyle = '#8a7a45'; g.fillRect(W * 0.31, y, W, 20); g.fillStyle = 'rgba(190,220,230,.35)'; for (let r = 0; r < 9; r++) g.fillRect(W * 0.31, y + 28 + r * 25, W, 5); g.fillStyle = 'rgba(60,110,30,.4)'; for (let r = 0; r < 9; r++) g.fillRect(W * 0.31, y + 36 + r * 25, W, 9); }
  kerb(0, W * 0.05, 0.86); kerb(W * 0.05, W * 0.05, 1);
  g.fillStyle = a.path; g.fillRect(W * 0.1, 0, W * 0.2, H);
  if (id === 'kampung' || id === 'sawah') speckle(g.canvas.getContext('2d'), W * 0.3, 0, rnd, 0);
  else { g.strokeStyle = 'rgba(40,30,30,.28)'; g.lineWidth = 2; for (let y = 0; y <= H; y += H / 32) { g.beginPath(); g.moveTo(W * 0.1, y); g.lineTo(W * 0.3, y); g.stroke(); } for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(W * (0.1 + k * 0.04), 0); g.lineTo(W * (0.1 + k * 0.04), H); g.stroke(); } for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.12)'; g.fillRect(W * (0.1 + Math.floor(rnd() * 5) * 0.04), Math.floor(rnd() * 32) * (H / 32), W * 0.04, H / 32); } g.fillStyle = '#e8bc3a'; g.fillRect(W * 0.18, 0, W * 0.04, H); g.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < H; y += 8) g.fillRect(W * 0.18, y, W * 0.04, 2); }
  speckle(g, W, H, rnd, 9000, 'rgba(0,0,0,.12)', 'rgba(255,250,230,.12)', 3);
  return c;
}

function texture(c, sharp) {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = sharp;
  return t;
}

// Cross-section [[x, y, u], ...] swept along the road.
function strip(points) {
  const zs = [14, 9, 5, 2, 0, -2, -4, -6, -9, -12, -16, -20, -25, -30, -36, -42, -49, -56, -64, -72, -81, -90, -100, -110, -121, -133, -146, -160, -176, -196];
  const pos = []; const uv = []; const ix = [];
  const n = points.length;
  zs.forEach((z, r) => { points.forEach(([x, y, u]) => { pos.push(x, y, z); uv.push(u, 0); }); if (r) for (let i = 0; i < n - 1; i++) { const a = (r - 1) * n + i; ix.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(ix);
  return g;
}

export class Ground {
  constructor(scene, sharp) {
    this.sharp = sharp;
    const shapes = {
      road: strip([-5.4, -4, -2.7, -1.35, 0, 1.35, 2.7, 4, 5.4].map((x) => [x, 0, (x + 5.4) / 10.8])),
      left: strip([[-90, -0.4, 0.995], [-40, 0.05, 0.95], [-22, 0.12, 0.6], [-8.4, 0.14, 0.3], [-5.62, 0.16, 0.1], [-5.42, 0.16, 0.052], [-5.4, 0, 0.002]]),
      right: strip([[5.4, 0, 0.002], [5.42, 0.16, 0.052], [5.62, 0.16, 0.1], [8.4, 0.14, 0.3], [22, 0.12, 0.6], [40, 0.05, 0.95], [90, -0.4, 0.995]]),
      median: strip([[5.4, 0, 0.002], [5.42, 0.16, 0.052], [6.6, 0.16, 0.098], [6.62, 0, 0.002]]),
      other: strip([[6.6, -0.01, 1], [10, -0.01, 0.5], [13.6, -0.01, 0.02]]),
      far: strip([[13.6, 0, 0.002], [13.62, 0.16, 0.052], [13.82, 0.16, 0.1], [16.6, 0.14, 0.3], [30, 0.12, 0.6], [48, 0.05, 0.95], [98, -0.4, 0.995]]),
    };
    this.sets = [0, 1].map(() => {
      const mats = { road: groundMaterial(), side: groundMaterial() };
      mats.road.uniforms.uRoad.value = 1;
      const meshes = {};
      for (const [k, g] of Object.entries(shapes)) { const m = new Mesh(g, k === 'road' || k === 'other' ? mats.road : mats.side); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); meshes[k] = m; }
      return { mats, meshes };
    });
  }

  paint(id) { return (cache[id] ||= { road: texture(road(id), this.sharp), side: texture(side(id), this.sharp) }); }

  // Area a up to the border at s, area b beyond it.
  show(a, b, border) {
    [[a, -1e9, border], [b, border, 1e9]].forEach(([id, from, to], i) => {
      const set = this.sets[i];
      const on = !!id;
      const wide = on && AREAS[id].wide;
      for (const [k, m] of Object.entries(set.meshes)) m.visible = on && (k === 'road' || k === 'left' || (wide ? k !== 'right' : k === 'right'));
      if (!on) return;
      const t = this.paint(id);
      set.mats.road.uniforms.uMap.value = t.road;
      set.mats.side.uniforms.uMap.value = t.side;
      set.mats.road.uniforms.uClip.value.set(from, to);
      set.mats.side.uniforms.uClip.value.set(from, to);
    });
  }
}
