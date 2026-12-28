// Everything the player sees in 3D: the place, the boulder, stones, the plank, the measuring pole and the camera.
import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, ObjectSpaceNormalMap, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry,
  Texture, Vector3, WebGLRenderer, LinearFilter, Vector2,
} from '../vendor/three.js';
import { panorama, picture, texture } from './assets.js';
import { Painter } from './bake.js';
import { makeBody } from './body.js';
import { PLACES } from './places.js';
import { PLINTH_SCALE, plinthLedge, unpack } from './plinth.js';
import { Post } from './post.js';
import { OCCLUDERS, WATER, dress, occluders, shared } from './shading.js';
import { bounds } from './shapes.js';
import { THINGS } from './things.js';
import { MODELS } from './things-data.js';
import { Water } from './water.js';

export const FOV = 36;
export const DISTANCE = 12.4;
const PITCH = -0.115;
const PLANK = { far: 6.4, down: 1.52, scale: 0.33, gap: 0.77 };

// From phones that struggle to phones that do not.
const LEVELS = [
  { ratio: 0.7, post: false, mirror: false, shadow: 512, bake: 256 },
  { ratio: 0.85, post: false, mirror: true, shadow: 1024, bake: 384 },
  { ratio: 1, post: true, mirror: true, shadow: 1024, bake: 512 },
  { ratio: 1.4, post: true, mirror: true, shadow: 2048, bake: 512 },
];

const raw = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;

function thingBody(id, scale) {
  const { far, pos, nor, uv, idx } = MODELS[id];
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(new Int16Array(raw(pos)), (v) => (v / 32767) * far * scale), 3));
  g.setAttribute('normal', new BufferAttribute(new Int8Array(raw(nor)), 3, true));
  g.setAttribute('uv', new BufferAttribute(new Uint16Array(raw(uv)), 2, true));
  g.setIndex(new BufferAttribute(new Uint16Array(raw(idx)), 1));
  return g;
}

export class Stage {
  constructor(canvas) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const r = this.renderer;
    r.setPixelRatio(1);
    r.setSize(720, 1280, false);
    r.toneMapping = ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(FOV, 720 / 1280, 0.5, 400);
    this.camera.rotation.x = PITCH;
    this.lookY = 0.9;
    this.focus = 0.9;
    this.sway = 0;
    this.zoom = 1;
    this.shake = 0;
    this.pieces = new Map();
    this.things = new Map();
    this.drops = [];
    this.level = 2;
    this.frames = { count: 0, time: 0, good: 0, held: 0 };
    this.time = 0;
    this.canPost = !!(r.getContext().getExtension('EXT_color_buffer_float') || r.getContext().getExtension('EXT_color_buffer_half_float'));

