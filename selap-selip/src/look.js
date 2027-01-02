// Shaders. Every object shares one light model, one printed atlas and one curve of the earth.
import { Color, DoubleSide, AdditiveBlending, EqualStencilFunc, IncrementStencilOp, KeepStencilOp, NoBlending, NormalBlending, ShaderMaterial, Vector2, Vector3, Vector4 } from '../vendor/three.js';

export const linear = (hex) => new Color(hex);

export const U = {
  uBend: { value: new Vector2(0, 0.0004) }, uTime: { value: 0 }, uShift: { value: 0 },
  uSun: { value: new Vector3(0, 1, 0) }, uSunInk: { value: new Color() }, uSky: { value: new Color() }, uGround: { value: new Color() },
  uFog: { value: new Color() }, uTop: { value: new Color() }, uFogFar: { value: 150 }, uNight: { value: 0 }, uWet: { value: 0 },
  uBeam: { value: new Vector4(0, 0, 0, 0) }, uLamps: { value: 0 }, uAtlas: { value: null },
};

const COMMON = [
  'precision highp float;',
  'uniform vec2 uBend; uniform float uTime, uShift, uFogFar, uNight, uWet, uLamps; uniform vec3 uSun, uSunInk, uSky, uGround, uFog, uTop; uniform vec4 uBeam;',
  'vec3 bend(vec3 p) { float d = max(0.0, -p.z); p.x += uBend.x * d * d; p.y -= uBend.y * d * d; return p; }',
].join('\n');

const LIGHT = [
  'float haze(float d) { float f = clamp((d - 18.0) / uFogFar, 0.0, 1.0); return f * f * (3.0 - 2.0 * f); }',
  'vec3 grade(vec3 c) { c *= 1.06; vec3 s = c / (1.0 + max(c - 0.55, 0.0) * 0.72); float l = dot(s, vec3(0.3, 0.59, 0.11)); s = mix(vec3(l), s, 1.1); return pow(clamp(s, 0.0, 1.0), vec3(0.4545)); }',
  // Street lamps stand every 24 m on the kerb side; the rider has a headlight.
  'vec3 local(vec3 p) {',
  '  float s = mod(uShift - p.z + 6.0, 24.0) - 12.0;',
  '  vec2 q = vec2(s * 0.13, (p.x + 3.6) * 0.17);',
  '  vec3 lamp = vec3(1.0, 0.68, 0.34) * exp(-dot(q, q)) * uLamps * 1.7;',
  '  float d = uBeam.y - p.z; float w = 0.7 + d * 0.27;',
  '  float e = (p.x - uBeam.x - uBeam.w * d) / w;',
  '  float beam = smoothstep(0.3, 2.6, d) * exp(-e * e) / (1.0 + d * d * 0.006);',
  '  return lamp + vec3(1.0, 0.9, 0.7) * beam * uBeam.z;',
  '}',
].join('\n');

