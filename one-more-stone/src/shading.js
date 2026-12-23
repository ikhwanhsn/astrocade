// Additions to the standard physically based material: soft contact shadow between stones, wet rock at the
// waterline, and the colour of water over anything below it.
import { Vector3, Vector4 } from '../vendor/three.js';

export const WATER = -1.02;
export const OCCLUDERS = 4;

export const shared = {
  uMirror: { value: 0 },
  uDeep: { value: new Vector3() },
  uClear: { value: 1 },
  uTime: { value: 0 },
};

export function occluders() {
  return {
    uOccA: { value: Array.from({ length: OCCLUDERS }, () => new Vector4(0, -99, 0, 0)) },
    uOccR: { value: Array.from({ length: OCCLUDERS }, () => new Vector3(1, 1, 1)) },
    uFloor: { value: 0 },
    uDry: { value: 0 },
  };
}

const head = `
varying vec3 vSpot;
uniform vec4 uOccA[${OCCLUDERS}]; uniform vec3 uOccR[${OCCLUDERS}];
uniform float uMirror,uClear,uTime,uFloor,uDry; uniform vec3 uDeep;
float contactShade(vec3 p,vec3 n){
  float shade=1.;
  for(int i=0;i<${OCCLUDERS};i++){
    float c=cos(uOccA[i].w),s=sin(uOccA[i].w); vec3 r=uOccR[i];
    vec3 d=uOccA[i].xyz-p; d.xy=vec2(d.x*c+d.y*s,-d.x*s+d.y*c); d/=r;
    vec3 m=n; m.xy=vec2(m.x*c+m.y*s,-m.x*s+m.y*c); m=normalize(m*r);
    float l=length(d); float facing=dot(m,d/l); float h2=max(l*l,1.);
    float o=max(0.,facing*.5+.5); o=o*o*1.25/(h2*h2);
    shade*=1.-clamp(o,0.,.93);
  }
  float under=clamp(.5-.5*n.y,0.,1.);
  shade*=1.-uFloor*under*.92*exp(-max(p.y,0.)*2.6)*smoothstep(1.75,1.2,abs(p.x));
  return shade;
}`;

export function dress(material, uniforms, { baked = false } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSpot=(modelMatrix*vec4(transformed,1.)).xyz;');
    let f = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${head}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uMirror>.5&&vSpot.y<(${WATER.toFixed(2)}))discard;`);
    if (baked) {
      f = f
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb,vec3(2.2));')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).a;');
    }
    shader.fragmentShader = f
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        float lap=vSpot.y-(${WATER.toFixed(2)})-.13-.05*sin(vSpot.x*5.+uTime*.8)-.04*sin(vSpot.z*7.+vSpot.x*11.);
        float wet=(1.-smoothstep(-.05,.12,lap))*(1.-uDry);
        diffuseColor.rgb*=mix(1.,.42,wet); roughnessFactor=mix(roughnessFactor,.16,wet*.85);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        vec3 spotN=normalize((vec4(normal,0.)*viewMatrix).xyz);
        float cs=contactShade(vSpot,spotN);
        reflectedLight.indirectDiffuse*=cs; reflectedLight.indirectSpecular*=cs*cs; reflectedLight.directDiffuse*=mix(1.,cs,.45); reflectedLight.directSpecular*=mix(1.,cs,.6);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=cs; clearcoatSpecularDirect*=mix(1.,cs,.5);
        #endif`)
      .replace('#include <opaque_fragment>', `float down=max(0.,(${WATER.toFixed(2)})-vSpot.y)*(1.-uDry);
        outgoingLight=mix(uDeep,outgoingLight*exp(-down*vec3(1.6,.8,.95)*uClear),exp(-down*1.5*uClear));
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `stone-${baked}`;
  return material;
}