    this.sun = new DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.camera.left = -4.6;
    s.camera.right = 4.6;
    s.camera.top = 6.5;
    s.camera.bottom = -6.5;
    s.camera.near = 2;
    s.camera.far = 40;
    s.bias = -0.0006;
    s.normalBias = 0.025;
    s.radius = 3;
    this.scene.add(this.sun, this.sun.target);
    this.water = new Water();
    this.post = new Post();
    this.scene.add(this.water.bed, this.water.surface);
    this.buildSky();
    this.setLevel(2);
  }

  async load() {
    const [grain, pd, pn, pa, sd, sn, wd, wn] = await Promise.all([
      texture('tex_grain', { repeat: true }),
      texture('plinth_diff', { color: true, repeat: true }), texture('plinth_nor', { repeat: true }), texture('plinth_arm', { repeat: true }),
      texture('shelf_diff', { color: true, repeat: true }), texture('shelf_nor', { repeat: true }),
      texture('wood_diff', { color: true, repeat: true }), texture('wood_nor', { repeat: true }),
    ]);
    this.painter = new Painter(this.renderer, grain);
    this.buildRocks(pd, pn, pa, sd, sn);
    this.buildPlank(wd, wn);
    this.buildPole(wd, wn);
    this.buildDrops();
    this.buildPlumb();
  }

  buildSky() {
    this.sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { plate: { value: null }, wb: { value: new Vector3(1, 1, 1) }, basis: { value: new Matrix4() }, span: { value: new Vector2() } },
      vertexShader: 'uniform mat4 basis; uniform vec2 span; varying vec3 vRay; void main(){ vRay=(basis*vec4(position.xy*span,-1.,0.)).xyz; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: `varying vec3 vRay; uniform sampler2D plate; uniform vec3 wb;
        #include <common>
        void main(){ vec3 d=normalize(vRay); float yaw=degrees(atan(d.x,-d.z)),pitch=degrees(asin(d.y));
          vec3 c=pow(texture2D(plate,vec2(yaw/80.+.5,(pitch+30.)/62.)).rgb,vec3(2.2)); c=min(c,vec3(.985)); gl_FragColor=vec4(c/(1.-c)*wb,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  }

  buildRocks(pd, pn, pa, sd, sn) {
    const shape = (name) => {
      const u = unpack(name);
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(u.position, 3));
      g.setAttribute('normal', new BufferAttribute(u.normal, 3));
      g.setAttribute('uv', new BufferAttribute(u.uv, 2));
      g.setIndex(new BufferAttribute(u.index, 1));
      return g;
    };
    for (const t of [pd, pn, pa, sd, sn]) t.flipY = false;
    this.plinthLook = occluders();
    this.plinth = new Mesh(shape('plinth'), dress(new MeshStandardMaterial({ map: pd, normalMap: pn, roughnessMap: pa, normalScale: new Vector2(1.1, 1.1) }), this.plinthLook));
    this.plinth.scale.setScalar(PLINTH_SCALE);
    this.plinth.position.y = -plinthLedge().peak;
    this.plinth.castShadow = true;
    this.plinth.receiveShadow = true;
    this.scene.add(this.plinth);
    const far = dress(new MeshStandardMaterial({ map: sd, normalMap: sn, roughness: 0.75 }), occluders());
    this.farRocks = new Group();
    const g = shape('shelf');
    for (const [x, y, z, size, turn] of [[-3.1, -1.25, -5.5, 1.15, 0.7], [3.5, -1.35, -8.5, 1.7, 2.2], [2.3, -1.3, -3.2, 0.55, 4], [-4.6, -1.5, -11, 1.6, 5], [-2.0, -1.28, 1.6, 0.42, 1.8]]) {
      const m = new Mesh(g, far);
      m.position.set(x, y, z);
      m.scale.setScalar(size);
      m.rotation.y = turn;
      m.castShadow = true;
      m.receiveShadow = true;
      this.farRocks.add(m);
    }
    this.scene.add(this.farRocks);
  }

  buildPlank(map, normalMap) {
    const g = new BoxGeometry(2.9, 0.13, 0.62, 90, 4, 24);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const edge = Math.abs(z) / 0.31;
      const wave = Math.sin(x * 3.1) * 0.02 + Math.sin(x * 7.7 + z * 3) * 0.008 + Math.sin(x * 17) * 0.004;
      p.setXYZ(i, x, y * (1 - 0.3 * edge ** 6) + wave * 0.5 - 0.012 * edge ** 4, z + Math.sign(z) * edge ** 3 * (wave * 1.4 - (Math.abs(y) / 0.065) ** 4 * 0.025));
      uv.setXY(i, z * 0.62 + y * 0.8 + 0.4, x * 0.42);
    }
    g.computeVertexNormals();
    this.plankLook = occluders();
    this.plankLook.uDry.value = 1;
    const m = dress(new MeshStandardMaterial({ map, normalMap, roughness: 0.82, normalScale: new Vector2(1.3, 1.3) }), this.plankLook);
    this.plank = new Mesh(g, m);
    this.plank.castShadow = true;
    this.plank.receiveShadow = true;
    // The plank and the stones on it live on their own layer, drawn last, so the water never covers them.
    this.plank.layers.set(1);
    this.sun.layers.enable(1);
    this.scene.add(this.plank);
  }

  buildPole(map, normalMap) {
    this.pole = new Group();
    const g = new CylinderGeometry(0.055, 0.075, 30, 14, 200);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const knot = 1 + 0.16 * Math.exp(-(((y * 1.0) % 1) ** 2) * 260);
      p.setXYZ(i, p.getX(i) * knot + Math.sin(y * 0.9) * 0.03, y, p.getZ(i) * knot);
    }
    g.computeVertexNormals();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.35, uv.getY(i) * 14);
    const wood = new Mesh(g, dress(new MeshStandardMaterial({ map, normalMap, roughness: 0.7, color: new Color(1.15, 0.95, 0.68) }), occluders()));
    wood.position.y = 15 + WATER - 1.5;
    wood.castShadow = true;
    wood.receiveShadow = true;
    const ring = new CylinderGeometry(0.078, 0.078, 0.022, 14);
    const cord = dress(new MeshStandardMaterial({ color: new Color(0.03, 0.02, 0.015), roughness: 0.9 }), occluders());
    const marks = new InstancedMesh(ring, cord, 25);
    const m = new Matrix4();
    for (let i = 0; i < 25; i++) marks.setMatrixAt(i, m.makeTranslation(Math.sin((i + 1 - 13.5 - WATER + 1.5 - 1.5) * 0.9) * 0, i + 1, 0));
    marks.frustumCulled = false;
    this.pole.add(wood, marks);
    this.pole.position.set(-1.78, 0, -0.75);
    this.ribbons = {};
    for (const [name, color] of [['best', new Color(0.4, 0.02, 0.018)], ['goal', new Color(0.6, 0.3, 0.03)]]) {
      const cloth = new PlaneGeometry(0.52, 0.17, 18, 3);
      cloth.translate(0.26, 0, 0);
      const r = new Mesh(cloth, dress(new MeshStandardMaterial({ color, roughness: 0.75, side: 2 }), occluders()));
      r.castShadow = true;
      r.visible = false;
      r.userData.flat = cloth.attributes.position.array.slice();
      this.pole.add(r);
      this.ribbons[name] = r;
    }
    this.scene.add(this.pole);
  }

  buildDrops() {
    const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 1, transparent: true, opacity: 0.5 });
    this.spray = new InstancedMesh(new SphereGeometry(1, 8, 6), m, 90);
    this.spray.frustumCulled = false;
    this.spray.count = 0;
    this.spray.renderOrder = 6;
    this.scene.add(this.spray);
  }

  buildPlumb() {
    const make = (g) => {
      const m = new Mesh(g, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, toneMapped: false }));
      m.renderOrder = 20;
      m.visible = false;
      this.scene.add(m);
      return m;
    };
    this.plumb = { line: make(new PlaneGeometry(0.018, 1)), dot: make(new SphereGeometry(0.045, 16, 12)), foot: make(new SphereGeometry(0.035, 16, 12)) };
  }

  async setPlace(id, overrides = {}) {
    const ticket = (this.ticket = (this.ticket || 0) + 1);
    const p = { ...PLACES[id], ...overrides };
    const [env, plate] = await Promise.all([panorama(`env_${id}`, p.balance), picture(`plate_${id}`)]);
    if (ticket !== this.ticket) {
      env.dispose();
      return;
    }
    const pmrem = new PMREMGenerator(this.renderer);
    const target = pmrem.fromEquirectangular(env);
    pmrem.dispose();
    this.envTarget?.dispose();
    this.envTarget = target;
    this.skyTexture?.dispose();
    this.skyTexture = env;
    this.plate?.dispose();
    this.plate = new Texture(plate);
    this.plate.minFilter = LinearFilter;
    this.plate.generateMipmaps = false;
    this.plate.needsUpdate = true;
    this.sky.material.uniforms.plate.value = this.plate;
    this.sky.material.uniforms.wb.value.set(...(p.balance || [1, 1, 1])).multiplyScalar(p.back ?? 1);
    this.scene.environment = target.texture;
    this.scene.environmentIntensity = p.fill;
    this.renderer.toneMappingExposure = p.exposure;
    this.sunDir = new Vector3(...p.sun).normalize();
    this.sun.color.setRGB(...p.sunColor);
    this.sun.intensity = p.light ?? 1;
    shared.uDeep.value.set(...p.deep);
    shared.uClear.value = p.clear;
    const u = this.water.uniforms;
    u.uSky.value = env;
    u.uWaves.value = p.waves;
    u.uBlend.value.set(...p.blend);
    u.uSun.value.copy(this.sunDir);
    u.uSunColor.value.set(...p.sunColor).multiplyScalar(p.light ?? 1);
    this.farRocks.rotation.y = p.turn;
    this.place = id;
    this.thumbs = new Map();
  }

  // Turns a stored panorama picture back into an ordinary photo, for the menu.
  develop(ctx, id) {
    const p = PLACES[id];
    const { width, height } = ctx.canvas;
    const picture = ctx.getImageData(0, 0, width, height);
    const tables = [0, 1, 2].map((k) => Uint8ClampedArray.from({ length: 256 }, (_, i) => {
      const c = Math.min((i / 255) ** 2.2, 0.985);
      const light = (c / (1 - c)) * (p.balance?.[k] ?? 1) * (p.back ?? 1) * p.exposure;
      return 255 * (1 - Math.exp(-light * 1.15)) ** (1 / 2.2);
    }));
    const d = picture.data;
    for (let i = 0; i < d.length; i++) if (i % 4 !== 3) d[i] = tables[i % 4][d[i]];
    ctx.putImageData(picture, 0, 0);
  }

  aimSun(dir) {
    this.sunDir.set(...dir).normalize();
    this.water.uniforms.uSun.value.copy(this.sunDir);
  }

  // Loads the pictures of one thing. A thing is only dealt once they are here; one that fails is drawn plain.
  loadThing(id) {
    if (!this.things.has(id)) {
      const entry = { state: 'loading' };
      this.things.set(id, entry);
      entry.wait = Promise.all([texture(`thing_${id}_diff`, { color: true }), texture(`thing_${id}_nor`)]).then(([map, normalMap]) => {
        for (const t of [map, normalMap]) t.flipY = false;
        Object.assign(entry, { map, normalMap, state: 'ready' });
      }).catch((error) => {
        entry.state = 'failed';
        window.lib.log(error.message);
      });
    }
    return this.things.get(id);
  }

  thingLook(id, look) {
    const { map = null, normalMap = null } = this.things.get(id) || {};
    const { rough, metal } = THINGS[id];
    return dress(new MeshStandardMaterial({ map, normalMap, roughness: rough, metalness: metal, color: map ? 0xffffff : 0x8d8579 }), look);
  }

  // One texture and one mesh per stone.
  piece(stone, bake = LEVELS[this.level].bake) {
    let piece = this.pieces.get(stone.id);
    if (piece) return piece;
    const geometry = stone.thing ? thingBody(stone.thing, stone.shape.scale) : makeBody(stone.shape);
    const paint = stone.thing ? { done: true } : this.painter.paint(geometry, stone.type, stone.shape.seed, bake);
    const look = occluders();
    let material;
    if (stone.thing) material = this.thingLook(stone.thing, look);
    else {
      const { gloss, metal } = paint.look;
      const options = { map: paint.map.texture, normalMap: paint.normal.texture, normalMapType: ObjectSpaceNormalMap, roughness: 1, metalness: metal ? 0.85 : 0 };
      material = dress(gloss ? new MeshPhysicalMaterial({ ...options, clearcoat: metal ? 0 : 0.85, clearcoatRoughness: 0.06 }) : new MeshStandardMaterial(options), look, { baked: true });
    }
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const box = bounds(stone.shape.outline, 0);
    piece = { stone, mesh, look, paint, radius: new Vector3((box.right - box.left) / 2, (box.top - box.bottom) / 2, stone.shape.depth), roll: 0, tilt: 0, z: 0, vz: 0, spin: 0 };
    this.pieces.set(stone.id, piece);
    this.scene.add(mesh);
    return piece;
  }

  discard(stone) {
    const piece = this.pieces.get(stone.id);
    if (!piece) return;
    this.scene.remove(piece.mesh);
    piece.mesh.geometry.dispose();
    piece.mesh.material.dispose();
    if (!stone.thing) this.painter.cancel(piece.paint);
    this.pieces.delete(stone.id);
  }

  clear() {
    for (const { stone } of [...this.pieces.values()]) this.discard(stone);
  }

  // Where a plank slot is in the world. The plank travels with the camera.
  slot(i) {
    const c = this.camera;
    const f = new Vector3(0, 0, -1).applyQuaternion(c.quaternion);
    const u = new Vector3(0, 1, 0).applyQuaternion(c.quaternion);
    return { x: c.position.x + (i - 1) * PLANK.gap, y: c.position.y + f.y * PLANK.far - u.y * PLANK.down + 0.055, z: c.position.z + f.z * PLANK.far - u.z * PLANK.down, scale: PLANK.scale };
  }

  rest(stone, slot, angle, lift = 0) {
    const piece = this.piece(stone);
    const s = this.slot(slot);
    const { mesh } = piece;
    mesh.layers.set(1);
    piece.look.uDry.value = 1;
    const box = bounds(stone.shape.outline, angle);
    mesh.position.set(s.x, s.y - box.bottom * s.scale + lift, s.z);
    mesh.rotation.set(0, 0, angle);
    mesh.scale.setScalar(s.scale);
    piece.onPlank = 1;
  }

  // Between plank and tower while being lifted: t = 0 on the plank, t = 1 in the tower's plane.
  carry(stone, slot, angle, x, y, t) {
    const piece = this.piece(stone);
    const { mesh } = piece;
    const s = this.slot(slot);
    mesh.layers.set(1);
    piece.look.uDry.value = 1;
    mesh.position.set(s.x + (x - s.x) * t, s.y + (y - s.y) * t, s.z * (1 - t));
    mesh.scale.setScalar(s.scale + (1 - s.scale) * t);
    mesh.rotation.set(0, 0, angle);
    piece.onPlank = 1 - t;
  }

  // Finger position (720 x 1280) to a point in the tower's plane.
  point(px, py) {
    const v = new Vector3((px / 720) * 2 - 1, 1 - (py / 1280) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    const t = -this.camera.position.z / v.z;
    return { x: this.camera.position.x + v.x * t, y: this.camera.position.y + v.y * t };
  }

  screen(x, y, z = 0) {
    const v = new Vector3(x, y, z).project(this.camera);
    return { x: (v.x + 1) * 360, y: (1 - v.y) * 640 };
  }

  splash(x, z, power) {
    this.water.splash(x, z, power);
    const n = Math.round(8 + power * 16);
    for (let i = 0; i < n && this.drops.length < 90; i++) {
      const a = Math.random() * 6.28;
      const out = (0.3 + Math.random() * 1.1) * power;
      this.drops.push({ p: new Vector3(x + Math.cos(a) * 0.25, WATER, z + Math.sin(a) * 0.25), v: new Vector3(Math.cos(a) * out, (2.2 + Math.random() * 3.6) * (0.5 + power * 0.5), Math.sin(a) * out), r: 0.009 + Math.random() ** 4 * 0.034 });
    }
  }

  showPlumb(info) {
    const { line, dot, foot } = this.plumb;
    const on = !!info;
    line.visible = on;
    dot.visible = on;
    foot.visible = on;
    if (!on) return;
    line.position.set(info.x, (info.y + info.floor) / 2, 0.02);
    line.scale.y = Math.max(0.01, info.y - info.floor);
    dot.position.set(info.x, info.y, 0.02);
    foot.position.set(info.centre ?? info.x, info.centreY ?? info.floor, 0.02);
    foot.visible = info.centre !== undefined;
    for (const m of [line, dot, foot]) {
      m.material.color.set(info.good ? 0xffc24a : 0xffffff);
      m.material.opacity = info.good ? 1 : m === line ? 0.5 : 0.85;
    }
  }

  mark(name, height, instant) {
    const r = this.ribbons[name];
    r.visible = height > 0;
    r.userData.y = height;
    if (instant || r.position.y === 0) r.position.y = height;
  }

  // Copies physics to the meshes. Once a stone is lost it also drifts and tumbles in depth, so a collapse looks fully 3D.
  follow(tower, dt) {
    for (const s of tower.stones) {
      const piece = this.pieces.get(s.id);
      if (!piece) continue;
      const p = s.body.getPosition();
      if (tower.fallen || s.lost) {
        const v = s.body.getLinearVelocity();
        const speed = Math.hypot(v.x, v.y);
        if (!piece.tumble && speed > 0.8) piece.tumble = { z: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.5), turn: (Math.random() - 0.5) * 1.6, yaw: (Math.random() - 0.5) * 1.2 };
        if (piece.tumble) {
          const k = Math.min(speed, 5) * dt;
          piece.z += piece.tumble.z * k;
          piece.roll += piece.tumble.turn * k;
          piece.tilt += piece.tumble.yaw * k;
        }
      }
      piece.mesh.layers.set(0);
      piece.onPlank = 0;
      piece.look.uDry.value = 0;
      piece.mesh.position.set(p.x, p.y, piece.z);
      piece.mesh.rotation.set(piece.roll, piece.tilt, s.body.getAngle());
      piece.mesh.scale.setScalar(1);
    }
  }

  shadeContacts() {
    const list = [...this.pieces.values()].filter((p) => p.mesh.visible);
    const fill = (look, at, skip, floor, layer) => {
      const near = [];
      for (const p of list) {
        if (p === skip || p.mesh.layers.mask !== layer) continue;
        const d = p.mesh.position.distanceTo(at) / p.mesh.scale.x;
        if (d < 5) near.push([d, p]);
      }
      near.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < OCCLUDERS; i++) {
        const p = near[i]?.[1];
        const m = p?.mesh;
        if (m) {
          look.uOccA.value[i].set(m.position.x, m.position.y, m.position.z, m.rotation.z);
          look.uOccR.value[i].copy(p.radius).multiplyScalar(m.scale.x);
        } else look.uOccA.value[i].set(0, -99, 0, 0);
      }
      look.uFloor.value = floor;
    };
    for (const p of list) fill(p.look, p.mesh.position, p, p.mesh.position.z < 2 && p.mesh.position.y < 3 && p.mesh.layers.mask === 1 ? 1 : 0, p.mesh.layers.mask);
    fill(this.plinthLook, new Vector3(0, 0, 0), null, 0, 1);
    fill(this.plankLook, this.plank.position, null, 0, 2);
  }

  setLevel(n) {
    this.level = Math.max(0, Math.min(3, n));
    const l = LEVELS[this.level];
    if (l.post && !this.canPost) {
      this.level = 1;
      this.setLevel(1);
      return;
    }
    this.renderer.setPixelRatio(l.ratio);
    this.renderer.setSize(720, 1280, false);
    if (l.post) this.post.size(Math.round(720 * l.ratio), Math.round(1280 * l.ratio));
    const s = this.sun.shadow;
    if (s.mapSize.x !== l.shadow) {
      s.mapSize.set(l.shadow, l.shadow);
      s.map?.dispose();
      s.map = null;
    }
    this.frames = { count: 0, time: 0, good: 0 };
  }

  // Watches real frame times: steps down quickly on slow phones, steps up only after a long smooth stretch.
  adapt(dt) {
    if (this.fixedLevel !== undefined || document.hidden) return;
    const f = this.frames;
    if (dt > 0.4) return;
    f.count++;
    f.time += dt;
    if (f.count < 45) return;
    const mean = f.time / f.count;
    f.count = 0;
    f.time = 0;
    if (mean > 1 / 40 && this.level > 0) {
      this.capped = this.level;
      this.setLevel(this.level - (mean > 1 / 20 ? 2 : 1));
    } else if (mean < 1 / 55) {
      if (++f.good > 6 && this.level < 3 && (this.capped === undefined || this.level + 1 < this.capped)) this.setLevel(this.level + 1);
    } else f.good = 0;
  }

  update(dt) {
    this.time += dt;
    shared.uTime.value = this.time;
    const k = 1 - Math.exp(-dt * 3.2);
    this.lookY += (this.focus - this.lookY) * k;
    this.zoomNow = (this.zoomNow ?? 1) + (this.zoom - (this.zoomNow ?? 1)) * (1 - Math.exp(-dt * 2.2));
    this.shake *= Math.exp(-dt * 7);
    const c = this.camera;
    const drift = this.sway * Math.sin(this.time * 0.22);
    const far = DISTANCE * this.zoomNow;
    c.position.set(Math.sin(drift) * far + Math.sin(this.time * 61) * this.shake * 0.03, this.lookY - Math.tan(PITCH) * far * 0.62 + Math.sin(this.time * 53) * this.shake * 0.03, Math.cos(drift) * far);
    c.rotation.set(PITCH, drift, 0, 'YXZ');
    c.updateMatrixWorld();
    // Stones were laid on the plank before the camera moved, so they move with it.
    const was = this.plank.position.clone();
    this.plank.position.set(c.position.x, this.slot(1).y - 0.075, this.slot(1).z);
    const moved = was.subVectors(this.plank.position, was);
    for (const p of this.pieces.values()) if (p.onPlank) p.mesh.position.addScaledVector(moved, p.onPlank);
    const u = this.sky.material.uniforms;
    u.basis.value.copy(c.matrixWorld);
    const h = Math.tan((FOV * Math.PI) / 360);
    u.span.value.set(h * (720 / 1280), h);
    if (this.sunDir) {
      this.sun.target.position.set(0, this.lookY + 0.4, 1.5);
      this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 20);
      this.sun.target.updateMatrixWorld();
    }
    for (const r of Object.values(this.ribbons)) {
      if (!r.visible) continue;
      r.position.y += (r.userData.y - r.position.y) * (1 - Math.exp(-dt * 4));
      const a = r.geometry.attributes.position;
      const flat = r.userData.flat;
      for (let i = 0; i < a.count; i++) {
        const x = flat[i * 3];
        const g = x / 0.52;
        a.setXYZ(i, x * (1 - g * 0.18), flat[i * 3 + 1] - g * g * 0.16 + Math.sin(this.time * 2.6 - x * 7) * 0.025 * g, 0.075 + Math.sin(this.time * 3.3 - x * 9 + r.position.y) * 0.07 * g);
      }
      a.needsUpdate = true;
      r.geometry.computeVertexNormals();
    }
    const m = new Matrix4();
    this.drops = this.drops.filter((d) => {
      d.v.y -= 11 * dt;
      d.p.addScaledVector(d.v, dt);
      return d.p.y > WATER - 0.05;
    });
    this.drops.forEach((d, i) => this.spray.setMatrixAt(i, m.makeScale(d.r, d.r * 1.25, d.r).setPosition(d.p)));
    this.spray.count = this.drops.length;
    this.spray.instanceMatrix.needsUpdate = true;
  }

  draw() {
    if (!this.envTarget) return;
    this.painter?.step();
    for (const p of this.pieces.values()) p.mesh.visible = p.paint.done;
    const { renderer: r, scene, camera } = this;
    const l = LEVELS[this.level];
    this.shadeContacts();
    const ownWater = [this.water.surface, this.water.bed, this.sky, this.plank, this.spray];
    const mirror = l.mirror && camera.position.y < 11;
    this.water.uniforms.uMirrorOn.value = mirror ? 1 : 0;
    r.shadowMap.needsUpdate = true;
    if (mirror) {
      const kept = ownWater.map((o) => o.visible);
      ownWater.forEach((o) => (o.visible = false));
      const { visible } = this.plumb.line;
      Object.values(this.plumb).forEach((o) => (o.visible = false));
      this.water.reflect(r, scene, camera);
      ownWater.forEach((o, i) => (o.visible = kept[i]));
      this.plumb.line.visible = visible;
      this.plumb.dot.visible = visible;
      this.plumb.foot.visible = visible && this.plumb.foot.userData.on !== false;
    }
    r.setRenderTarget(l.post ? this.post.main : null);
    r.render(scene, camera);
    r.autoClear = false;
    r.clearDepth();
    camera.layers.set(1);
    r.shadowMap.needsUpdate = true;
    r.render(scene, camera);
    camera.layers.set(0);
    r.autoClear = true;
    if (l.post) this.post.finish(r, this.time);
  }

  // A small picture of one mineral or thing for the collection.
  portrait(type, shape, canvas) {
    const size = canvas.width;
    const thing = THINGS[type] && type;
    const stone = { id: `portrait-${type}`, type, shape, thing };
    const piece = this.piece(stone, 256);
    this.scene.remove(piece.mesh);
    const scene = new Scene();
    scene.environment = this.envTarget.texture;
    scene.environmentIntensity = this.scene.environmentIntensity * 1.3;
    const sun = new DirectionalLight(this.sun.color, 0.8);
    sun.position.set(-2, 3, 3);
    piece.look.uFloor.value = 0;
    piece.mesh.position.set(0, 0, 0);
    piece.mesh.rotation.set(0.25, -0.35, 0.12);
    piece.mesh.scale.setScalar(1);
    if (thing) {
      const box = bounds(shape.outline, 0);
      const fit = 1.62 / Math.max(box.right - box.left, box.top - box.bottom);
      piece.mesh.position.set((-(box.left + box.right) / 2) * fit, (-(box.top + box.bottom) / 2) * fit, 0);
      piece.mesh.rotation.set(0.12, -0.3, 0);
      piece.mesh.scale.setScalar(fit);
    }
    scene.add(piece.mesh, sun);
    const c = new PerspectiveCamera(22, 1, 0.1, 50);
    c.position.set(0, 0, 5.2);
    const r = this.renderer;
    const ratio = r.getPixelRatio();
    r.setPixelRatio(1);
    r.setSize(size, size, false);
    if (!thing) this.painter.finish(piece.paint);
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(null);
    r.render(scene, c);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(r.domElement, 0, 0);
    r.setPixelRatio(ratio);
    r.setSize(720, 1280, false);
    this.discard(stone);
  }

  // A clean picture of the tower, without the plank.
  photo(canvas) {
    const { focus, lookY, zoomNow } = this;
    const top = Math.max(0, ...[...this.pieces.values()].filter((p) => p.mesh.layers.mask === 1 && p.mesh.visible).map((p) => p.mesh.position.y + 0.5));
    this.lookY = Math.max(1.2, top * 0.62 + 0.9);
    this.focus = this.lookY;
    this.zoomNow = Math.max(1, (top + 2.2) / 5.6);
    const shy = [...this.pieces.values()].filter((p) => p.mesh.layers.mask !== 1);
    const layers = [this.plank, ...shy.map((p) => p.mesh)];
    layers.forEach((m) => m.layers.set(2));
    this.update(0);
    this.draw();
    layers.forEach((m) => m.layers.set(1));
    const el = this.renderer.domElement;
    const w = el.width;
    canvas.getContext('2d').drawImage(el, 0, el.height * 0.08, w, w * 1.5, 0, 0, canvas.width, canvas.height);
    Object.assign(this, { focus, lookY, zoomNow });
    this.update(0);
  }
}
