// The 3D scene: camera views, weather, light, and copying the ride's state into it every frame.
import { PerspectiveCamera, Scene, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, BufferGeometry, BufferAttribute, Texture, Vector3, WebGLRenderer, Color } from '../vendor/three.js';
import { AREAS } from './areas.js';
import { paintAtlas } from './atlas.js';
import { Flock, Quads, count, unpack } from './flock.js';
import { Ground } from './ground.js';
import { U, blobMaterial, floodMaterial, glowMaterial, linear, material, puffMaterial, rainMaterial, skyMaterial } from './look.js';
import { Rig } from './rig.js';
import { PIECE, SHIRTS, piece } from './scenery.js';
import { KINDS, dice } from './sim.js';

export const WIDTH = 720;
export const HEIGHT = 1280;
export const VIEWS = ['belakang', 'setang', 'atas', 'sinema'];
const LEVELS = [{ scale: 0.62, second: false, far: 4 }, { scale: 0.8, second: true, far: 5 }, { scale: 1, second: true, far: 6 }, { scale: 1.35, second: true, far: 7 }];

const CARS = ['#f2f2ee', '#f2f2ee', '#b9bec4', '#b9bec4', '#2a2d33', '#6d747c', '#a3231f', '#1f4c8a', '#d8c49a', '#e8e2d2', '#4a6a5c'].map(linear);
const TINTS = {
  taksi: ['#58b7d8'], bajaj: ['#1f6fc4', '#1f6fc4', '#f08a24'], bus: ['#e9e4d8', '#c93a2e'], metro: ['#f08a24', '#2ba07a'], truk1: ['#d8a92a', '#2f7f9c', '#c2402e'], truk2: ['#2f8f5a', '#c2402e', '#e0b02c'], pickup: ['#f2f2ee', '#26282c', '#3a5f8a', '#7a7f86'],
};
for (const k of Object.keys(TINTS)) TINTS[k] = TINTS[k].map(linear);
const CAPS = { kelapa: 40, pisang: 60, rindang: 50, semak: 80, padi: 420, orang1: 50, orang2: 50, orang3: 50, duduk: 40, median: 40, kerucut: 24, lapak: 48, umbul: 40, polisi_tidur: 10, lubang: 16, zebra: 10, koin: 60 };
const WHITE = linear('#ffffff');
// Gold, then red, then purple for the dearest.
const MONEY = ['#ffc51f', '#ff3b4a', '#a94dff'].map(linear);
// These lie on the road or are too thin to throw a useful shadow.
const FLAT = { tiang: 1, lubang: 1, zebra: 1, rel: 1, polisi_tidur: 1, padi: 1, gedung1: 1, gedung2: 1, gedung3: 1 };

export class Stage {
  constructor(view, quality) {
    this.view = view;
    this.renderer = new WebGLRenderer({ canvas: view, antialias: true, stencil: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = true;
    this.renderer.info.autoReset = false;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(58, WIDTH / HEIGHT, 0.08, 420);
    this.flocks = {};
    this.pieces = new Map();
    this.view3 = 'belakang';
    this.eye = new Vector3(0, 3, 6); this.aim = new Vector3(0, 1, -7); this.fov = 58; this.tilt = 0; this.jolt = 0; this.path = [];
    this.calm = false;
    this.level = quality;
    this.setLevel(quality);
    this.skies = {};
    this.puffs = [];
    this.curve = 0;
  }

  build(trucks) {
    unpack();
    const sharp = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const atlas = new CanvasTexture(paintAtlas(trucks));
    atlas.flipY = false;
    atlas.minFilter = LinearMipmapLinearFilter;
    atlas.anisotropy = sharp;
    U.uAtlas.value = atlas;
    this.atlas = atlas;
    this.passes = [material(), material({ pass: 'mirror' }), material({ pass: 'shade' })];
    this.ground = new Ground(this.scene, sharp);
    this.rig = new Rig(this.scene);
    this.skyMat = skyMaterial();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const sky = new Mesh(g, this.skyMat);
    sky.frustumCulled = false; sky.renderOrder = -5;
    this.scene.add(sky);
    this.blobs = new Quads(90, blobMaterial(), this.scene, 4);
    this.glows = new Quads(260, glowMaterial(), this.scene, 8);
    this.dust = new Quads(120, puffMaterial(), this.scene, 7);
    this.rainMat = rainMaterial();
    this.rain = new Quads(620, this.rainMat, this.scene, 9, ['iPos']);
    const rnd = dice(4);
    for (let i = 0; i < 620; i++) this.rain.put(rnd(), rnd(), rnd(), rnd());
    this.rain.done();
    const f = new BufferGeometry();
    const [pos, ix] = [[], []];
    for (let r = 0; r <= 14; r++) for (let c = 0; c <= 6; c++) pos.push(-5.39 + (c / 6) * 10.78, 0, r / 14);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 6; c++) { const a = r * 7 + c; ix.push(a, a + 1, a + 8, a, a + 8, a + 7); }
    f.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); f.setIndex(ix);
    this.floods = [0, 1, 2].map(() => { const m = new Mesh(f, floodMaterial()); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; this.scene.add(m); return m; });
  }

