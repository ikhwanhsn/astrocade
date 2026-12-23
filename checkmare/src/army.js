// Loads a sculpted army (tools/sculpt) and draws its pieces.
// The textures hold colour, an object-space normal, and openness / roughness / metal-or-glow, so the meshes stay small.
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, FrontSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, NoColorSpace, ObjectSpaceNormalMap, SRGBColorSpace, Texture, Vector3,
} from '../vendor/three.js';

export const KINDS = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

// Shared by every piece on the board.
export const air = { time: { value: 0 }, rim: { value: new Color('#9fc4ff') }, rimPower: { value: 0.6 } };

function decode(bytes, type) {
  // Decoding through an image element works in every browser; ImageBitmap would skip a copy but flips differently on some phones.
  return new Promise((done, fail) => {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); done(image); };
    image.onerror = () => fail(new Error('picture in the army file could not be read'));
    image.src = url;
  });
}

export async function loadArmy(url, renderer) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`army file ${answer.status}`);
  const file = await answer.arrayBuffer();
  const size = new DataView(file).getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, size)));
  const start = 28 + size;
  const slice = (i) => { const v = doc.bufferViews[i]; return new Uint8Array(file, start + v.byteOffset, v.byteLength); };
  const [color, normal, surface, ...board] = await Promise.all(doc.images.map(async (im, i) => {
    const t = new Texture(await decode(slice(im.bufferView), im.mimeType));
    t.flipY = false;
    t.colorSpace = i % 3 ? NoColorSpace : SRGBColorSpace;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.anisotropy = 4;
    t.needsUpdate = true;
    renderer?.initTexture(t);
    return t;
  }));
  const kinds = {};
  doc.nodes.forEach((node) => {
    const use = doc.meshes[node.mesh].primitives[0];
    const read = (i) => {
      const a = doc.accessors[i];
      const v = doc.bufferViews[a.bufferView];
      return [new (a.componentType === 5122 ? Int16Array : Uint16Array)(file.slice(start + v.byteOffset, start + v.byteOffset + v.byteLength)), a];
    };
    const [pos, at] = read(use.attributes.POSITION);
    const [uv] = read(use.attributes.TEXCOORD_0);
    const [index] = read(use.indices);
    const g = new BufferGeometry();
    const scale = node.scale[0];
    const p = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (pos[i * 4 + k] / 32767) * scale;
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2, true));
    g.setIndex(new BufferAttribute(index, 1));
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    kinds[node.name] = g;
  });
  return {
    kinds,
    maps: { color, normal, surface },
    board: board.length ? { color: board[0], normal: board[1], surface: board[2] } : null,
    shards: {},
    dispose() {
      for (const t of [color, normal, surface, ...board]) t.dispose();
      for (const g of [...Object.values(kinds), ...Object.values(this.shards)]) g.dispose();
    },
  };
}

// The same mesh cut loose into chunks, each vertex knowing the middle of its chunk.
export function shardsOf(army, kind) {
  if (army.shards[kind]) return army.shards[kind];
  const whole = army.kinds[kind];
  const index = whole.index.array;
  const from = whole.attributes.position.array;
  const uvs = whole.attributes.uv.array;
  const n = index.length / 3;
  const count = 90;
  const seeds = Array.from({ length: count }, (_, i) => { const v = index[Math.floor(((i + 0.5) / count) * n) * 3] * 3; return [from[v], from[v + 1], from[v + 2]]; });
  const owner = new Uint8Array(n);
  const middle = new Float32Array(count * 4);
  for (let t = 0; t < n; t++) {
    const c = [0, 0, 0];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) c[j] += from[index[t * 3 + k] * 3 + j] / 3;
    let near = 1e9;
    for (let s = 0; s < count; s++) {
      const q = seeds[s];
      const d = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2;
      if (d < near) { near = d; owner[t] = s; }
    }
    for (let j = 0; j < 3; j++) middle[owner[t] * 4 + j] += c[j];
    middle[owner[t] * 4 + 3]++;
  }
  const pos = new Float32Array(n * 9);
  const uv = new Uint16Array(n * 6);
  const mid = new Float32Array(n * 12);
  for (let v = 0; v < n * 3; v++) {
    const i = index[v];
    const o = owner[(v / 3) | 0];
    for (let j = 0; j < 3; j++) { pos[v * 3 + j] = from[i * 3 + j]; mid[v * 4 + j] = middle[o * 4 + j] / middle[o * 4 + 3]; }
    mid[v * 4 + 3] = (o * 0.61803) % 1;
    uv[v * 2] = uvs[i * 2];
    uv[v * 2 + 1] = uvs[i * 2 + 1];
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2, true));
  g.setAttribute('chunk', new BufferAttribute(mid, 4));
  g.computeVertexNormals();
  return (army.shards[kind] = g);
}