const vertex = [
  COMMON,
  'attribute vec4 norm; attribute vec4 ink;',
  '#ifdef RIG',
  'uniform vec4 uInk; uniform float uPhase;',
  '#else',
  'attribute vec4 iPos; attribute vec4 iInk; attribute vec4 iLean;',
  '#endif',
  'varying vec3 vInk, vN, vP, vFx; varying vec2 vUv; varying float vFar;',
  'void main() {',
  '  float code = norm.w + 64.0; float part = floor(code / 16.0 + 0.01); float kind = code - part * 16.0;',
  '  vec3 p = position; vec3 n = norm.xyz / 127.0;',
  '#ifdef RIG',
  '  vec4 tint = uInk; float phase = uPhase; float seat = 0.0;',
  '  vec3 q = (modelMatrix * vec4(p, 1.0)).xyz; n = mat3(modelMatrix) * n;',
  '#else',
  '  vec4 tint = iInk; float phase = iLean.w; float seat = iPos.y;',
  '  if (part > 0.5 && part < 4.5) {',
  '    float side = (part < 1.5 || part > 3.5) ? 1.0 : -1.0;',
  '    float a = sin(phase) * side * (part < 2.5 ? 0.62 : 0.5); float h = part < 2.5 ? 0.86 : 1.3;',
  '    float c = cos(a), t = sin(a); p.y -= h; p.yz = vec2(c * p.y - t * p.z, t * p.y + c * p.z); n.yz = vec2(c * n.y - t * n.z, t * n.y + c * n.z); p.y += h;',
  '  } else if (part > 4.5 && part < 5.5) { float a = sin(uTime * 4.2 + p.y * 2.6 + p.z * 3.0 + iPos.z + uShift); p.x += a * 0.045; p.z += a * 0.035; }',
  '  else if (part > 5.5) { float a = uTime * 1.4 + iPos.x * 1.7 + p.x * 0.6; p.x += sin(a) * 0.035 * p.y * 0.5; p.z += cos(a * 0.8) * 0.03 * p.y * 0.5; }',
  '  p *= iLean.z;',
  '  float c1 = cos(iLean.x), s1 = sin(iLean.x), c2 = cos(iLean.y), s2 = sin(iLean.y), c3 = cos(iPos.w), s3 = sin(iPos.w);',
  '  mat3 r = mat3(c3, 0.0, -s3, 0.0, 1.0, 0.0, s3, 0.0, c3) * mat3(1.0, 0.0, 0.0, 0.0, c2, s2, 0.0, -s2, c2) * mat3(c1, s1, 0.0, -s1, c1, 0.0, 0.0, 0.0, 1.0);',
  '  vec3 q = r * p + iPos.xyz; n = r * n;',
  '#endif',
  '#ifdef SHADE',
  '  float h = q.y - seat; vec2 slope = uSun.xz / max(uSun.y, 0.34); q.xz -= slope * max(h, 0.0); q.y = seat + 0.022;',
  '#endif',
  '#ifdef MIRROR',
  '  q.y = -q.y; n.y = -n.y;',
  '#endif',
  '  vP = q; vN = n; vUv = uv;',
  '  float paint = (kind == 1.0 || kind == 9.0) ? 1.0 : 0.0;',
  '  vInk = pow(ink.rgb, vec3(2.2)) * mix(vec3(1.0), tint.rgb, paint);',
  '  float gloss = kind == 1.0 ? 0.5 : kind == 2.0 ? 1.0 : kind == 8.0 ? 0.65 : 0.0;',
  '  float bits = tint.a; float brake = mod(bits, 2.0); float lft = mod(floor(bits * 0.5), 2.0); float rgt = mod(floor(bits * 0.25), 2.0);',
  '  float tick = step(0.5, fract(uTime * 1.7));',
  '  float glow = kind == 3.0 ? 0.12 + uNight * 2.2 : kind == 4.0 ? 0.05 + uNight * 0.7 + brake * 1.9 : kind == 5.0 ? lft * tick * 2.6 : kind == 6.0 ? rgt * tick * 2.6 : kind == 7.0 ? uNight * 1.25 : kind == 10.0 ? 0.4 + 2.2 * tick : 0.0;',
  '  vFx = vec3(gloss, glow, ink.a);',
  '  vec4 v = viewMatrix * vec4(bend(q), 1.0); vFar = length(v.xyz);',
  '  gl_Position = projectionMatrix * v;',
  '}',
].join('\n');

const fragment = [
  COMMON, LIGHT,
  'uniform sampler2D uAtlas; uniform float uFade;',
  'varying vec3 vInk, vN, vP, vFx; varying vec2 vUv; varying float vFar;',
  'void main() {',
  '#ifdef SHADE',
  '  float f = haze(vFar); gl_FragColor = vec4(uGround * 0.06, 0.42 * (1.0 - f) * uFade);',
  '#else',
  '  if (uFade < 0.99 && fract(gl_FragCoord.x * 0.5 + gl_FragCoord.y * 0.25) > uFade) discard;',
  '#ifdef MIRROR',
  '  if (vP.y > 0.02) discard;',
  '#endif',
  '  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;',
  '#ifdef MIRROR',
  '  n = -n * vec3(-1.0, 1.0, -1.0);',
  '#endif',
  '  vec3 base = vInk * pow(texture2D(uAtlas, vUv).rgb, vec3(2.2));',
  '  vec3 eye = normalize(cameraPosition - vP);',
  '  float ao = vFx.z; float up = n.y * 0.5 + 0.5;',
  '  float sun = max(dot(n, uSun), 0.0);',
  '  vec3 light = mix(uGround, uSky, up) * ao * ao + uSunInk * sun * (0.35 + 0.65 * ao);',
  '  vec3 spot = local(vP); light += spot * (0.35 + 0.65 * max(0.0, max(n.y, n.z * 0.9))) * ao;',
  '  vec3 c = base * light;',
  '  if (vFx.x > 0.0) {',
  '    vec3 r = reflect(-eye, n); float fr = 0.05 + 0.95 * pow(1.0 - max(dot(n, eye), 0.0), 4.0);',
  '    vec3 env = r.y > 0.0 ? mix(uFog, uTop, smoothstep(0.0, 0.65, r.y)) : uGround * 0.35;',
  '    env += uSunInk * pow(max(dot(r, uSun), 0.0), 60.0) * 2.0;',
  '    c = mix(c, env * (0.4 + 0.6 * ao), clamp(vFx.x * (fr + 0.1), 0.0, 1.0));',
  '  }',
  '  c += base * vFx.y;',
  '  c = mix(c, uFog, haze(vFar));',
  '  gl_FragColor = vec4(grade(c), 1.0);',
  '#endif',
  '}',
].join('\n');

