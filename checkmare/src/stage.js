// The 3D scene: camera, light, board, pieces and the air around them.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, NoToneMapping, ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from '../vendor/three.js';
import { KINDS, air, loadArmy, pieceMaterial, shardsOf } from './army.js';
import { makeEnv } from './env.js';
import { Effects } from './fx.js';
import { Post } from './post.js';
import { FINISHES, REALMS } from './realms.js';

export const WIDTH = 720;
export const HEIGHT = 1280;
const LEVELS = [{ scale: 0.7, samples: 0, shadow: 512 }, { scale: 0.85, samples: 2, shadow: 1024 }, { scale: 1, samples: 4, shadow: 1024 }, { scale: 1.4, samples: 4, shadow: 2048 }];
export const LENS = 1.55;
const TALL = [0, 0.95, 1.2, 1.35, 1.1, 1.45, 1.6];

export const spot = (square, out = new Vector3()) => out.set((square & 3) - 1.5, 0, 3.5 - (square >> 2));

export class Stage {
  constructor(view, quality) {
    this.view = view;
    this.renderer = new WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(21, WIDTH / HEIGHT, 1, 90);
    this.post = new Post();
    this.fx = new Effects(this.scene);
    this.fx.camera = this.camera;
    this.armies = {};
    this.pieces = new Set();
    this.shake = 0;
    this.time = 0;
    this.slow = 1;

    this.key = new DirectionalLight('#fff', 2.4);
    this.key.position.set(-4.5, 9, 3.2);
    this.key.castShadow = true;
    Object.assign(this.key.shadow.camera, { left: -5.2, right: 5.2, top: 5.2, bottom: -5.2, near: 1, far: 22 });
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.radius = 3;
    this.fill = new HemisphereLight('#89f', '#111', 0.45);
    this.rival = new PointLight('#f40', 8, 14, 1.6);
    this.rival.position.set(0, 2.6, -6.2);
    this.flash = new PointLight('#fff', 0, 7, 1.7);
    this.scene.add(this.key, this.key.target, this.fill, this.rival, this.flash);

    const top = new PlaneGeometry(4.9, 8.9).rotateX(-Math.PI / 2);
    const uv = top.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    this.top = new Mesh(top, new MeshStandardMaterial());
    this.top.receiveShadow = true;
    this.side = new Mesh(skirt(4.9, 8.9, 0.42), new MeshStandardMaterial({ color: '#17120f', roughness: 0.5, metalness: 0.4 }));
    this.scene.add(this.top, this.side);
    this.mist = new Mesh(new PlaneGeometry(26, 30).rotateX(-Math.PI / 2), new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { time: air.time, hue: { value: new Color() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float time; uniform vec3 hue;
        float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p=vUv*.42+vec2(time*.05,time*.02); float v=n(p)*.6+n(p*2.3-time*.06)*.4; float d=max(abs(vUv.x)-2.45,abs(vUv.y)-4.45); float near=exp(-max(d,0.)*.55); v=smoothstep(.28,.9,v)*near; gl_FragColor=vec4(hue*v*.75,v*.6); }`,
    }));
    this.mist.position.y = -0.7;
    this.mist.renderOrder = 1;
    this.scene.add(this.mist);

    // One tile marker per square, drawn by a small shader: 1 chosen, 2 can go here, 3 can take, 4 last move, 5 hint, 6 king in danger.
    const tile = new PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2);
    this.marks = Array.from({ length: 32 }, (_, s) => {
      const m = new Mesh(tile, new ShaderMaterial({
        transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { kind: { value: 0 }, time: air.time, on: { value: 0 }, hue: { value: new Color() } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vUv; uniform float kind,time,on; uniform vec3 hue;
          void main(){ float r=length(vUv),a=atan(vUv.y,vUv.x),b=max(abs(vUv.x),abs(vUv.y)); float v=0.; float beat=.8+.2*sin(time*5.);
            float edge=smoothstep(.12,0.,abs(b-.9)); float ring=smoothstep(.05,0.,abs(r-.42))+smoothstep(.42,.0,r)*.5;
            if(kind<1.5) v=edge*1.1+smoothstep(1.,.2,b)*.28;
            else if(kind<2.5) v=ring*beat*1.1;
            else if(kind<3.5){ float w=.05+.05*step(.5,fract(a*4./6.2832+time*.16)); v=smoothstep(w,0.,abs(r-.86))*1.8*beat+smoothstep(.4,1.,r)*step(r,.9)*.4; }
            else if(kind<4.5) v=edge*.35+smoothstep(1.,.0,b)*.16;
            else if(kind<5.5) v=(ring+edge)*(.6+.6*sin(time*7.));
            else v=(edge+smoothstep(1.2,.2,r)*.6)*(.7+.5*sin(time*8.));
            gl_FragColor=vec4(hue*v*on,1.); }`,
      }));
      spot(s, m.position).y = 0.008;
      m.visible = false;
      m.renderOrder = 2;
      this.scene.add(m);
      return m;
    });

    this.view3 = { pos: new Vector3(), look: new Vector3() };
    this.home = this.frame();
    this.view3.pos.copy(this.home.pos);
    this.view3.look.copy(this.home.look);
    this.quality(quality);
  }

  // The playing view: the closest camera that keeps the whole board inside the picture.
  frame() {
    const angle = 0.95;
    const look = new Vector3(0, 0.15, -0.28);
    const pos = new Vector3();
    const p = new Vector3();
    let near = 8;
    let far = 60;
    for (let i = 0; i < 30; i++) {
      const d = (near + far) / 2;
      pos.set(0, Math.sin(angle) * d, Math.cos(angle) * d).add(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
      this.camera.updateMatrixWorld();
      let fits = true;
      for (const [x, y, z] of [[2.42, 0, 4.42], [2.2, 1.5, -3.5]]) {
        p.set(x, y, z).project(this.camera);
        if (Math.abs(p.x) > 0.995 || p.y > 0.86 || p.y < -0.83) fits = false;
      }
      if (fits) far = d;
      else near = d;
    }
    pos.set(0, Math.sin(angle) * far, Math.cos(angle) * far).add(look);
    return { pos, look };
  }

  // Puts the camera at a place. Distances are written for a wider lens, so they are stretched for this one.
  shoot(pos, look) {
    this.view3.look.copy(look);
    this.view3.pos.copy(pos).sub(look).multiplyScalar(LENS).add(look);
  }

  quality(q) {
    this.auto = q === 'auto' || q === undefined;
    this.grade = this.auto ? 2 : Number(q);
    this.apply();
  }

  apply() {
    const g = LEVELS[this.grade];
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(WIDTH * g.scale), Math.round(HEIGHT * g.scale), false);
    this.post.size(Math.round(WIDTH * g.scale), Math.round(HEIGHT * g.scale), g.samples);
    this.fx.points.material.uniforms.tall.value = HEIGHT * g.scale;
    if (this.key.shadow.mapSize.x !== g.shadow) {
      this.key.shadow.mapSize.set(g.shadow, g.shadow);
      this.key.shadow.map?.dispose();
      this.key.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.watch = { frames: -40, sum: 0 };
  }

  army(name) {
    return (this.armies[name] ||= loadArmy(window.lib.getAsset(`army_${name}`).url, this.renderer).catch((e) => { delete this.armies[name]; throw e; }));
  }

  // Keeps the player's court and at most two others in memory.
  forget(keep) {
    for (const name of Object.keys(this.armies)) {
      if (name === 'dawn' || keep.includes(name)) continue;
      this.armies[name].then((a) => a.dispose()).catch(() => {});
      delete this.armies[name];
    }
  }

  async enter(name, dread = 0, light = 1) {
    const realm = REALMS[name];
    const [army] = await Promise.all([this.army(name), this.backdrop(name)]);
    this.realm = realm;
    this.realmName = name;
    if (this.envName !== name) {
      this.env?.dispose();
      this.env = makeEnv(this.renderer, realm.env);
      this.envName = name;
      this.scene.environment = this.env.texture;
    }
    this.scene.background = this.back;
    this.scene.backgroundIntensity = realm.back;
    const dim = (1 - dread * 0.18) * light;
    this.scene.environmentIntensity = 0.95 * dim;
    this.key.color.set(realm.key);
    this.key.intensity = realm.keyPower * dim;
    this.fill.color.set(realm.fill);
    this.rival.color.set(realm.rival);
    this.rival.intensity = realm.rivalPower * (0.8 + dread);
    air.rim.value.set(realm.rim);
    air.rimPower.value = realm.rimPower;
    this.mist.material.uniforms.hue.value.set(realm.mist);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = realm.exposure;
    this.top.material.dispose();
    this.boardLook = { glow: 0.75 + dread * 0.6, pulse: 0.25, uGlow: { value: 0.75 + dread * 0.6 }, rim: { value: new Color(0) } };
    this.top.material = pieceMaterial(army.board, this.boardLook);
    this.side.material.color.set(realm.mist).multiplyScalar(0.12);
    this.renderer.shadowMap.needsUpdate = true;
    return army;
  }

  backdrop(name) {
    const url = window.lib.getAsset(`back_${name}`)?.url;
    if (!url || this.backName === name) return null;
    return new Promise((done) => {
      new TextureLoader().setCrossOrigin('anonymous').load(url, (t) => {
        t.colorSpace = SRGBColorSpace;
        this.back?.dispose();
        this.back = t;
        this.backName = name;
        done();
      }, undefined, done);
    });
  }

  // side 1 is the player. look carries the shared glow of an army.
  piece(armyName, army, side, kind, square, look) {
    const name = KINDS[kind];
    const mesh = new Mesh(army.kinds[name], pieceMaterial(army.maps, look));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const piece = { mesh, side, kind, name, army, armyName, look, square, fx: mesh.material.userData.fx, tall: TALL[kind], face: (side > 0 ? Math.PI : 0) + (kind === 2 ? -0.7 : 0), phase: Math.random() * 6, size: 1.1 * (look.size?.[kind] || 1) };
    mesh.rotation.y = piece.face;
    mesh.scale.setScalar(piece.size);
    spot(square, mesh.position);
    this.scene.add(mesh);
    this.pieces.add(piece);
    this.stir();
    return piece;
  }

  remove(piece) {
    this.scene.remove(piece.mesh);
    piece.mesh.material.dispose();
    this.pieces.delete(piece);
    this.stir();
  }

  clear() {
    for (const p of [...this.pieces]) this.remove(p);
  }

  // Swaps the piece for its pieces.
  shatter(piece, push, clock, seconds = 0.95) {
    const mat = pieceMaterial(piece.army.maps, piece.look, true);
    const mesh = new Mesh(shardsOf(piece.army, piece.name), mat);
    mesh.position.copy(piece.mesh.position);
    mesh.rotation.copy(piece.mesh.rotation);
    mesh.scale.copy(piece.mesh.scale);
    mesh.frustumCulled = false;
    const fx = mat.userData.fx;
    fx.uPush.value.copy(push).applyAxisAngle(new Vector3(0, 1, 0), -mesh.rotation.y);
    this.remove(piece);
    this.scene.add(mesh);
    return clock.run(seconds, (t) => { fx.uShatter.value = t * 1.3; fx.uFlash.value = Math.max(0, 1 - t * 4) * 1.6; }).then(() => { this.scene.remove(mesh); mat.dispose(); });
  }

  // Compiles the rarely seen shaders early, so the first capture does not stutter.
  warm(army, look) {
    const mesh = new Mesh(shardsOf(army, 'pawn'), pieceMaterial(army.maps, look, true));
    mesh.position.y = -30;
    const mats = [...this.fx.rings, ...this.fx.pillars, ...this.fx.bolts, ...this.marks.slice(0, 1)];
    const was = mats.map((m) => m.visible);
    for (const m of mats) m.visible = true;
    this.scene.add(mesh);
    this.renderer.compile(this.scene, this.camera);
    mats.forEach((m, i) => { m.visible = was[i]; });
    this.scene.remove(mesh);
    const todo = Object.keys(army.kinds);
    const next = () => { if (todo.length) { shardsOf(army, todo.shift()); setTimeout(next, 60); } };
    setTimeout(next, 400);
  }

  mark(square, kind, color, on = 1) {
    const m = this.marks[square];
    m.visible = kind > 0;
    m.material.uniforms.kind.value = kind;
    m.material.uniforms.on.value = on;
    if (color) m.material.uniforms.hue.value.set(color);
  }

  unmark() {
    for (const m of this.marks) m.visible = false;
  }

  stir() {
    this.renderer.shadowMap.needsUpdate = true;
    this.moving = 0.2;
  }

  // Where a touch lands: the square on the board, and the piece whose body is under the finger.
  pick(clientX, clientY) {
    const r = this.view.getBoundingClientRect();
    const at = new Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2);
    const ray = (this.ray ||= new Raycaster());
    ray.setFromCamera(at, this.camera);
    const { origin, direction } = ray.ray;
    const t = -origin.y / direction.y;
    const x = origin.x + direction.x * t;
    const z = origin.z + direction.z * t;
    const square = Math.abs(x) < 2.1 && Math.abs(z) < 4.12 ? Math.max(0, Math.min(3, Math.floor(x + 2))) + 4 * Math.max(0, Math.min(7, Math.floor(4 - z))) : -1;
    let body = null;
    let near = 1e9;
    for (const p of this.pieces) {
      // Closest approach of the ray to the piece's upright axis.
      const { x: px, z: pz } = p.mesh.position;
      const k = ((px - origin.x) * direction.x + (pz - origin.z) * direction.z) / (direction.x ** 2 + direction.z ** 2);
      const h = origin.y + direction.y * k;
      const off = Math.hypot(origin.x + direction.x * k - px, origin.z + direction.z * k - pz);
      if (h > 0 && h < p.tall && off < 0.34 && k < near) { near = k; body = p; }
    }
    return { square, body, x, z };
  }

  // Screen position (720 x 1280) of a point above a square.
  where(square, up = 0) {
    const p = spot(square, new Vector3());
    p.y = up;
    p.project(this.camera);
    return { x: (p.x + 1) * 360, y: (1 - p.y) * 640 };
  }

  update(dt) {
    this.time += dt;
    air.time.value = this.time;
    this.fx.update(dt);
    this.flash.intensity *= Math.exp(-dt * 7);
    this.shake *= Math.exp(-dt * 7);
    if (this.realm && this.motes !== false) this.breathe(dt);
    for (const p of this.pieces) {
      if (p.busy) continue;
      p.mesh.scale.y = p.size * (1 + (p.side < 0 ? 0.012 : 0.005) * Math.sin(this.time * 1.7 + p.phase));
    }
    const { pos, look } = this.view3;
    const s = this.shake;
    const t = this.time;
    this.camera.position.set(pos.x + Math.sin(t * 0.35) * 0.1 + Math.sin(t * 61) * s * 0.12, pos.y + Math.sin(t * 73) * s * 0.12, pos.z + Math.cos(t * 0.27) * 0.08);
    this.camera.up.set(Math.sin(t * 57) * s * 0.02, 1, 0);
    this.camera.lookAt(look);
  }

  breathe(dt) {
    this.puff = (this.puff || 0) + dt;
    const { motes, mote } = this.realm;
    const every = motes === 'ember' || motes === 'spark' ? 0.09 : 0.14;
    while (this.puff > every) {
      this.puff -= every;
      const x = (Math.random() - 0.5) * 7;
      const z = (Math.random() - 0.5) * 11;
      const r = Math.random();
      if (motes === 'dust') this.fx.dot(x, r * 3, z, 0.1, 0.04, 0.05, 0.035, 5, mote, 0.7, 0, 0.0, 0.1);
      else if (motes === 'spark') this.fx.dot(x, -0.5, z, (r - 0.5) * 0.5, 0.9 + r, 0, 0.032, 3, mote, 3, 0, 0.1, 0.2, 1.5);
      else if (motes === 'soul') this.fx.dot(x, r - 0.6, z, (r - 0.5) * 0.3, 0.35, 0, 0.055 + 0.05 * r, 4.5, mote, 0.9, 0, 0.05, 0.2, 1);
      else if (motes === 'bubble') this.fx.dot(x, -0.6, z, 0, 0.7 + r * 0.4, 0, 0.03 + 0.04 * r, 4, mote, 0.8, 0, 0.1, 0.2, 2.5);
      else this.fx.dot(x, -0.6, z, (r - 0.5) * 0.8, 1 + r * 1.3, (r - 0.5) * 0.4, 0.04, 3, mote, 4, 0, 0.2, 0.3, 2);
    }
  }

  render(dt) {
    if (this.moving > 0) { this.moving -= dt; this.renderer.shadowMap.needsUpdate = true; }
    this.renderer.setRenderTarget(this.post.main);
    const mapping = this.renderer.toneMapping;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.render(this.scene, this.camera);
    this.renderer.toneMapping = mapping;
    this.post.finish(this.renderer, this.time);
  }

  // Steps the picture quality down when frames come late.
  judge(ms) {
    if (!this.auto || document.hidden) return;
    const w = this.watch;
    if (ms > 250) return;
    if (++w.frames <= 0) return;
    w.sum += ms;
    if (w.frames >= 70) {
      const mean = w.sum / w.frames;
      if (mean > 23 && this.grade > 0) { this.grade--; this.apply(); }
      else this.watch = { frames: 0, sum: 0 };
    }
  }

  finish(id) {
    const f = FINISHES.find((x) => x.id === id) || FINISHES[0];
    return { tint: f.stone, metal: f.metal };
  }

  dispose() {
    this.clear();
    this.forget([]);
    this.post.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

function skirt(w, d, h) {
  const x = w / 2;
  const z = d / 2;
  const c = [[-x, z], [x, z], [x, -z], [-x, -z]];
  const pos = [];
  const normal = [];
  const index = [];
  c.forEach(([ax, az], i) => {
    const [bx, bz] = c[(i + 1) % 4];
    const n = i * 4;
    pos.push(ax, 0, az, bx, 0, bz, bx * 0.94, -h, bz * 0.97, ax * 0.94, -h, az * 0.97);
    const nx = (az - bz) / -Math.hypot(ax - bx, az - bz);
    const nz = (bx - ax) / Math.hypot(ax - bx, az - bz);
    for (let k = 0; k < 4; k++) normal.push(nx * -1 * -1, -0.2, nz);
    index.push(n, n + 2, n + 1, n, n + 3, n + 2);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setIndex(index);
  return g;
}