  repaint(trucks) { this.atlas.image = paintAtlas(trucks); this.atlas.needsUpdate = true; }

  setLevel(n) {
    this.level = Math.max(0, Math.min(3, n));
    this.renderer.setPixelRatio(1);
    const { scale } = LEVELS[this.level];
    this.renderer.setSize(Math.round(WIDTH * scale), Math.round(HEIGHT * scale), false);
  }

  sky(id) {
    if (this.skies[id]) return this.skies[id];
    const t = new Texture();
    t.minFilter = LinearFilter; t.generateMipmaps = false;
    const hold = (this.skies[id] = { t, ready: false });
    const url = window.lib.getAsset('sky_' + id)?.url;
    if (url) { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { t.image = img; t.needsUpdate = true; hold.ready = true; }; img.src = url; }
    return hold;
  }

  flock(name) { return (this.flocks[name] ||= new Flock(name, CAPS[name] || 28, this.passes, this.scene, !FLAT[name])); }

  // Light and air: the area under the bike, blending into the next one near a border.
  mood(ride, s, rain) {
    const a = ride.areaAt(s);
    const L = 60;
    let b = a; let k = 0; let border = 1e9;
    if (ride.edges) { border = ride.edges.find((e) => e > s - 30) ?? 1e9; if (border - s < 200) { b = ride.areaAt(border + 1); k = Math.max(0, Math.min(1, (s - border + L) / L)); } }
    const from = border < s ? ride.areaAt(border - 1) : a;
    const [A, B] = [AREAS[from], AREAS[b]];
    const mixInk = (u, key) => u.value.copy(linear(A[key])).lerp(linear(B[key]), k);
    const n = (key) => A[key] + (B[key] - A[key]) * k;
    mixInk(U.uFog, 'fog'); mixInk(U.uTop, 'top');
    U.uSunInk.value.copy(linear(A.sunInk)).multiplyScalar(A.sunPower * (1 - k)).add(new Color().copy(linear(B.sunInk)).multiplyScalar(B.sunPower * k));
    U.uSky.value.copy(linear(A.sky)).multiplyScalar(A.skyPower * (1 - k)).add(new Color().copy(linear(B.sky)).multiplyScalar(B.skyPower * k));
    U.uGround.value.copy(linear(A.ground)).multiplyScalar(0.62 * (1 - k)).add(new Color().copy(linear(B.ground)).multiplyScalar(0.62 * k));
    U.uSun.value.set(...A.sun).normalize().lerp(new Vector3(...B.sun).normalize(), k).normalize();
    U.uNight.value = n('night'); U.uWet.value = Math.max(n('wet'), rain); U.uFogFar.value = n('fogFar');
    U.uLamps.value = Math.max(0, n('night') - 0.3) * 1.4;
    if (ride.edges) this.sky(ride.areaAt(s + 350));
    const [p, q] = [this.sky(from), this.sky(b)];
    const m = this.skyMat.uniforms;
    m.uA.value = p.t; m.uB.value = q.t; m.uMix.value = b === from ? 0 : k;
    this.fadeA = Math.min(1, (this.fadeA || 0) + (p.ready ? 0.04 : -1)); if (this.fadeA < 0) this.fadeA = 0;
    m.uHave.value.set(p.ready ? this.fadeA : 0, q.ready ? 1 : 0);
    this.ground.show(border - s < 200 || border < s ? from : a, border < 1e8 && border - s < 200 ? b : null, border);
    this.border = border;
  }