export function material({ rig = false, pass = 'main' } = {}) {
  const defines = {};
  if (rig) defines.RIG = 1;
  if (pass === 'shade') defines.SHADE = 1;
  if (pass === 'mirror') defines.MIRROR = 1;
  const uniforms = { ...U, uFade: { value: 1 } };
  if (rig) { uniforms.uInk = { value: new Vector4(1, 1, 1, 0) }; uniforms.uPhase = { value: 0 }; }
  const m = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, defines, side: DoubleSide, blending: pass === 'shade' ? NormalBlending : NoBlending, transparent: pass === 'shade' });
  if (pass === 'shade') Object.assign(m, { depthWrite: false, stencilWrite: true, stencilRef: 0, stencilFunc: EqualStencilFunc, stencilZPass: IncrementStencilOp, stencilZFail: KeepStencilOp, stencilFail: KeepStencilOp });
  return m;
}

export function groundMaterial() {
  return new ShaderMaterial({
    uniforms: { ...U, uMap: { value: null }, uClip: { value: new Vector2(-1e9, 1e9) }, uRoad: { value: 0 }, uTile: { value: 24 } },
    transparent: true,
    vertexShader: [COMMON, 'uniform float uTile; varying vec2 vUv; varying vec3 vP; varying float vFar, vS;',
      'void main() { vec3 p = position; vP = p; float s = uShift - p.z; vS = s; vUv = vec2(uv.x, mod(uShift, uTile * 64.0) / uTile - p.z / uTile); vec4 v = viewMatrix * vec4(bend(p), 1.0); vFar = length(v.xyz); gl_Position = projectionMatrix * v; }'].join('\n'),
    fragmentShader: [COMMON, LIGHT, 'uniform sampler2D uMap; uniform vec2 uClip; uniform float uRoad; varying vec2 vUv; varying vec3 vP; varying float vFar, vS;',
      'float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
      'float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }',
      'void main() {',
      '  if (vS < uClip.x || vS > uClip.y) discard;',
      '  vec3 base = pow(texture2D(uMap, vUv).rgb, vec3(2.2));',
      '  vec3 light = uSky + uSunInk * uSun.y; light *= 0.93;',
      '  light += local(vP);',
      '  vec3 c = base * light;',
      '  float a = 1.0;',
      '  if (uWet > 0.01) {',
      '    vec2 g = vec2(vP.x, mod(vS, 512.0));',
      '    float pool = smoothstep(0.42, 0.62, noise(g * vec2(0.55, 0.3)) * 0.7 + noise(g * 1.7) * 0.3);',
      '    vec3 eye = normalize(cameraPosition - vP); float fr = pow(1.0 - max(eye.y, 0.0), 2.0);',
      '    c *= mix(1.0, 0.6, uWet);',
      '    float k = uWet * uRoad * (0.22 + 0.5 * pool) * (0.35 + 0.65 * fr);',
      '    a = 1.0 - k; c += uFog * pool * uWet * 0.14 * fr;',
      '    float cell = noise(g * 5.0 + floor(uTime * 11.0) * 7.3); c += vec3(0.16, 0.2, 0.24) * smoothstep(0.88, 0.95, cell) * uWet * step(vFar, 24.0);',
      '  }',
      '  float f = haze(vFar); c = mix(c, uFog, f);',
      '  gl_FragColor = vec4(grade(c), mix(a, 1.0, f));',
      '}'].join('\n'),
  });
}

