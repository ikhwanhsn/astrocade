// The scene: puts what the rules say on screen, and adds snow, light and sparkle.
import * as T from '../vendor/three.js';
import * as M from './models.js';
import * as S from './shade.js';
import { randomizer } from './sim.js';

const { shared } = S;
const NIGHT = [
  { sky: [0.56, 0.62, 1.02], low: [0.24, 0.22, 0.5], sun: [0.3, 0.33, 0.45], snow: [0.35, 0.42, 0.8], shade: [0.17, 0.2, 0.52], fog: [0.18, 0.2, 0.52], top: [0.03, 0.04, 0.2], aur: [0.1, 0.72, 0.55] },
  { sky: [0.48, 0.68, 0.96], low: [0.18, 0.26, 0.48], sun: [0.28, 0.38, 0.42], snow: [0.29, 0.5, 0.75], shade: [0.11, 0.26, 0.48], fog: [0.1, 0.27, 0.46], top: [0.01, 0.06, 0.17], aur: [0.1, 0.85, 0.42] },
  { sky: [0.66, 0.58, 1.0], low: [0.3, 0.2, 0.48], sun: [0.38, 0.3, 0.44], snow: [0.46, 0.4, 0.8], shade: [0.24, 0.18, 0.51], fog: [0.26, 0.17, 0.5], top: [0.07, 0.03, 0.2], aur: [0.68, 0.2, 0.78] },
  { sky: [0.46, 0.57, 0.98], low: [0.18, 0.2, 0.48], sun: [0.28, 0.33, 0.48], snow: [0.27, 0.36, 0.74], shade: [0.12, 0.16, 0.47], fog: [0.1, 0.14, 0.43], top: [0.01, 0.02, 0.14], aur: [0.18, 0.45, 0.9] },
];
const DAWN = { sky: [1.02, 0.82, 0.95], low: [0.62, 0.4, 0.55], sun: [0.62, 0.36, 0.14], snow: [1.0, 0.77, 0.74], shade: [0.66, 0.44, 0.63], fog: [1.0, 0.64, 0.45], top: [0.42, 0.34, 0.68], aur: [0, 0, 0] };
const WALLS = [[0.96, 0.55, 0.42], [0.98, 0.8, 0.5], [0.55, 0.75, 0.72], [0.86, 0.45, 0.5], [0.62, 0.66, 0.92], [0.95, 0.88, 0.78]];
const GLOWS = [[1, 0.35, 0.3], [1, 0.78, 0.3], [0.4, 1, 0.55], [0.4, 0.7, 1], [1, 0.5, 0.9]];
const mix = (a, b, t) => a + (b - a) * t;
const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);
const m4 = new T.Matrix4(); const qt = new T.Quaternion(); const eu = new T.Euler(0, 0, 0, 'YXZ'); const v1 = new T.Vector3(); const v2 = new T.Vector3();

// Many copies of a model in one draw call, refilled every frame with what is near.
class Flock {
  constructor(scene, geo, max, { material = null, shade = true, cast = null, order = 5 } = {}) {
    this.max = max; this.n = 0;
    this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.t = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    geo.setAttribute('iA', this.a); geo.setAttribute('iT', this.t);
    this.mesh = new T.InstancedMesh(geo, material || Flock.toon, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
    this.a.setUsage(T.DynamicDrawUsage); this.t.setUsage(T.DynamicDrawUsage); this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.mesh);
    if (shade) { if (cast) { cast.setAttribute('iA', this.a); cast.setAttribute('iT', this.t); } this.dark = new T.InstancedMesh(cast || geo, Flock.shadow, max); this.dark.instanceMatrix = this.mesh.instanceMatrix; this.dark.frustumCulled = false; this.dark.renderOrder = 2; scene.add(this.dark); }
  }
  add(x, y, z, face = 0, size = 1, { lit = 0, seed = 0, flash = 0, step = 0, tint = null, pitch = 0, roll = 0 } = {}) {
    if (this.n >= this.max) return;
    const i = this.n++; const [a, b, c] = Array.isArray(size) ? size : [size, size, size];
    m4.compose(v1.set(x, y, z), qt.setFromEuler(eu.set(pitch, face, roll)), v2.set(a, b, c)).toArray(this.mesh.instanceMatrix.array, i * 16);
    this.a.setXYZW(i, lit, seed, flash, step); if (tint) this.t.setXYZ(i, tint[0], tint[1], tint[2]); else this.t.setXYZ(i, 1, 1, 1);
  }
  flush() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.t.needsUpdate = true;
    if (this.dark) { this.dark.count = this.n; this.dark.visible = this.n > 0; }
    this.n = 0;
  }
}

