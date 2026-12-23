// Paints rock on the GPU, once per stone. The pattern lives in 3D, so veins and bands run through the stone
// the way they do in real rock. Output: a colour texture and an object-space normal texture with roughness in alpha.
import { LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector3, WebGLRenderTarget } from '../vendor/three.js';
import { AROUND } from './body.js';
import { MINERALS, ROCKTYPES } from './minerals.js';

const vertexShader = `
varying vec3 vP; varying vec3 vN; uniform float uGrow;
void main(){
  vP=position; vN=normal;
  vec2 c=vec2(uv.x<.5?.25:.75,.5);
  vec2 q=c+(uv-c)*uGrow;
  gl_Position=vec4(q*2.-1.,0.,1.);
}`;

const fragmentShader = `
precision highp float;
varying vec3 vP; varying vec3 vN;
uniform vec3 a,b,c,v,uSeed,uDir;
uniform float speck,speckSize,band,bandFreq,warp,vein,veinSize,cell,fleck,rough,bump,grain,uPass;
uniform sampler2D uGrain;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=vn(p)*k;p=p*2.03+7.1;k*=.5;}return s;}
vec4 voro(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.,d2=9.;vec3 id=vec3(0.);
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z);vec3 o=h33(i+g);vec3 r=g+o-f;float e=dot(r,r);if(e<d){d2=d;d=e;id=i+g;}else if(e<d2)d2=e;}
  return vec4(h33(id+3.7).xy,sqrt(d),sqrt(d2)-sqrt(d));}
vec3 scan(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
  return texture2D(uGrain,p.zy).rgb*w.x+texture2D(uGrain,p.xz).rgb*w.y+texture2D(uGrain,p.xy).rgb*w.z;}
struct Rock{vec3 col;float h;float r;};
Rock rockAt(vec3 p,vec3 n){
  Rock o; vec3 q=p+uSeed;
  vec3 w=vec3(fbm(q*1.3),fbm(q*1.3+17.),fbm(q*1.3+41.))-.48;
  float m=fbm(q*1.7+w*1.4);
  o.col=mix(a,b,smoothstep(.36,.62,m));
  o.col*=.86+.34*fbm(q*4.+9.);
  o.h=0.; o.r=rough;
  if(band>0.){
    float t;
    if(cell>1.5){vec3 d1=normalize(vec3(.8,.6,.1)),d2=normalize(vec3(-.7,.7,.2)),d3=normalize(vec3(.05,1.,-.3));
      float s1=abs(sin(dot(q,d1)*bandFreq)),s2=abs(sin(dot(q,d2)*bandFreq)),s3=abs(sin(dot(q,d3)*bandFreq*.8));
      t=smoothstep(.75,.95,max(s1*step(.42,vn(q*2.)),max(s2*step(vn(q*2.+5.),.55),s3*step(.5,vn(q*2.+9.)))));}
    else{
      float along=dot(q,uDir);
      if(cell>.5){vec3 k=voro(q*.9+w*.25).xyz;along=length(fract(q*.9)-.5+w*.5)*1.1+k.x*.4;}
      float s=along*bandFreq+dot(w,vec3(1.))*warp*3.;
      float fine=vn(vec3(s*1.7,3.,uSeed.x))*.6+vn(vec3(s*4.3,9.,uSeed.y))*.4;
      t=smoothstep(.36,.66,fine);
    }
    o.col=mix(o.col,c,t*band*(.75+.25*vn(q*9.)));
    o.h+=(t-.5)*.012*band*min(1.,.15+bump);
  }
  if(speck>0.){
    vec3 rag=(vec3(vn(q*speckSize*2.6),vn(q*speckSize*2.6+31.),vn(q*speckSize*2.6+67.))-.5)*1.15;
    vec4 k=voro(q*speckSize*1.05+w*2.+rag);vec4 k2=voro(q*speckSize*2.3+3.+rag);
    float on=step(1.-speck*.42,k.x)*smoothstep(.02,.12,k.w);
    float on2=step(1.-speck*.3,k2.x)*smoothstep(.02,.14,k2.w);
    o.col*=mix(1.,.72+.56*k.y,speck);
    o.col=mix(o.col,c,clamp(on+on2,0.,1.)*(.75+.25*k.y));
    o.h+=(k.y-.5)*.002*speck; o.r+=(k.y-.5)*.22*speck;
  }
  if(vein>0.){
    vec3 s=q*veinSize+w*1.1;
    float r1=1.-abs(vn(s)*2.-1.),r2=1.-abs(vn(s*2.1+13.)*2.-1.);
    float wide=.03+.05*vn(q*2.+30.);
    float t=smoothstep(1.-wide,1.-wide*.35,r1)+.6*smoothstep(1.-wide*.6,1.-wide*.15,r2)*step(.45,vn(q*1.4+4.));
    t=clamp(t*vein,0.,1.); o.col=mix(o.col,v*(.8+.3*vn(q*14.)),t); o.h+=t*.01*min(1.,.1+bump); o.r=mix(o.r,o.r*.8,t);
  }
  if(fleck>0.){
    vec4 k=voro(q*36.);float t=step(1.-fleck*.14,k.x)*smoothstep(.05,.2,k.w);
    o.col=mix(o.col,v,t*.9); o.r=mix(o.r,.18,t);
  }
  vec3 g=scan(q*.42,n)*2.-1.; vec3 g2=scan(q*1.15+.37,n)*2.-1.;
  float coarse=g.r*.55+g.b*.45, fine=g2.g*.6+g2.r*.4;
  o.col*=max(vec3(.12),1.+grain*(coarse*.34+fine*.3));
  o.h+=bump*(coarse*.0065+fine*.0048+(fbm(q*3.)-.5)*.03);
  vec4 pit=voro(q*6.5+w*1.5);float pits=step(.66,pit.x)*(1.-smoothstep(.06,.12+.16*pit.y,pit.z))*bump; o.h-=pits*.009; o.col*=1.-pits*.28;
  o.r=clamp(o.r+grain*fine*.1,.04,1.);
  return o;
}
void main(){
  vec3 n=normalize(vN); Rock o=rockAt(vP,n);
  if(uPass<.5){ gl_FragColor=vec4(pow(clamp(o.col,0.,1.),vec3(1./2.2)),1.); return; }
  float e=.009; vec3 t=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),s=cross(n,t);
  float dt=rockAt(vP+t*e,n).h-o.h, ds=rockAt(vP+s*e,n).h-o.h;
  vec3 q=normalize(n-(t*dt+s*ds)/e);
  gl_FragColor=vec4(q*.5+.5,o.r);
}`;