export function skyMaterial() {
  return new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { ...U, uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uHave: { value: new Vector2(0, 0) }, uInv: { value: null }, uTurn: { value: 0 } },
    vertexShader: 'uniform mat4 uInv; varying vec3 vDir; void main() { vec4 a = uInv * vec4(position.xy, 1.0, 1.0); vDir = a.xyz / a.w; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [COMMON, LIGHT, 'uniform sampler2D uA, uB; uniform float uMix, uTurn; uniform vec2 uHave; varying vec3 vDir;',
      'void main() {',
      '  vec3 d = normalize(vDir); float az = atan(d.x, -d.z) + uTurn; float el = asin(clamp(abs(d.y), 0.0, 1.0));',
      '  vec2 t = vec2(0.5 + az / 1.72, clamp((el + 0.012) / 0.97, 0.002, 0.995));',
      '  vec3 plain = mix(uFog, uTop, smoothstep(0.02, 0.7, el));',
      '  vec3 a = mix(plain, pow(texture2D(uA, t).rgb, vec3(2.2)), uHave.x);',
      '  vec3 b = mix(plain, pow(texture2D(uB, t).rgb, vec3(2.2)), uHave.y);',
      '  vec3 c = mix(a, b, uMix);',
      '  c = mix(uFog, c, smoothstep(0.0, 0.1, el) * (d.y > 0.0 ? 1.0 : step(0.05, uWet)));',
      '  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(0.4545)), 1.0);',
      '}'].join('\n'),
  });
}

// Soft contact shade under vehicles, additive light sprites, and drops: all camera- or ground-facing quads.
export function blobMaterial() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: [COMMON, 'attribute vec4 iPos, iSize; varying vec2 vQ, vHalf; varying float vFar, vK;',
      'void main() { vQ = position.xy * (iSize.xy + 0.55); vHalf = iSize.xy; vK = iSize.z; float c = cos(iPos.w), s = sin(iPos.w); vec3 p = iPos.xyz + vec3(c * vQ.x + s * vQ.y, 0.012, -s * vQ.x + c * vQ.y); vec4 v = viewMatrix * vec4(bend(p), 1.0); vFar = length(v.xyz); gl_Position = projectionMatrix * v; }'].join('\n'),
    fragmentShader: [COMMON, LIGHT, 'varying vec2 vQ, vHalf; varying float vFar, vK;',
      'void main() { vec2 d = abs(vQ) - vHalf + 0.3; float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.3; float a = 1.0 - smoothstep(-0.35, 0.5, e); gl_FragColor = vec4(uGround * 0.05, a * a * vK * (1.0 - haze(vFar))); }'].join('\n'),
  });
}

export function glowMaterial() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: U,
    vertexShader: [COMMON, 'attribute vec4 iPos, iSize; varying vec2 vQ; varying vec4 vC;',
      'void main() { vQ = position.xy; vec3 p = iPos.xyz; float far = -p.z; vec4 v;',
      '  if (iSize.w < 1.0) { v = viewMatrix * vec4(bend(p), 1.0); v.xy += position.xy * iPos.w; }',
      // Long smear of a lamp on a wet road.
      '  else { vec3 toCam = normalize(vec3(cameraPosition.x - p.x, 0.0, cameraPosition.z - p.z)); vec3 side = vec3(toCam.z, 0.0, -toCam.x); p.y = 0.02; p += side * position.x * iPos.w * 0.35 + toCam * (position.y * 0.5 + 0.5) * iPos.w * 3.2; v = viewMatrix * vec4(bend(p), 1.0); }',
      '  float f = clamp((far - 20.0) / (uFogFar * 1.15), 0.0, 1.0); vC = vec4(iSize.xyz * (1.0 - f), iSize.w); gl_Position = projectionMatrix * v; }'].join('\n'),
    fragmentShader: 'precision highp float; varying vec2 vQ; varying vec4 vC; void main() { float r = vC.w < 1.0 ? length(vQ) : length(vec2(vQ.x, vQ.y * 0.98)); float a = max(0.0, 1.0 - r); a = vC.w < 1.0 ? a * a * a + 0.5 * pow(a, 9.0) : a * a * 0.8; gl_FragColor = vec4(vC.rgb * a, 1.0); }',
  });
}

