// Water: a mirror image of the tower broken up by ripples, the panorama for the sky, and rings from splashes.
import { CustomBlending, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, HalfFloatType } from '../vendor/three.js';
import { WATER, shared } from './shading.js';
import { seeded } from './shapes.js';

const RINGS = 8;

function rippleTile(size = 256) {
  const random = seeded(77);
  const waves = Array.from({ length: 46 }, () => {
    const k = 1 + Math.floor(random() ** 1.7 * 15);
    const a = random() * Math.PI * 2;
    const kx = Math.round(Math.cos(a) * k);
    const ky = Math.round(Math.sin(a) * k);
    return [kx, ky, random() * 6.28, 1 / (Math.hypot(kx, ky) + 1) ** 0.9];
  });
  const slope = new Float32Array(size * size * 2);
  let peak = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sx = 0;
      let sy = 0;
      for (const [kx, ky, phase, gain] of waves) {
        const c = Math.cos(((kx * x + ky * y) / size) * Math.PI * 2 + phase) * gain;
        sx += c * kx;
        sy += c * ky;
      }
      slope.set([sx, sy], (y * size + x) * 2);
      peak = Math.max(peak, Math.abs(sx), Math.abs(sy));
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) data.set([128 + (slope[i * 2] / peak) * 127, 128 + (slope[i * 2 + 1] / peak) * 127, 0, 255], i * 4);
  const t = new DataTexture(data, size, size);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export class Water {
  constructor() {
    this.camera = new PerspectiveCamera();
    this.matrix = new Matrix4();
    this.target = new WebGLRenderTarget(360, 640, { type: HalfFloatType, generateMipmaps: false });
    this.rings = Array.from({ length: RINGS }, () => new Vector4(0, 0, -100, 0));
    this.ringAt = 0;
    this.uniforms = {
      ...shared,
      uSky: { value: null },
      uMirrorMap: { value: this.target.texture },
      uMirrorOn: { value: 1 },
      uMatrix: { value: this.matrix },
      uRipple: { value: rippleTile() },
      uRings: { value: this.rings },
      uWaves: { value: 1 },
      uBlend: { value: new Vector2(10, 40) },
      uSun: { value: new Vector3() },
      uSunColor: { value: new Vector3() },
      uFill: { value: 1 },
    };
    const material = new ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform mat4 uMatrix; varying vec4 vMirror; varying vec3 vSpot;
        void main(){ vec4 w=modelMatrix*vec4(position,1.); vSpot=w.xyz; vMirror=uMatrix*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        varying vec4 vMirror; varying vec3 vSpot;
        uniform sampler2D uSky,uMirrorMap,uRipple; uniform vec4 uRings[${RINGS}];
        uniform float uTime,uWaves,uMirrorOn,uFill; uniform vec2 uBlend; uniform vec3 uDeep,uSun,uSunColor;
        #include <common>
        void main(){
          vec3 eye=vSpot-cameraPosition; float far=length(eye); vec3 look=eye/far;
          vec2 p=vSpot.xz;
          vec2 s=(texture2D(uRipple,p*.045+uTime*vec2(.006,.011)).xy*2.-1.)*.9
                +(texture2D(uRipple,p*.13+uTime*vec2(-.016,.013)).xy*2.-1.)*.75
                +(texture2D(uRipple,p*.37+uTime*vec2(.03,-.022)).xy*2.-1.)*.5;
          s*=.085*uWaves;
          for(int i=0;i<${RINGS};i++){
            float age=uTime-uRings[i].z; if(age<0.||age>4.)continue;
            vec2 d=p-uRings[i].xy; float r=length(d)+1e-3; float front=age*1.9;
            float w=sin((r-front)*11.)*exp(-pow((r-front)*1.5,2.))*exp(-age*1.1)*uRings[i].w;
            s+=d/r*w*.42;
          }
          vec3 n=normalize(vec3(-s.x,1.,-s.y));
          float facing=max(.02,dot(n,-look));
          float fres=.02+.98*pow(1.-facing,5.);
          vec3 r=reflect(look,n); r.y=abs(r.y);
          vec2 uv=vec2(atan(r.z,r.x)*RECIPROCAL_PI2+.5,asin(clamp(r.y,-1.,1.))*RECIPROCAL_PI+.5);
          vec3 sky=texture2D(uSky,uv,1.).rgb*uFill;
          if(uMirrorOn>.5){
            vec2 m=vMirror.xy/vMirror.w+vec2(s.x*1.1,abs(s.y)*-.9-s.y*.5);
            vec4 t=texture2D(uMirrorMap,m); sky=mix(sky,t.rgb/max(t.a,1e-3),t.a);
          }
          vec3 h=normalize(uSun-look); float glint=pow(max(0.,dot(n,h)),420.)*22.;
          vec3 col=mix(uDeep,sky,clamp(fres*1.25+.03,0.,1.))+uSunColor*glint*fres*4.;
          float cover=clamp(fres*1.4+.12,0.,1.);
          float fade=1.-smoothstep(uBlend.x,uBlend.y,far);
          gl_FragColor=vec4(col,max(cover,.35)*fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.surface = new Mesh(new PlaneGeometry(260, 260).rotateX(-Math.PI / 2), material);
    this.surface.position.y = WATER;
    this.surface.renderOrder = 5;
    // Drawn before the rocks, without depth: the dark body of water behind anything submerged.
    this.bed = new Mesh(this.surface.geometry, new ShaderMaterial({
      uniforms: this.uniforms,
      // Custom blending keeps it in the opaque queue, so it really is drawn before the rocks.
      blending: CustomBlending,
      depthWrite: false,
      vertexShader: 'varying vec3 vSpot; void main(){ vec4 w=modelMatrix*vec4(position,1.); vSpot=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vSpot; uniform vec3 uDeep; uniform vec2 uBlend;
        #include <common>
        void main(){ float far=length(vSpot-cameraPosition); gl_FragColor=vec4(uDeep,1.-smoothstep(uBlend.x,uBlend.y,far));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    this.bed.material.depthTest = false;
    this.bed.position.y = WATER;
    this.bed.renderOrder = -5;
  }

  splash(x, z, power) {
    this.rings[this.ringAt].set(x, z, shared.uTime.value, power);
    this.ringAt = (this.ringAt + 1) % RINGS;
  }

  reflect(renderer, scene, camera) {
    const m = this.camera;
    camera.updateMatrixWorld();
    m.position.copy(camera.position);
    m.position.y = 2 * WATER - camera.position.y;
    const ahead = camera.getWorldDirection(new Vector3());
    m.up.set(0, 1, 0);
    m.lookAt(m.position.x + ahead.x, m.position.y - ahead.y, m.position.z + ahead.z);
    m.projectionMatrix.copy(camera.projectionMatrix);
    m.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    m.updateMatrixWorld();
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    shared.uMirror.value = 1;
    renderer.render(scene, m);
    shared.uMirror.value = 0;
    renderer.setRenderTarget(null);
  }
}