const STRIPS = 4;
const RIM = AROUND * 6 * 2;

export class Painter {
  constructor(renderer, grain) {
    this.renderer = renderer;
    this.jobs = [];
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new Scene();
    const uniforms = { uGrain: { value: grain }, uGrow: { value: 1 }, uPass: { value: 0 }, uSeed: { value: new Vector3() }, uDir: { value: new Vector3() } };
    for (const k of ['a', 'b', 'c', 'v']) uniforms[k] = { value: new Vector3() };
    for (const k of ['speck', 'speckSize', 'band', 'bandFreq', 'warp', 'vein', 'veinSize', 'cell', 'fleck', 'rough', 'bump', 'grain']) uniforms[k] = { value: 0 };
    this.material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, side: 2 });
    this.mesh = new Mesh(undefined, this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  // Queues a stone. Painting is spread over frames in strips so a slow phone never freezes.
  paint(geometry, type, seed, size) {
    const look = MINERALS[type] || ROCKTYPES[type];
    const make = () => new WebGLRenderTarget(size * 2, size, { format: RGBAFormat, type: UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4 });
    const job = { geometry, seed, size, look, map: make(), normal: make(), strip: 0, done: false };
    this.jobs.push(job);
    return job;
  }

  cancel(job) {
    this.jobs = this.jobs.filter((j) => j !== job);
    job.map.dispose();
    job.normal.dispose();
  }

  finish(job) {
    while (!job.done) this.step(job);
  }

  step(job = this.jobs[0]) {
    if (!job) return;
    const { renderer, material } = this;
    const u = material.uniforms;
    for (const [k, value] of Object.entries(job.look)) {
      if (Array.isArray(value)) u[k].value.set(...value);
      else if (u[k]) u[k].value = value;
    }
    const { seed, size } = job;
    const spin = (seed % 628) / 100;
    u.uSeed.value.set((seed % 977) * 0.093, (seed % 787) * 0.117, (seed % 613) * 0.131);
    u.uDir.value.set(Math.cos(spin) * 0.45, 1, Math.sin(spin) * 0.45).normalize();
    this.mesh.geometry = job.geometry;
    const old = { target: renderer.getRenderTarget(), auto: renderer.autoClear };
    const pass = job.strip < STRIPS ? 0 : 1;
    const target = pass ? job.normal : job.map;
    const width = (size * 2) / STRIPS;
    target.scissorTest = true;
    target.scissor.set((job.strip % STRIPS) * width, 0, width, size);
    u.uPass.value = pass;
    renderer.setRenderTarget(target);
    renderer.autoClear = false;
    // First the rim, slightly enlarged, so texture filtering never picks up the empty border.
    u.uGrow.value = 1.05;
    const { start, count } = job.geometry.drawRange;
    const half = job.geometry.index.count / 2;
    for (const from of [0, half]) {
      job.geometry.setDrawRange(from, RIM);
      renderer.render(this.scene, this.camera);
    }
    job.geometry.setDrawRange(start, count);
    u.uGrow.value = 1;
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(old.target);
    renderer.autoClear = old.auto;
    if (++job.strip === STRIPS * 2) {
      job.done = true;
      this.jobs = this.jobs.filter((j) => j !== job);
    }
  }
}
