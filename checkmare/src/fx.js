// Everything that flares and fades: particles, shock rings, pillars of light and lightning. All of it is pooled.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, CylinderGeometry, DoubleSide, DynamicDrawUsage, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, ShaderMaterial, Vector3,
} from '../vendor/three.js';

const MAX = 1100;
const c1 = new Color();

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.at = 0;
    this.p = { pos: new Float32Array(MAX * 3), vel: new Float32Array(MAX * 3), color: new Float32Array(MAX * 4), size: new Float32Array(MAX), life: new Float32Array(MAX), span: new Float32Array(MAX), pull: new Float32Array(MAX), drag: new Float32Array(MAX), swirl: new Float32Array(MAX), base: new Float32Array(MAX) };
    const g = (this.dots = new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(this.p.pos, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('tone', new BufferAttribute(this.p.color, 4).setUsage(DynamicDrawUsage));
    g.setAttribute('size', new BufferAttribute(this.p.size, 1).setUsage(DynamicDrawUsage));
    // Colour is added over what is behind; alpha says how much of that is hidden, so smoke and sparks share one draw.
    this.points = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { tall: { value: 1280 } },
      vertexShader: 'attribute vec4 tone; attribute float size; varying vec4 vTone; uniform float tall; void main(){ vTone=tone; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(200.,size*tall*5.2/-p.z); }',
      fragmentShader: 'varying vec4 vTone; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float a=1.-d; a=a*a*(1.+2.*a*a); gl_FragColor=vec4(vTone.rgb*a,vTone.a*min(1.,a)); }',
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);

    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 8 }, () => {
      const m = new Mesh(flat, new ShaderMaterial({
        transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: { value: 1 }, hue: { value: new Color() }, power: { value: 1 }, kind: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vUv; uniform float t,power,kind; uniform vec3 hue;
          void main(){ float r=length(vUv),a=atan(vUv.y,vUv.x); float k=1.-t; float v=0.;
            if(kind<.5){ float w=.16*k+.02; v=smoothstep(w,0.,abs(r-t*.92))*k*k+smoothstep(t,0.,r)*.25*k*k; }
            else if(kind<1.5){ float s=a*8./6.2832+t*1.2; float tick=smoothstep(.1,.02,abs(fract(s)-.5)-.12); float i=smoothstep(.03,.0,abs(r-.86))+smoothstep(.02,0.,abs(r-.62))+tick*smoothstep(.1,.06,abs(r-.74)); v=i*sin(min(1.,t*4.)*1.57)*smoothstep(1.,.55,t); }
            else { float s=0.; for(int i=0;i<3;i++){ float q=float(i)*2.1+hue.g*9.; s+=smoothstep(.05,0.,abs(sin(a*2.5+q+sin(r*11.+q)*.55))*r)*smoothstep(t*1.6,t*1.6-.3,r); } v=s*k*1.3*smoothstep(1.,.5,r); }
            gl_FragColor=vec4(hue*v*power,1.); }`,
      }));
      m.visible = false;
      m.renderOrder = 3;
      scene.add(m);
      return m;
    });
    const tube = new CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
    this.pillars = Array.from({ length: 3 }, () => {
      const m = new Mesh(tube, new ShaderMaterial({
        transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { t: { value: 1 }, hue: { value: new Color() }, power: { value: 1 } },
        vertexShader: 'varying vec2 vUv; varying float f; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); f=abs(normalize(normalMatrix*normal).z); gl_Position=projectionMatrix*p; }',
        fragmentShader: 'varying vec2 vUv; varying float f; uniform float t,power; uniform vec3 hue; void main(){ float s=.65+.35*sin(vUv.x*50.+t*9.)*sin(vUv.x*31.-t*14.); float v=f*f*s*pow(1.-vUv.y,1.6)*sin(min(1.,t*5.)*1.57)*smoothstep(1.,.45,t); gl_FragColor=vec4(hue*v*power,1.); }',
      }));
      m.visible = false;
      m.renderOrder = 4;
      scene.add(m);
      return m;
    });
    this.bolts = Array.from({ length: 5 }, () => {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(13 * 2 * 3), 3).setUsage(DynamicDrawUsage));
      geo.setAttribute('side', new BufferAttribute(Float32Array.from({ length: 26 }, (_, i) => (i % 2 ? 1 : -1)), 1));
      const index = [];
      for (let i = 0; i < 12; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geo.setIndex(index);
      const m = new Mesh(geo, new ShaderMaterial({
        transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { hue: { value: new Color() }, k: { value: 0 } },
        vertexShader: 'attribute float side; varying float s; void main(){ s=side; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying float s; uniform vec3 hue; uniform float k; void main(){ float a=1.-abs(s); gl_FragColor=vec4((hue*a*2.+vec3(smoothstep(.65,1.,a)*3.))*k,1.); }',
      }));
      m.visible = false;
      m.frustumCulled = false;
      m.renderOrder = 6;
      scene.add(m);
      return m;
    });
    this.running = [];
  }

  // One particle. hide is 0 for light, up to 1 for smoke and dust.
  dot(x, y, z, vx, vy, vz, size, life, color, power = 1, hide = 0, pull = 0, drag = 1.5, swirl = 0) {
    const { p } = this;
    const i = (this.at = (this.at + 1) % MAX);
    p.pos.set([x, y, z], i * 3);
    p.vel.set([vx, vy, vz], i * 3);
    c1.set(color).multiplyScalar(power);
    p.color.set([c1.r, c1.g, c1.b, hide], i * 4);
    p.base[i] = size;
    p.span[i] = p.life[i] = life;
    p.pull[i] = pull;
    p.drag[i] = drag;
    p.swirl[i] = swirl;
  }

  burst(at, n, color, { speed = 2, up = 1.5, size = 0.06, life = 0.7, power = 3, hide = 0, pull = -3, y = 0.4, spread = 0.15, drag = 1.5, swirl = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const s = speed * (0.35 + Math.random() * 0.9);
      const r = spread * Math.random();
      this.dot(at.x + Math.cos(a) * r, (at.y || 0) + y * (0.4 + Math.random()), at.z + Math.sin(a) * r, Math.cos(a) * s, up * (0.3 + Math.random()), Math.sin(a) * s, size * (0.6 + Math.random() * 0.9), life * (0.6 + Math.random() * 0.7), color, power, hide, pull, drag, swirl);
    }
  }

  dust(at, n, color = '#8a8078', wide = 1.2) {
    this.burst(at, n, color, { speed: wide, up: 0.35, size: 0.22, life: 0.75, power: 0.16, hide: 0.3, pull: 0.1, y: 0.04, spread: 0.3, drag: 3 });
  }

  ring(at, color, size = 2, seconds = 0.5, kind = 0, power = 2.2) {
    const m = this.rings.find((r) => !r.visible) || this.rings[0];
    m.visible = true;
    m.position.set(at.x, 0.012 + Math.random() * 0.004, at.z);
    m.scale.setScalar(size);
    m.rotation.y = Math.random() * 6.28;
    m.material.uniforms.hue.value.set(color);
    m.material.uniforms.power.value = power;
    m.material.uniforms.kind.value = kind;
    this.start(m, seconds);
  }

  pillar(at, color, radius = 0.42, tall = 4, seconds = 0.9, power = 1.8) {
    const m = this.pillars.find((r) => !r.visible) || this.pillars[0];
    m.visible = true;
    m.position.set(at.x, 0, at.z);
    m.scale.set(radius, tall, radius);
    m.material.uniforms.hue.value.set(color);
    m.material.uniforms.power.value = power;
    this.start(m, seconds);
  }

  start(m, seconds) {
    this.running = this.running.filter((r) => r.m !== m);
    m.material.uniforms.t.value = 0;
    this.running.push({ m, t: 0, seconds });
  }

  bolt(from, to, color, seconds = 0.28, camera = this.camera) {
    const m = this.bolts.find((r) => !r.visible) || this.bolts[0];
    const a = m.geometry.attributes.position;
    const d = new Vector3().subVectors(to, from);
    const side = new Vector3().crossVectors(d, camera.getWorldDirection(new Vector3())).normalize();
    const q = new Vector3();
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const w = Math.sin(u * Math.PI);
      q.copy(from).addScaledVector(d, u);
      q.addScaledVector(side, (Math.random() - 0.5) * 0.34 * w);
      q.y += (Math.random() - 0.5) * 0.22 * w;
      const thick = 0.05 + 0.03 * w;
      a.setXYZ(i * 2, q.x - side.x * thick, q.y - side.y * thick, q.z - side.z * thick);
      a.setXYZ(i * 2 + 1, q.x + side.x * thick, q.y + side.y * thick, q.z + side.z * thick);
    }
    a.needsUpdate = true;
    m.visible = true;
    m.material.uniforms.hue.value.set(color);
    m.life = m.span = seconds;
  }

  update(dt) {
    const { p } = this;
    for (let i = 0; i < MAX; i++) {
      if (p.life[i] <= 0) continue;
      p.life[i] -= dt;
      const k = Math.max(0, p.life[i] / p.span[i]);
      const j = i * 3;
      const slow = Math.exp(-p.drag[i] * dt);
      if (p.swirl[i]) {
        const s = p.swirl[i] * dt;
        const x = p.vel[j];
        p.vel[j] = x * Math.cos(s) - p.vel[j + 2] * Math.sin(s);
        p.vel[j + 2] = x * Math.sin(s) + p.vel[j + 2] * Math.cos(s);
      }
      p.vel[j] *= slow;
      p.vel[j + 2] *= slow;
      p.vel[j + 1] = p.vel[j + 1] * slow + p.pull[i] * dt;
      p.pos[j] += p.vel[j] * dt;
      p.pos[j + 1] += p.vel[j + 1] * dt;
      p.pos[j + 2] += p.vel[j + 2] * dt;
      if (p.pos[j + 1] < 0.02 && p.pull[i] < 0) { p.pos[j + 1] = 0.02; p.vel[j + 1] *= -0.35; }
      const hide = p.color[i * 4 + 3];
      p.size[i] = hide > 0 ? p.base[i] * (1.6 - 0.8 * k) * Math.min(1, k * 2) : p.base[i] * Math.min(1, k * 1.7) * Math.min(1, (1 - k) * 12 + 0.2);
      if (p.life[i] <= 0) p.size[i] = 0;
    }
    for (const n of ['position', 'tone', 'size']) this.dots.attributes[n].needsUpdate = true;
    this.running = this.running.filter((r) => {
      r.t += dt;
      r.m.material.uniforms.t.value = Math.min(1, r.t / r.seconds);
      if (r.t < r.seconds) return true;
      r.m.visible = false;
      return false;
    });
    for (const b of this.bolts) {
      if (!b.visible) continue;
      b.life -= dt;
      b.material.uniforms.k.value = (b.life / b.span) * (0.6 + 0.4 * Math.random());
      if (b.life <= 0) b.visible = false;
    }
  }
}