  look(sim, dt, view) {
    const { v, x } = sim;
    const quick = Math.min(1, v / 18);
    this.path.push([sim.s, x]);
    while (this.path.length > 2 && this.path[1][0] < sim.s - 7) this.path.shift();
    const behind = (d) => { for (const [s, px] of this.path) if (s >= sim.s - d) return px; return x; };
    let eye; let aim; let fov;
    const lead = this.rig.roll;
    if (view === 'setang') { eye = [x + Math.sin(-lead) * 1.3, 1.62 - Math.abs(lead) * 0.12 + this.rig.root.position.y, 0.34]; aim = [x + sim.vx * 0.18, 0.2, -8]; fov = 72 + quick * 5; }
    else if (view === 'atas') { eye = [x * 0.9, 10.2, 8.2]; aim = [x * 0.9, 0, -5.6]; fov = 54 + quick * 2; }
    else if (view === 'sinema') { eye = [behind(3) * 0.75 + x * 0.25 + 0.32, 1.12, 3.15]; aim = [x - 0.12, 1.12, -9]; fov = 63 + quick * 8; }
    else if (view === 'rumah') { eye = [x - 0.9, 2.0, 5.8]; aim = [x + 0.25, 0.35, -5]; fov = 56; }
    else if (view === 'garasi') { const a = this.orbit; eye = [x + Math.sin(a) * 4.1, 1.5, Math.cos(a) * 4.1]; aim = [x, 0.6, 0]; fov = 46; }
    else { eye = [x * 0.86, 3.35, 5.7]; aim = [x * 0.93, 0.95, -7.5]; fov = 56 + quick * 5; }
    const cut = view !== this.shown;
    this.shown = view;
    const k = cut ? 1 : view === 'setang' || view === 'garasi' ? 1 : Math.min(1, dt * 14);
    this.eye.x += (eye[0] - this.eye.x) * k; this.eye.y += (eye[1] - this.eye.y) * (cut ? 1 : Math.min(1, dt * 10)); this.eye.z += (eye[2] - this.eye.z) * (cut ? 1 : Math.min(1, dt * 8));
    this.aim.x += (aim[0] - this.aim.x) * (cut ? 1 : Math.min(1, dt * 12)); this.aim.y += (aim[1] - this.aim.y) * k; this.aim.z = aim[2];
    this.fov += (fov - this.fov) * (cut ? 1 : Math.min(1, dt * 4));
    const roll = this.calm ? 0 : lead * (view === 'setang' ? 0.42 : view === 'sinema' ? 0.2 : 0.07);
    this.tilt += (roll - this.tilt) * Math.min(1, dt * 9);
    this.jolt = Math.max(0, this.jolt - dt * 2.6);
    const j = this.calm ? 0 : this.jolt * this.jolt * 0.16;
    const c = this.camera;
    c.position.set(this.eye.x + Math.sin(U.uTime.value * 61) * j, this.eye.y + Math.sin(U.uTime.value * 47) * j, this.eye.z);
    c.up.set(0, 1, 0);
    c.lookAt(this.aim.x, this.aim.y, this.aim.z);
    c.rotateZ(this.tilt);
    if (c.fov !== this.fov) { c.fov = this.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    if (!this.skyMat.uniforms.uInv.value) this.skyMat.uniforms.uInv.value = c.matrixWorld.clone();
    // Directions only: drop the camera's position before unprojecting.
    const m = this.skyMat.uniforms.uInv.value.copy(c.matrixWorld).setPosition(0, 0, 0).multiply(c.projectionMatrixInverse);
    void m;
  }

  draw(sim, dt, { view = this.view3, wear, hide } = {}) {
    const { ride } = sim;
    const lv = LEVELS[this.level];
    U.uTime.value = (U.uTime.value + dt) % 3600;
    U.uShift.value = sim.s;
    this.mood(ride, sim.s, sim.rain || 0);
    const night = U.uNight.value;
    const wetRoad = U.uWet.value > 0.05 && lv.second;
    const shade = U.uWet.value < 0.5 && lv.second && U.uSunInk.value.g > 0.25;
    // The road bends and dips without the rules knowing.
    const bx = Math.sin(sim.s / 210) * 0.0011 + Math.sin(sim.s / 83) * 0.0004;
    this.curve += (bx - this.curve) * Math.min(1, dt * 2);
    U.uBend.value.set(this.curve, 0.00042 + Math.sin(sim.s / 160) * 0.00022);
    this.skyMat.uniforms.uTurn.value = Math.sin(sim.s / 700) * 0.12 + this.curve * 60;
    if (wear) this.rig.wear({ ...wear, wet: U.uWet.value > 0.5 });
    this.rig.pose(sim, dt, { wetRoad, shade, firstPerson: view === 'setang', show: !hide });
    this.look(sim, dt, view);
    U.uBeam.value.set(sim.x, -0.8, night * 1.5, -this.rig.turn * 0.6);

    this.above = view === 'atas';
    this.roadside(ride, sim, lv, night, wetRoad);
    this.traffic(sim, night, wetRoad);
    this.hazards(sim, dt, night, wetRoad);
    this.smoke(sim, dt);

    for (const f of Object.values(this.flocks)) f.done(wetRoad, shade);
    this.blobs.done(); this.glows.done(); this.dust.done();
    this.rain.mesh.visible = U.uWet.value > 0.3;
    this.rainMat.uniforms.uAmount.value = U.uWet.value; this.rainMat.uniforms.uSpeed.value = sim.v;
    this.renderer.info.reset();
    this.renderer.render(this.scene, this.camera);
  }

  roadside(ride, sim, lv, night, wet) {
    const first = Math.floor((sim.s - 16) / PIECE);
    const keep = new Set();
    for (let k = first; k <= first + lv.far; k++) {
      if (k < 0 && !ride.endless && k < -2) continue;
      const id = ride.areaAt(Math.max(0, k * PIECE + 12));
      const key = id + k;
      keep.add(key);
      let list = this.pieces.get(key);
      if (!list) this.pieces.set(key, (list = piece(id, k)));
      for (const o of list) {
        const z = sim.s - o.s;
        if (z > 14 || z < -170) continue;
        if (this.above && o.kind === 'tiang') continue;
        // Small things vanish early; nobody misses them.
        if (z < -95 && (o.kind === 'semak' || o.kind === 'padi' || o.kind === 'duduk' || o.kind.startsWith('orang') || o.kind === 'median' || o.kind.startsWith('gerobak') || o.kind === 'lapak')) continue;
        this.flock(o.kind).put(o.x, o.y, z, o.yaw, o.tint, 0, 0, 0, o.size, 0);
        if (night > 0.3) {
          if (o.kind === 'lampu') this.glow(o.x + (o.yaw ? -2.1 : 2.1), 7, z, 2.3, 1.0, 0.62, 0.28, night, wet, 0.8);
          if (o.kind === 'tenda') this.glow(o.x, 1.9, z, 2.0, 0.95, 0.7, 0.35, night * 0.5, wet, 0.8);
          if (o.kind === 'warung') this.glow(o.x + (o.yaw ? -1 : 1), 2.1, z, 1.7, 1, 0.8, 0.45, night * 0.45, wet, 0.6);
        }
      }
    }
    for (const k of this.pieces.keys()) if (!keep.has(k)) this.pieces.delete(k);
    // Finish line of a mission, and the gate between areas.
    const gates = [];
    if (!ride.endless) gates.push(ride.len);
    if (this.border < 1e8) gates.push(this.border);
    for (const s of gates) { const z = sim.s - s; if (z < 14 && z > -170) this.flock('gapura').put(0, 0, z, 0, WHITE); }
  }

  glow(x, y, z, r, a, b, c, power, wet, smear = 0.5) {
    this.glows.put(x, y, z, r, a * power, b * power, c * power, 0);
    if (wet && z < 1) this.glows.put(x, 0, z, r * smear, a * power * 0.5, b * power * 0.5, c * power * 0.5, 1);
  }

  tint(c, area) {
    if (c.kind === 'angkot') return (this.angkotInk ||= {})[area.angkot] ||= linear(area.angkot);
    if (c.k.bike) return SHIRTS[c.id % SHIRTS.length];
    const list = TINTS[c.kind] || CARS;
    return list[c.id % list.length];
  }

  vehicle(kind, x, z, yaw, ink, bits, night, wet, roll = 0, pitch = 0) {
    this.flock(kind).put(x, 0, z, yaw, ink, bits, roll, pitch);
    const k = KINDS[kind];
    this.blobs.put(x, 0, z, yaw, k.w / 2 - 0.08, k.l / 2 - 0.1, 0.72, 0);
    if (night < 0.25 || k.cart) return;
    const away = Math.cos(yaw) > 0;
    const y = k.bike ? 0.78 : kind === 'bus' ? 0.95 : k.slow ? 0.88 : 0.9;
    const w = k.bike ? 0 : k.w / 2 - 0.18;
    const end = (away ? 1 : -1) * (k.l / 2 + 0.05);
    for (const s of w ? [-w, w] : [0]) {
      // Towards us: red tails going away, white heads coming.
      if (away) this.glow(x + s, y, z + end, bits & 1 ? 0.75 : 0.42, 1, 0.1, 0.05, night * (bits & 1 ? 0.95 : 0.5), wet, 1.2);
      else this.glow(x + s, y - 0.05, z - end, 1.1, 1, 0.9, 0.66, night * 0.85, wet, 0.9);
    }
  }

  traffic(sim, night, wet) {
    const area = sim.look();
    for (const c of sim.cars) {
      const z = sim.s - c.s;
      if (z > 16 || z < -165) continue;
      const bits = (c.brake ? 1 : 0) + (c.blink === -1 || c.blink === 2 ? 2 : 0) + (c.blink === 1 || c.blink === 2 ? 4 : 0);
      const ahead = c.dir > 0;
      const yaw = (ahead ? 0 : Math.PI) - (c.slide || 0) * (c.k.bike ? 0.2 : 0.09) * Math.min(1, c.v / 2);
      const ink = this.tint(c, sim.look(c.s));
      this.vehicle(c.kind, c.x, z, yaw, ink, bits, night, wet, c.k.bike ? -(c.slide || 0) * 0.22 : 0, 0);
      if (c.k.cart) this.flock('orang3').put(c.x, 0, z + 1.75, 0, SHIRTS[c.id % 8], 0, 0, 0.06, 1, c.v > 0.05 ? sim.t * 5 : 0);
      if (c.door > 0.02) this.flock('pintu').put(c.x + c.k.w / 2 - 0.02, 0.72, z - 0.35, c.door * 1.15, ink);
    }
    if (area.wide) {
      // The other carriageway is scenery only.
      const mix = area.mix;
      for (let i = 0; i < 18; i++) {
        const lane = i % 2;
        const s = ((((i * 23 - sim.t * (lane ? 9 : 6.5) - sim.s) % 207) + 207) % 207) - 18;
        const kind = mix[(i * 5) % mix.length];
        this.vehicle(kind, lane ? 12 : 8.6, -s, Math.PI, this.tint({ kind, k: KINDS[kind], id: i * 3 }, area), 0, night, wet);
      }
    }
  }

  hazards(sim, dt, night, wet) {
    let pool = 0;
    for (const f of this.floods) f.visible = false;
    for (const f of sim.fixed) {
      const z = sim.s - f.s;
      if (z < -165 || (z > 16 && f.type !== 'banjir')) continue;
      if (f.type === 'polisi') this.flock('polisi_tidur').put(0, 0, z, 0, WHITE);
      if (f.type === 'sekolah') { this.flock('zebra').put(0, 0.004, z, 0, WHITE); for (const x of [-6, 6]) this.flock('papan_sekolah').put(x, 0.15, z + 16, 0, WHITE); }
      if (f.type === 'zebra') this.flock('zebra').put(0, 0.004, z, 0, WHITE);
      if (f.type === 'lubang') this.flock('lubang').put(f.x, 0, z, f.s, WHITE);
      if (f.type === 'galian') { this.flock('galian').put(f.x, 0, z, 0, WHITE); this.blobs.put(f.x, 0, z, 0, 1.1, 1.6, 0.7, 0); }
      if (f.type === 'kerucut') { const t = f.done ? sim.t - f.done : 0; const u = Math.min(1, t * 1.6); this.flock('kerucut').put(f.x + (f.push || 0) * u * 1.3, Math.sin(u * Math.PI) * 0.6, z - u * 2.4, u * 3, WHITE, 0, u * 1.5 * -(f.push || 0), -u * 0.4); }
      if (f.type === 'palang') {
        const down = f.warn ? Math.min(1, f.t / 1.4) * (f.t > 5.6 ? Math.max(0, 1 - (f.t - 5.6) / 0.6) : 1) : 0;
        this.flock('rel').put(0, 0, z, 0, WHITE);
        this.flock('pos_palang').put(-5.9, 0.15, z + 3, 0, WHITE); this.flock('pos_palang').put(5.95, 0.15, z + 3, 0, WHITE);
        this.flock('palang').put(-5.9, 1.05, z + 3.05, 0, WHITE, 0, (1 - down) * 1.36, 0);
        if (f.warn && Math.sin(sim.t * 9) > 0) for (const x of [-5.9, 5.95]) this.glow(x, 2.35, z + 3.15, 0.8, 1, 0.12, 0.05, 1, wet);
        if (f.t > 1.8 && f.t < 8) { const lead = 70 - (f.t - 1.8) * 46; for (let i = 0; i < 4; i++) this.flock('kereta').put(lead + i * 19.6, 0.1, z, 0, WHITE); if (night > 0.2 || true) this.glow(lead - 9.7, 1.4, z, 1.6, 1, 0.92, 0.7, 0.9, wet); }
      }
      if (f.type === 'banjir' && z - f.len < 20 && pool < 3) { const m = this.floods[pool++]; m.visible = true; m.material.uniforms.uSpan.value.set(f.s, f.s + f.len); }
    }
    for (const c of sim.coins) {
      const z = sim.s - c.s;
      if (z > 8 || z < -100) continue;
      this.flock('koin').put(c.x, 0.62 + Math.sin(sim.t * 4 + c.s) * 0.05, z, sim.t * 3.4 + c.s * 0.35, MONEY[sim.worth], 0, 0, 0, 1 + sim.worth * 0.12);
      if (night > 0.25) this.glow(c.x, 0.62, z, 0.8, 1, 0.72, 0.25, night * 0.5, wet, 0.6);
    }
    for (const p of sim.people) {
      const z = sim.s - p.s;
      if (z > 14 || z < -120) continue;
      const kerb = Math.abs(p.x) > 5.4 ? 0.15 : 0;
      if (p.kind === 'ayam') { this.flock('ayam').put(p.x, kerb + (p.up || 0) + Math.abs(Math.sin(sim.t * 11 + p.id)) * 0.05, z, p.dir > 0 ? -Math.PI / 2 : Math.PI / 2, WHITE, 0, 0, p.fled ? -0.5 : 0, 1.15); continue; }
      const back = p.startled ? -p.dir * Math.min(0.5, (sim.t - (p.at ||= sim.t)) * 2) : 0;
      this.flock(p.kind).put(p.x + back, kerb, z, p.dir > 0 ? -Math.PI / 2 : Math.PI / 2, SHIRTS[Math.floor(p.tone * 8)], 0, 0, p.startled ? -0.18 : 0, 1, p.walk ? sim.t * (p.rush ? 15 : 8) + p.id : 0);
      this.blobs.put(p.x, kerb, z, 0, 0.1, 0.1, 0.6, 0);
    }
    this.blobs.put(sim.x, 0, 0, 0, 0.16, 0.8, 0.75, 0);
    if (night > 0.25 && sim.state !== 'habis') this.glow(sim.x, 0.78, 0.95, sim.braking ? 0.7 : 0.4, 1, 0.1, 0.05, night * (this.shown === 'setang' ? 0 : 0.7), wet, 1);
  }

  puff(x, y, z, n, ink, { size = 0.2, rise = 1, spread = 1.4, life = 0.7, alpha = 0.6, back = 0 } = {}) {
    for (let i = 0; i < n && this.puffs.length < 110; i++) this.puffs.push({ x, y, z, vx: (Math.random() - 0.5) * spread * 2, vy: Math.random() * rise + rise * 0.4, vz: (Math.random() - 0.5) * spread + back, t: 0, life: life * (0.7 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), ink, alpha, fall: rise > 2 ? 9 : 0 });
  }

  smoke(sim, dt) {
    if (sim.wet && sim.v > 3) for (const s of [-1, 1]) this.puff(sim.x + s * 0.25, 0.1, -0.4, 1, [0.62, 0.55, 0.42], { rise: 2.6, spread: 1.4, size: 0.09, life: 0.45, alpha: 0.7, back: 2 });
    for (const p of this.puffs) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + sim.v * 0.8) * dt; p.vy -= p.fall * dt;
      const k = p.t / p.life;
      if (k < 1) this.dust.put(p.x, Math.max(0.02, p.y), p.z, p.size * (1 + k * 1.6), p.ink[0], p.ink[1], p.ink[2], p.alpha * (1 - k));
    }
    this.puffs = this.puffs.filter((p) => p.t < p.life);
  }

  // Screen position of a point beside the bike, for pop-up points and speech.
  spot(x, y, z) {
    const v = new Vector3(x + U.uBend.value.x * z * z * (z < 0), y - U.uBend.value.y * z * z * (z < 0), z).project(this.camera);
    return [(v.x * 0.5 + 0.5) * WIDTH, (-v.y * 0.5 + 0.5) * HEIGHT, v.z];
  }

  stats() {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles };
  }

  stop() { this.renderer.dispose(); }
}
void count;