// A strip that follows a list of [x, z, d, strength].
class Strip {
  constructor(scene, max, wide, order) {
    this.max = max; const g = (this.g = new T.BufferGeometry());
    this.p = new T.BufferAttribute(new Float32Array(max * 6), 3); this.u = new T.BufferAttribute(new Float32Array(max * 4), 2); this.k = new T.BufferAttribute(new Float32Array(max * 2), 1);
    for (const a of [this.p, this.u, this.k]) a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('aU', this.u); g.setAttribute('aK', this.k);
    const idx = []; for (let i = 0; i < max - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    this.wide = wide; this.mesh = new T.Mesh(g, S.satin(wide ? { transparent: true, depthWrite: false, blending: T.AdditiveBlending } : {})); this.mesh.material.uniforms.uGlow.value = wide ? 1 : 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = order; scene.add(this.mesh);
  }
  set(list, half, lift, wave = 0, time = 0) {
    const n = Math.min(this.max, list.length); const P = this.p.array; const U = this.u.array; const K = this.k.array;
    for (let i = 0; i < n; i++) {
      const a = list[Math.max(0, i - 1)]; const b = list[Math.min(n - 1, i + 1)]; const c = list[i];
      const dx = b[0] - a[0]; const dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; const w = half * (c[4] ?? 1); const nx = (-dz / l) * w; const nz = (dx / l) * w;
      const y = lift + (wave ? wave * Math.sin(c[2] * 1.3 - time * 4) : 0); const tip = wave ? wave * 1.5 * Math.cos(c[2] * 0.9 - time * 3) : 0;
      P.set([c[0] + nx, y + tip, c[1] + nz, c[0] - nx, y - tip, c[1] - nz], i * 6); U.set([c[2], 1, c[2], -1], i * 4); K.set([c[3], c[3]], i * 2);
    }
    this.g.setDrawRange(0, Math.max(0, n - 1) * 6); this.mesh.visible = n > 1;
    this.p.needsUpdate = this.u.needsUpdate = this.k.needsUpdate = true;
  }
  paint({ a, b, flow = 0 }) { const u = this.mesh.material.uniforms; u.uA.value.set(...a); u.uB.value.set(...b); u.uFlow.value = flow; }
}

class Dots {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0; const g = (this.g = new T.BufferGeometry());
    this.p = new T.BufferAttribute(new Float32Array(max * 3), 3); this.d = new T.BufferAttribute(new Float32Array(max * 4), 4); this.c = new T.BufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.p, this.d, this.c]) a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('aD', this.d); g.setAttribute('aC', this.c);
    this.mesh = new T.Points(g, S.dots(additive)); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 9 : 8; scene.add(this.mesh);
  }
  add(x, y, z, size, alpha, c, spin = 0) { if (this.n >= this.max) return; const i = this.n++; this.p.setXYZ(i, x, y, z); this.d.setXYZW(i, alpha, spin, size, 0); this.c.setXYZ(i, c[0], c[1], c[2]); }
  flush() { this.g.setDrawRange(0, this.n); this.p.needsUpdate = this.d.needsUpdate = this.c.needsUpdate = true; this.n = 0; }
}