export function rainMaterial() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...U, uSpeed: { value: 0 }, uAmount: { value: 0 } },
    vertexShader: 'precision highp float; uniform float uTime, uSpeed, uShift; attribute vec4 iPos; varying float vA; void main() { vec3 box = vec3(13.0, 11.0, 26.0); vec3 p = iPos.xyz * box; p.y = mod(p.y - uTime * 15.0 * (0.8 + iPos.w * 0.4), box.y); p.z = mod(p.z + uShift, box.z); p.x = mod(p.x + uTime * 0.7 - cameraPosition.x, box.x) - box.x * 0.5 + cameraPosition.x; p.z = cameraPosition.z + 1.0 - p.z; vec3 dir = normalize(vec3(0.05, 1.0, -uSpeed * 0.055)); vec4 a = viewMatrix * vec4(p, 1.0); vec4 b = viewMatrix * vec4(p + dir * 0.75, 1.0); vec4 v = mix(a, b, position.y * 0.5 + 0.5); v.x += position.x * 0.011; vA = smoothstep(0.6, 3.0, -a.z) * (1.0 - smoothstep(14.0, 25.0, -a.z)); gl_Position = projectionMatrix * v; }',
    fragmentShader: 'precision highp float; uniform float uAmount; varying float vA; void main() { gl_FragColor = vec4(vec3(0.55, 0.68, 0.8) * vA * 0.3 * uAmount, 1.0); }',
  });
}

export function puffMaterial() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: [COMMON, 'attribute vec4 iPos, iSize; varying vec2 vQ; varying vec4 vC; void main() { vQ = position.xy; vC = iSize; vec4 v = viewMatrix * vec4(bend(iPos.xyz), 1.0); v.xy += position.xy * iPos.w; gl_Position = projectionMatrix * v; }'].join('\n'),
    fragmentShader: 'precision highp float; varying vec2 vQ; varying vec4 vC; void main() { float r = length(vQ); float a = smoothstep(1.0, 0.55, r) * vC.a; gl_FragColor = vec4(pow(vC.rgb, vec3(0.4545)), a); }',
  });
}

export function floodMaterial() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, uSpan: { value: new Vector2(0, 0) } },
    vertexShader: [COMMON, 'uniform vec2 uSpan; varying vec3 vP; varying float vFar, vEnd; void main() { vec3 p = position; float t = p.z; p.z = -mix(uSpan.x, uSpan.y, t) + uShift; p.y = 0.05; vEnd = min(t, 1.0 - t) * (uSpan.y - uSpan.x); vP = p; vec4 v = viewMatrix * vec4(bend(p), 1.0); vFar = length(v.xyz); gl_Position = projectionMatrix * v; }'].join('\n'),
    fragmentShader: [COMMON, LIGHT, 'varying vec3 vP; varying float vFar, vEnd;',
      'void main() { float s = uShift - vP.z; vec2 g = vec2(vP.x, mod(s, 400.0)); float w = sin(g.x * 2.3 + uTime * 1.9 + sin(g.y * 1.3)) + sin(g.y * 2.9 - uTime * 2.4 + g.x) + 0.6 * sin(g.x * 5.0 + g.y * 4.0 + uTime * 3.0);',
      '  vec3 n = normalize(vec3(cos(w) * 0.07, 1.0, sin(w * 1.3) * 0.09)); vec3 eye = normalize(cameraPosition - vP); vec3 r = reflect(-eye, n); float fr = 0.08 + 0.92 * pow(1.0 - max(dot(n, eye), 0.0), 3.0);',
      '  vec3 c = vec3(0.2, 0.15, 0.085) * (uSky + uSunInk * 0.6 + local(vP)); c = mix(c, mix(uFog, uTop, clamp(r.y, 0.0, 1.0)), fr * 0.75); c += vec3(1.0, 0.85, 0.6) * smoothstep(2.2, 2.6, w) * 0.09;',
      '  float f = haze(vFar); gl_FragColor = vec4(grade(mix(c, uFog, f)), smoothstep(0.0, 2.5, vEnd) * 0.88); }'].join('\n'),
  });
}