const NOISE = `
float hash31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

const SHATTER = `
#ifdef SHATTER
  { float s=chunk.w; vec3 away=normalize(chunk.xyz*vec3(1.,.35,1.)+vec3(sin(s*71.)*.12,.1,cos(s*53.)*.12));
    float a=uShatter*(5.+9.*s); vec3 ax=normalize(vec3(sin(s*91.),cos(s*37.),sin(s*17.)+.01)); vec3 r=transformed-chunk.xyz;
    r=r*cos(a)+cross(ax,r)*sin(a)+ax*dot(ax,r)*(1.-cos(a));
    vec3 c=chunk.xyz+(away*(.8+1.5*s)+uPush*(.5+s))*uShatter*(1.-.28*uShatter);
    c.y+=1.7*(.4+s)*uShatter-4.6*uShatter*uShatter; c.y=abs(c.y)*(c.y<0.?.28:1.)+.01;
    transformed=c+r*(1.-smoothstep(.65,1.25,uShatter)); }
#endif`;

// look: glow (strength), pulse (how much the glow breathes), tint, dread (0..1, how corrupted this level's army is).
export function pieceMaterial(maps, look, broken = false) {
  const m = new MeshStandardMaterial({
    map: maps.color, normalMap: maps.normal, normalMapType: ObjectSpaceNormalMap, aoMap: maps.surface, roughnessMap: maps.surface, metalnessMap: maps.surface,
    roughness: 1, metalness: 1, side: broken ? DoubleSide : FrontSide, envMapIntensity: look.shine ?? 1,
  });
  const fx = (m.userData.fx = {
    uBurn: { value: 0 }, uFire: { value: new Color(look.fire || '#ff7a2a') }, uFlash: { value: 0 }, uShatter: { value: 0 }, uPush: { value: new Vector3() },
    uGlow: look.uGlow || { value: look.glow ?? 1.5 }, uPulse: { value: look.pulse ?? 0.25 }, uSeed: { value: Math.random() * 9 }, uTime: air.time, uRim: look.rim || air.rim, uRimPower: air.rimPower, uTint: { value: new Color(look.tint || '#ffffff').multiplyScalar(look.lift || 1) }, uMetal: { value: new Color(look.metal || look.tint || '#ffffff').multiplyScalar(look.lift || 1) }, uHeat: { value: new Color(look.heat || '#000000') },
  });
  if (broken) m.defines.SHATTER = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, fx);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uShatter; uniform vec3 uPush; varying vec3 vBody;\n#ifdef SHATTER\nattribute vec4 chunk;\n#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBody=position;${SHATTER}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uBurn,uFlash,uGlow,uPulse,uSeed,uTime,uRimPower; uniform vec3 uFire,uRim,uTint,uMetal,uHeat; varying vec3 vBody;${NOISE}`)
      .replace('#include <map_fragment>', `float edge=0.;
        if(uBurn>0.){ float b=noise3(vBody*9.+uSeed)*.6+noise3(vBody*23.)*.25+vBody.y*.12; float k=b-uBurn*1.12+.02; if(k<0.) discard; edge=1.-smoothstep(0.,.07,k); }
        #include <map_fragment>
        { float bl=texture2D(metalnessMap,vMetalnessMapUv).b; if(bl<.6) diffuseColor.rgb*=mix(uTint,uMetal,clamp(bl*2.,0.,1.)*step(bl,.56));
          if(uHeat.r+uHeat.g+uHeat.b>0. && bl>.6) diffuseColor.rgb=uHeat*max(diffuseColor.r,diffuseColor.g)*(.6+.8*diffuseColor.g); }`)
      .replace('#include <metalnessmap_fragment>', `vec4 sheet=texture2D(metalnessMap,vMetalnessMapUv); float metalnessFactor=clamp(sheet.b*2.,0.,1.)*step(sheet.b,.56); float shine=clamp((sheet.b-.52)*2.1,0.,1.);`)
      .replace('#include <emissivemap_fragment>', `float beat=1.+uPulse*sin(uTime*2.3+uSeed*3.);
        totalEmissiveRadiance=diffuseColor.rgb*shine*uGlow*beat+uFire*edge*9.;
        { vec3 v=normalize(vViewPosition); float f=1.-abs(dot(v,normal)); totalEmissiveRadiance+=uRim*uRimPower*pow(f,3.2)*smoothstep(.12,.8,sheet.r)+uFire*uFlash*(.25+2.*f*f); }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\nreflectedLight.directDiffuse*=mix(.45,1.,sheet.r); reflectedLight.directSpecular*=mix(.3,1.,sheet.r);`);
  };
  m.customProgramCacheKey = () => (broken ? 'piece-broken' : 'piece');
  return m;
}