export class Stage {
  constructor(canvas) {
    const r = (this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }));
    r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; r.info.autoReset = true;
    this.scale = 0; this.quality(1);
    this.cam = new T.PerspectiveCamera(38, 720 / 1280, 1, 160);
    const s = (this.scene = new T.Scene());
    Flock.toon = S.toon(); Flock.shadow = S.shadow();
    const skyMesh = (this.sky = new T.Mesh(new T.PlaneGeometry(2, 2), S.sky())); skyMesh.frustumCulled = false; skyMesh.renderOrder = 0; s.add(skyMesh);
    const floor = new T.PlaneGeometry(64, 84, 32, 56); floor.rotateX(-Math.PI / 2); floor.translate(0, 0, -14);
    const g = new T.Mesh(floor, S.ground()); g.frustumCulled = false; g.renderOrder = 1; s.add(g);
    this.houses = [0, 1, 2].map((k) => new Flock(s, M.house(k), 12)); this.wraps = new Flock(s, M.wrapper(), 14, { shade: false });
    this.pines = new Flock(s, M.pine(true), 70, { cast: M.pine(false) }); this.wood = new Flock(s, M.pine(false), 230);
    this.grumps = new Flock(s, M.grump(), 12); this.rollers = new Flock(s, M.roller(), 10); this.gifts = new Flock(s, M.gift(), 24);
    this.deer = new Flock(s, M.deer(), 12); this.sled = new Flock(s, M.sleigh(), 1); this.stars = new Flock(s, M.bigStar(), 4); this.lamps = new Flock(s, M.lamp(), 16);
    const ice = S.toon({ transparent: true, depthWrite: false }); ice.fragmentShader = ice.fragmentShader.replace('vec4(misty(c),1.)', 'vec4(misty(c+rim*.7),.42+rim*.4)'); this.ice = new Flock(s, M.iceBlock(), 2, { material: ice, order: 7 });
    const flat = new T.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2); this.pools = new Flock(s, flat, 90, { material: S.pool(), shade: false, order: 3 });
    this.halo = new Strip(s, 520, true, 3); this.band = new Strip(s, 520, false, 4); this.reins = new Strip(s, 40, false, 6); this.reins.paint({ a: [0.75, 0.5, 0.2], b: [0.95, 0.75, 0.3] });
    this.knots = [0, 1, 2].map(() => { const strip = new Strip(s, 320, false, 6); strip.set([], 1, 0); const fill = new T.Mesh(new T.BufferGeometry(), S.flash()); fill.frustumCulled = false; fill.renderOrder = 3; fill.visible = false; s.add(fill); return { strip, fill, t: 9, pts: [], mid: [0, 0] }; });
    this.glow = new Dots(s, 500, true); this.specks = new Dots(s, 900, false);
    this.bits = []; this.boxes = []; this.scraps = []; this.fx = 0; this.fz = 0; this.rand = randomizer(9); this.shake = 0; this.up = 0; this.dawn = 0; this.t = 0; this.zoom = 1;
    this.flakes = Array.from({ length: 150 }, () => [this.rand() * 34, this.rand() * 14, this.rand() * 40, 0.5 + this.rand()]);
    this.ribbon = null; this.sledColor = [1, 0, 0];
  }

  quality(k) { if (k === this.scale) return; this.scale = k; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(720 * k), Math.round(1280 * k), false); }
  wear(ribbon, sleigh) { this.ribbon = ribbon; this.sledColor = sleigh.c; this.halo.paint(ribbon); this.band.paint(ribbon); for (const k of this.knots) k.strip.paint(ribbon); this.bowTint = ribbon.flow === 2 ? [1, 0.55, 0.75] : ribbon.a[0] > 0.99 && ribbon.a[1] > 0.9 ? ribbon.b : ribbon.a; }

  // New town: ring it with forest and lamps.
  enter(sim) {
    const r = randomizer(sim.town * 131 + 7); this.trees = [];
    for (let i = 0; i < 330; i++) { const a = r() * 6.283; const d = sim.R + 1.5 + r() ** 1.4 * 15; if (Math.sin(a) > 0.45 && r() < 0.5) continue; if (this.trees.every(([x, z]) => Math.hypot(x - Math.cos(a) * d, z - Math.sin(a) * d) > 1.5)) this.trees.push([Math.cos(a) * d, Math.sin(a) * d, (1.15 + r() * 0.75) * (Math.sin(a) > 0.4 ? 0.7 : 1), r() * 6]); }
    this.posts = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.2; this.posts.push([Math.cos(a) * (sim.R + 0.4), Math.sin(a) * (sim.R + 0.4), Math.PI - a]); }
    this.bits = []; this.boxes = []; this.scraps = []; this.fx = sim.x; this.fz = Math.min(sim.R - 8.5, sim.z - 2);
    for (const k of this.knots) k.t = 9;
  }

  // World point to 720x1280 screen, bent like everything else.
  spot(x, y, z) { const s = Math.max(0, shared.uF.value.y - z - S.FLAT); v1.set(x, y - S.BEND * s * s, z).project(this.cam); return [(v1.x * 0.5 + 0.5) * 720, (0.5 - v1.y * 0.5) * 1280, s]; }

  ground(px, py) { const o = this.cam.position; v1.set((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.cam).sub(o).normalize(); let x = 0; let z = 0; let lift = 0; for (let i = 0; i < 6; i++) { const t = (-lift - o.y) / v1.y; x = o.x + v1.x * t; z = o.z + v1.z * t; const s = Math.max(0, shared.uF.value.y - z - S.FLAT); lift = S.BEND * s * s; } return [x, z]; }

  burst(x, y, z, n, { speed = 5, colors = GLOWS, size = 0.2, life = 0.9, spin = true, up = 1, drop = 11 } = {}) {
    for (let i = 0; i < n && this.bits.length < 700; i++) { const a = this.rand() * 6.283; const s = speed * (0.4 + this.rand() * 0.8); const c = colors[Math.floor(this.rand() * colors.length)]; this.bits.push({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: s * up * (0.6 + this.rand() * 0.8), c, size: size * (0.7 + this.rand() * 0.7), t: 0, life: life * (0.7 + this.rand() * 0.6), spin: spin ? this.rand() * 6 + 0.1 : 0, drop }); }
  }

  knot(loop, happy) {
    const k = this.knots.sort((a, b) => b.t - a.t)[0]; k.t = 0; k.happy = happy;
    const step = Math.ceil(loop.length / 300); k.pts = loop.filter((_, i) => i % step === 0); k.pts.push(k.pts[0]);
    k.mid = [k.pts.reduce((n, p) => n + p[0], 0) / k.pts.length, k.pts.reduce((n, p) => n + p[1], 0) / k.pts.length];
    k.fill.visible = false; if (!happy) return;
    try {
      const flat = k.pts.slice(0, -1).map((p) => new T.Vector2(p[0], p[1])); const tri = T.ShapeUtils.triangulateShape(flat, []);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(flat.flatMap((p) => [p.x, 0.06, p.y]), 3)); g.setIndex(tri.flat()); k.fill.geometry.dispose(); k.fill.geometry = g; k.fill.visible = true;
    } catch (e) { k.fill.visible = false; }
  }

  // Things in the loop turn festive one after another.
  wrap({ loop, got }) {
    this.knot(loop, true);
    got.forEach((o, i) => { const at = 0.12 + Math.min(0.5, i * 0.07); if ('mood' in o) this.boxes.push({ x: o.x, z: o.z, t: -at, c: GLOWS[i % 5] }); else o.show = this.t + at; o.pop = this.t + at; o.popped = false; });
    this.fresh = [...(this.fresh || []), ...got];
  }

  light(d, look) {
    const N = NIGHT[look]; const set = (u, k) => u.value.set(...N[k].map((a, i) => mix(a, DAWN[k][i], d)));
    set(shared.uSky, 'sky'); set(shared.uLow, 'low'); set(shared.uSunC, 'sun'); set(shared.uFog, 'fog'); set(shared.uSnow, 'snow'); set(shared.uShade, 'shade');
    const u = this.sky.material.uniforms; set(u.uTop, 'top'); set(u.uAur, 'aur'); shared.uDawn.value = d; shared.uSun.value.set(mix(-0.5, 0.35, d), mix(0.8, 0.62, d), mix(0.42, -0.7, d));
  }

  at(sim, d) {
    const p = sim.path; let i = Math.max(0, Math.min(p.length - 2, p.length - 2 - Math.floor((sim.head - d) / 0.3)));
    while (i > 0 && p[i].d > d) i--; while (i < p.length - 2 && p[i + 1].d < d) i++;
    const last = { x: sim.x, z: sim.z, d: sim.head }; const a = p[i]; let b = p[i + 1]; if (d > b.d) { const c = last; const span = c.d - b.d || 1; const k = (d - b.d) / span; return [mix(b.x, c.x, k), mix(b.z, c.z, k)]; }
    const k = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1))); return [mix(a.x, b.x, k), mix(a.z, b.z, k)];
  }

  draw(sim, dt, { edit = false, pick = null, still = false, hint = null } = {}) {
    this.t += dt; shared.uTime.value = this.t; const { t } = this;
    const want = edit ? 0 : Math.max(0, Math.min(1, 1 - (sim.time - 3) / 24)); this.dawn += (want - this.dawn) * Math.min(1, dt * 1.6); this.light(this.dawn * this.dawn * (3 - 2 * this.dawn), sim.look);
    shared.uR.value = sim.R;
    // Camera: a little ahead of the reindeer, never turning, so the thumb always means the same thing.
    if (!edit) { const ax = sim.x + Math.cos(sim.h) * 2.2; const az = sim.z + Math.sin(sim.h) * 2.2; const k = 1 - Math.exp(-dt * 3.2); const lim = sim.R - 5; this.fx += (Math.max(-lim, Math.min(lim, ax)) - this.fx) * k; this.fz += (Math.min(sim.R - 8.5, az) - this.fz) * k; }
    const shift = this.shift || 0; this.fz += shift; this.shake = Math.max(0, this.shake - dt * 2.4); const sh = this.shake * this.shake * 0.8;
    shared.uF.value.set(this.fx, this.fz); const z = this.zoom;
    this.cam.position.set(this.fx + Math.sin(t * 61) * sh, 30 * z + this.up * 0.6, this.fz + 26.5 * z + Math.cos(t * 53) * sh); this.cam.lookAt(this.fx + Math.sin(t * 61) * sh, this.up * 0.6, this.fz - 1.6); this.cam.updateMatrixWorld();
    this.fz -= shift; const seen = (x, zz, m = 3) => Math.abs(x - this.fx) < 13 + m + Math.max(0, this.fz - zz) * 0.3 && zz < this.fz + 15 + m && zz > this.fz - 37;

    for (const [x, zz, s, a] of this.trees) if (seen(x, zz)) this.wood.add(x, 0, zz, a, [s, s * (1 + 0.012 * Math.sin(t * 1.3 + a)), s], { seed: a });
    for (const [x, zz, a] of this.posts) if (seen(x, zz)) { this.lamps.add(x, 0, zz, a, 1.15); this.pools.add(x + Math.cos(a) * 0.5, 0.05, zz - Math.sin(a) * 0.5, 0, 3.2, { lit: 0.5, tint: [1, 0.62, 0.25] }); this.glow.add(x + Math.cos(a) * 0.5, 1.8, zz - Math.sin(a) * 0.5, 2.2, 0.55, [1, 0.7, 0.3]); }

    for (const o of sim.things) {
      if (!seen(o.x, o.z)) continue;
      const age = o.lit ? t - (o.show ?? 0) : -1; const k = o.lit ? pop(age * 2.6) : 0; const jump = o.lit && age > 0 && age < 0.55 ? Math.sin((age / 0.55) * Math.PI) : 0; const near = !o.lit && !edit && !still ? 1 : 0; const beat = near * 0.5 + 0.5 * Math.sin(t * 3.2 + o.x) * near;
      const squash = [1 - jump * 0.12, 1 + jump * 0.24, 1 - jump * 0.12]; const fl = edit && pick === o ? 1.25 : age > 0 && age < 0.14 ? 1.7 : 0;
      if (o.type === 'house') {
        const face = o.face || 0; const size = 1.28;
        this.houses[Math.floor((o.hue || 0) * 97) % 3].add(o.x, jump * 0.35, o.z, face, squash.map((s) => s * size), { lit: k, seed: o.hue, flash: fl, tint: WALLS[Math.floor((o.hue || 0) * 53) % WALLS.length] });
        if (o.lit) { this.wraps.add(o.x, jump * 0.35, o.z, face, squash.map((s) => s * size * Math.max(0.01, k)), { tint: this.bowTint }); this.pools.add(o.x, 0.05, o.z + 0.7, 0, 5.2 * k, { lit: 0.62, tint: [1, 0.56, 0.2] }); this.glow.add(o.x, 1.4, o.z + 0.8, 5.5 * k, 0.3, [1, 0.6, 0.25]); if (this.rand() < dt * 5) this.bits.push({ x: o.x - 0.7, y: 3.6, z: o.z - 0.4, vx: 0.25, vz: 0, vy: 0.9, c: [0.9, 0.88, 0.98], size: 0.38, t: 0, life: 1.8, spin: 0, drop: 0, soft: 0.4 }); } else this.pools.add(o.x, 0.05, o.z, 0, 2.7, { lit: 0.3 + 0.28 * beat, seed: 1, tint: [1, 0.78, 0.35] });
      } else if (o.type === 'tree') {
        const sway = o.sway ? Math.sin((t - o.sway) * 16) * Math.max(0, 0.35 - (t - o.sway) * 0.5) : 0; const s = 0.92 + (o.hue || 0) * 0.22;
        this.pines.add(o.x, 0, o.z, (o.hue || 0) - 0.5, squash.map((q) => q * s), { lit: k, seed: o.hue, flash: fl, roll: sway });
        if (o.lit) { this.pools.add(o.x, 0.05, o.z, 0, 2.4 * k, { lit: 0.45, tint: GLOWS[Math.floor((o.hue || 0) * 50) % 5] }); this.glow.add(o.x, 2.75 * s, o.z, 2.6 * k, 0.55 + 0.15 * Math.sin(t * 5 + o.x), [1, 0.8, 0.35]); }
      } else if (o.type === 'deer' && !o.lit) {
        this.deer.add(o.x, 0.05, o.z, 0.5 + Math.sin(t * 7) * 0.05, 1.05, { flash: fl }); this.ice.add(o.x, 0, o.z, 0.5, 1.25); this.pools.add(o.x, 0.05, o.z, 0, 2.8, { lit: 0.5 + 0.3 * beat, seed: 1, tint: [0.45, 0.85, 1] }); this.glow.add(o.x, 1, o.z, 4.5, 0.25 + beat * 0.12, [0.4, 0.75, 1]);
      }
    }
    if (this.fresh) { this.fresh = this.fresh.filter((o) => { if (t < o.pop) return true; const big = o.type !== 'tree'; this.burst(o.x, big ? 2 : 1.4, o.z, big ? 26 : 9, { speed: big ? 5 : 3.4 }); this.onpop?.(o); return false; }); }

    if (!edit) for (const f of sim.foes) {
      const up = Math.min(1, (t - (f.seen ??= t)) * 2.2); if (!seen(f.x, f.z)) continue;
      const daze = f.mood === 'daze'; const face = Math.PI / 2 - f.h + (daze ? Math.sin(t * 9) * 0.35 : 0); const hop = f.v ? Math.abs(Math.sin(t * 8 + f.id)) : 0; const chew = f.mood === 'chew' ? Math.sin(t * 22) * 0.06 : 0; const s = (f.type === 'giant' ? 1.75 : 1.2) * pop(up);
      if (f.type === 'roller') { if (f.mood === 'dash') f.roll = (f.roll || 0) + dt * 15; else f.roll = 0; const aim = f.mood === 'aim'; this.rollers.add(f.x, 0.05 + (f.roll ? 0.72 : 0) * 0, f.z, face, [s, s * (aim ? 0.86 + 0.06 * Math.sin(t * 40) : 1 + hop * 0.06), s], { flash: aim ? 1 + 0.25 + 0.25 * Math.sin(t * 26) : 0, pitch: Math.sin(f.roll || 0) * 0.5 });
        if (aim) for (let i = 1; i < 9; i++) this.pools.add(f.x + Math.cos(f.h) * i * 1.4, 0.06, f.z + Math.sin(f.h) * i * 1.4, 0, 0.55, { lit: 0.9, tint: [1, 0.2, 0.15] });
      } else this.grumps.add(f.x, hop * 0.16, f.z, face, [s, s * (1 - hop * 0.04 + chew), s], { pitch: daze ? 0.12 : f.v ? 0.1 : 0 });
      if (daze) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; this.glow.add(f.x + Math.cos(a) * 0.6, 2.2 * s, f.z + Math.sin(a) * 0.4, 0.75, 0.9, [1, 0.85, 0.3]); }
      this.pools.add(f.x, 0.05, f.z, 0, 1.5 * s, { lit: daze ? 0.12 : 0.42, tint: [0.62, 0.2, 0.9] });
    }
    for (const b of this.boxes) { b.t += dt; if (b.t < 0) continue; const k = pop(b.t * 3); const y = Math.max(0, Math.sin(Math.min(1, b.t / 0.6) * Math.PI)) * 1.6; const end = b.t > 1.5 ? Math.max(0, 1 - (b.t - 1.5) * 4) : 1; this.gifts.add(b.x, y, b.z, b.t * 5, 1.1 * k * end, { tint: b.c }); }
    this.boxes = this.boxes.filter((b) => b.t < 1.8);
    for (const s of sim.stars) { const drop = Math.max(0, s.life - 9.2) * 22; this.stars.add(s.x, drop + 0.15 * Math.sin(t * 4), s.z, t * 2, s.life < 2.5 && Math.sin(t * 18) > 0 ? 0.7 : 1, {}); this.pools.add(s.x, 0.05, s.z, 0, 3.2, { lit: 0.75, tint: [1, 0.75, 0.2] }); this.glow.add(s.x, 1.1 + drop, s.z, 6, 0.65, [1, 0.8, 0.3]); if (drop) this.glow.add(s.x, 3 + drop, s.z, 4, 0.5, [1, 0.9, 0.6]); }

    if (!edit) this.team(sim, dt);
    this.tail(sim, dt);
    // Loose bits.
    for (const b of this.bits) { b.t += dt; b.vy -= b.drop * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.06) { b.y = 0.06; b.vx *= 0.8; b.vz *= 0.8; b.vy = 0; } const k = Math.min(1, (1 - b.t / b.life) * 2.5); if (k > 0) this.specks.add(b.x, b.y, b.z, b.size * (b.soft ? 1 + b.t : 1), k * (b.soft || 1), b.c, b.spin ? b.spin + b.t * 6 : 0); }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const f of this.flakes) { const x = (((f[0] + t * 0.7 * f[3] - this.fx) % 34) + 34) % 34 - 17 + this.fx; const y = 13 - ((f[1] + t * 1.7 * f[3]) % 13); const zz = (((f[2] - this.fz) % 40) + 40) % 40 - 26 + this.fz; this.specks.add(x, y, zz, 0.13 * f[3] + 0.05, 0.75, [1, 1, 1]); }
    if (hint) for (const h of hint) this.pools.add(h[0], 0.07, h[1], 0, h[2], { lit: h[3], tint: [1, 0.9, 0.55] });

    for (const f of [...this.houses, this.wraps, this.pines, this.wood, this.grumps, this.rollers, this.gifts, this.deer, this.sled, this.stars, this.lamps, this.ice, this.pools]) f.flush();
    this.glow.flush(); this.specks.flush();
    this.gl.info.reset(); this.gl.clear(); this.gl.render(this.scene, this.cam);
  }

  team(sim, dt) {
    const { t } = this; const y = this.up; const rows = Math.ceil(sim.deer / 2); const odd = sim.deer % 2; const blink = sim.safe > 0 && sim.hits && Math.sin(t * 28) > 0 ? 1.35 : 1; const line = []; let n = 0;
    const spray = !y && !sim.over ? 1 : 0;
    for (let r = 0; r < rows; r++) {
      const d = sim.head - r * 1.35; const [x, z] = this.at(sim, d); const [bx, bz] = this.at(sim, d - 0.9); const h = Math.atan2(z - bz, x - bx); const solo = r === 0 && odd;
      for (const s of solo ? [0] : [-1, 1]) { const ph = t * 15 + n * 1.3; n++; const nx = -Math.sin(h) * 0.44 * s; const nz = Math.cos(h) * 0.44 * s; this.deer.add(x + nx, y + Math.abs(Math.sin(ph * 0.5)) * 0.2 + (y ? Math.sin(t * 6 + r) * 0.1 : 0), z + nz, Math.PI / 2 - h, 0.92, { flash: blink, step: ph, pitch: Math.sin(ph) * 0.07 - Math.min(0.5, y * 0.1) }); if (spray && this.rand() < dt * 9) this.bits.push({ x: x + nx, y: 0.1, z: z + nz, vx: this.rand() - 0.5, vz: this.rand() - 0.5, vy: 1.4, c: [0.93, 0.95, 1], soft: 0.5, size: 0.18, t: 0, life: 0.4, spin: 0, drop: 6 }); }
      line.unshift([x, z, d, 1]);
    }
    const d = sim.head - rows * 1.35 - 0.75; const [x, z] = this.at(sim, d + 0.6); const [bx, bz] = this.at(sim, d - 0.9); const h = Math.atan2(z - bz, x - bx); const cx = (x + bx) / 2; const cz = (z + bz) / 2; const lean = Math.max(-0.3, Math.min(0.3, sim.spin * -0.085)); this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * Math.min(1, dt * 7);
    this.sled.add(cx, y + 0.03 + Math.abs(Math.sin(t * 9)) * 0.03, cz, Math.PI / 2 - h, 1.12, { tint: this.sledColor, roll: this.lean, pitch: -Math.min(0.4, y * 0.08), flash: blink > 1 ? 1.35 : 0 });
    line.unshift([cx + Math.cos(h) * 0.7, cz + Math.sin(h) * 0.7, d, 1]); this.reins.set(line, 0.05, 1.18 + y);
    this.pools.add(cx, 0.05, cz, 0, 4.2, { lit: 0.4 / (1 + y), tint: [1, 0.66, 0.3] }); this.glow.add(cx, 1 + y, cz, 5, 0.22, [1, 0.7, 0.35]);
    if (spray && this.rand() < dt * (12 + Math.abs(sim.spin) * 26)) for (const s of [-1, 1]) this.bits.push({ x: cx - Math.cos(h) * 0.9 - Math.sin(h) * 0.6 * s, y: 0.1, z: cz - Math.sin(h) * 0.9 + Math.cos(h) * 0.6 * s, vx: -Math.cos(h) * 2 + Math.sin(h) * sim.spin * 0.9 + this.rand() - 0.5, vz: -Math.sin(h) * 2 - Math.cos(h) * sim.spin * 0.9 + this.rand() - 0.5, vy: 1.5 + this.rand() * 1.6, c: [0.95, 0.97, 1], soft: 0.6, size: 0.24, t: 0, life: 0.55, spin: 0, drop: 7 });
    if (y > 0.3) for (let i = 0; i < 2; i++) this.burst(cx, y, cz, 1, { speed: 1, colors: [[1, 0.85, 0.4], [1, 1, 1]], size: 0.16, spin: false, drop: 1, up: 0 });
  }

  tail(sim, dt) {
    const from = sim.cut; const to = sim.head - sim.team; const list = [];
    if (!this.up) for (const p of sim.path) { if (p.d < from || p.d > to) continue; const old = Math.min(1, (p.d - from) / 5); list.push([p.x, p.z, p.d, sim.length - (sim.head - sim.team - p.d) < 8 ? 0.35 + old * 0.65 : 1, 0.25 + 0.75 * old]); }
    if (list.length) { const [x, z] = this.at(sim, to); list.push([x, z, to, 1, 1]); }
    this.band.set(list, 0.36, 0.42, 0.1, this.t); this.halo.set(list, 1.5, 0.06);
    for (const k of this.knots) {
      k.t += dt; const e = Math.min(1, k.t / (k.happy ? 0.38 : 0.3)); if (e >= 1) { k.strip.set([], 1, 0); } else { const s = k.happy ? 1 - e * e * 0.85 : 1 + e * 0.06; let d = 0; k.strip.set(k.pts.map((p) => [k.mid[0] + (p[0] - k.mid[0]) * s, k.mid[1] + (p[1] - k.mid[1]) * s, (d += 0.3), k.happy ? 1 : 1 - e, 1]), 0.36 * (k.happy ? 1 + e * 0.6 : 1 - e), 0.45 + (k.happy ? e * 1.5 : 0)); }
      const u = k.fill.material.uniforms; u.uK.value = Math.max(0, 0.75 - k.t * 1.6); if (k.t > 0.5) k.fill.visible = false; if (this.ribbon) { const c = this.ribbon.flow === 2 ? [1, 0.7, 0.9] : this.ribbon.b; u.uC.value.set(c[0], c[1] * 0.85, c[2] * 0.6); }
    }
  }
}
