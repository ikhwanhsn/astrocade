// The last touch on the picture: glow bleeding from bright spots, a vignette that can turn red, and film grain.
import { Color, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from '../vendor/three.js';

const vertexShader = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Post {
  constructor() {
    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new Mesh(new PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const pass = (uniforms, fragmentShader) => new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
    this.bright = pass({ map: { value: null }, px: { value: new Vector2() } }, `varying vec2 vUv; uniform sampler2D map; uniform vec2 px;
      void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)c+=min(texture2D(map,vUv+px*vec2(x,y)).rgb,vec3(9.));
        c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.7,1.7,l),1.); }`);
    this.blur = pass({ map: { value: null }, along: { value: new Vector2() } }, `varying vec2 vUv; uniform sampler2D map; uniform vec2 along;
      void main(){ vec3 c=texture2D(map,vUv).rgb*.196; c+=(texture2D(map,vUv+along*1.41).rgb+texture2D(map,vUv-along*1.41).rgb)*.297;
        c+=(texture2D(map,vUv+along*3.29).rgb+texture2D(map,vUv-along*3.29).rgb)*.094; c+=(texture2D(map,vUv+along*5.2).rgb+texture2D(map,vUv-along*5.2).rgb)*.011; gl_FragColor=vec4(c,1.); }`);
    this.final = pass({ map: { value: null }, near: { value: null }, far: { value: null }, time: { value: 0 }, dark: { value: 0 }, hurt: { value: 0 }, hue: { value: new Color('#ff1020') }, warp: { value: 0 } }, `varying vec2 vUv; uniform sampler2D map,near,far; uniform float time,dark,hurt,warp; uniform vec3 hue;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec2 d=vUv-.5; vec2 uv=vUv-d*dot(d,d)*warp; vec3 c=texture2D(map,uv).rgb;
        if(warp>.002){ c.r=texture2D(map,uv-d*warp*.05).r; c.b=texture2D(map,uv+d*warp*.05).b; }
        c+=texture2D(near,uv).rgb*.34+texture2D(far,uv).rgb*.3;
        float v=dot(d*vec2(.82,1.),d*vec2(.82,1.)); c*=1.-smoothstep(.1,.5,v*1.35)*.6; c=mix(c,hue*.55*(.4+c),hurt*smoothstep(.06,.34,v)); c*=1.-dark;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.026; }`);
    const small = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    this.near = [small(), small()];
    this.far = [small(), small()];
  }

  size(width, height, samples) {
    if (this.main?.samples !== samples) {
      this.main?.dispose();
      this.main = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples });
    }
    this.main.setSize(width, height);
    for (const g of this.near) g.setSize(width >> 2, height >> 2);
    for (const g of this.far) g.setSize(width >> 4, height >> 4);
  }

  draw(renderer, material, target) {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }

  soften(renderer, from, pair, spread) {
    const { blur } = this;
    blur.uniforms.map.value = from.texture;
    blur.uniforms.along.value.set(spread / pair[0].width, 0);
    this.draw(renderer, blur, pair[1]);
    blur.uniforms.map.value = pair[1].texture;
    blur.uniforms.along.value.set(0, spread / pair[0].height);
    this.draw(renderer, blur, pair[0]);
  }

  finish(renderer, time) {
    const { main, near, far, bright, final } = this;
    bright.uniforms.map.value = main.texture;
    bright.uniforms.px.value.set(1 / main.width, 1 / main.height);
    this.draw(renderer, bright, near[0]);
    this.soften(renderer, near[0], near, 1.1);
    this.soften(renderer, near[0], far, 1.2);
    this.soften(renderer, far[0], far, 1.6);
    final.uniforms.map.value = main.texture;
    final.uniforms.near.value = near[0].texture;
    final.uniforms.far.value = far[0].texture;
    final.uniforms.time.value = time;
    this.draw(renderer, final, null);
  }

  dispose() {
    for (const t of [this.main, ...this.near, ...this.far]) t.dispose();
  }
}
