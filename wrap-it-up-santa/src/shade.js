// Shared shaders. The world curves away from the player, so the sky and the coming dawn stay in view.
import * as T from '../vendor/three.js';

export const shared = {
  uF: { value: new T.Vector2() }, uTime: { value: 0 }, uSun: { value: new T.Vector3(-0.45, 0.75, 0.5) },
  uSunC: { value: new T.Vector3() }, uSky: { value: new T.Vector3() }, uLow: { value: new T.Vector3() }, uFog: { value: new T.Vector3() },
  uSnow: { value: new T.Vector3() }, uShade: { value: new T.Vector3() }, uR: { value: 20 }, uDawn: { value: 0 },
};

export const BEND = 0.0105; export const FLAT = 4;
const bend = 'uniform vec2 uF; varying float vS; vec3 bend(vec3 p){ float s=max(0.,uF.y-p.z-' + FLAT.toFixed(1) + '); vS=s; p.y-=' + BEND + '*s*s; return p; }';
const fog = 'uniform vec3 uFog; varying float vS; vec3 misty(vec3 c){ return mix(c,uFog,smoothstep(12.,33.,vS)*.92); }';
export const noise = 'float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }';

const mat = (vertexShader, fragmentShader, more = {}) => { const { uniforms, ...rest } = more; return new T.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader, ...rest }); };

const swing = 'if(aG.z!=0.){ float a=sin(iA.w)*.75*sign(aG.z)*iA.z; float cy=cos(a),sy=sin(a); p.yz=vec2(.72,0.)+mat2(cy,sy,-sy,cy)*(p.yz-vec2(.72,0.)); }';

export const toon = (more = {}) => mat(
  'attribute vec3 aC,aG,iT; attribute vec4 iA; varying vec3 vC,vN,vP; varying vec4 vA; varying float vG;' + bend +
  'void main(){ vec3 p=position;' + swing + ' vec4 w=instanceMatrix*vec4(p,1.); vN=normalize(mat3(instanceMatrix)*normal); vC=mix(aC,aC*iT,aG.y); vA=iA; vG=aG.x; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'uniform vec3 uSun,uSunC,uSky,uLow; uniform float uTime; varying vec3 vC,vN,vP; varying vec4 vA; varying float vG;' + fog +
  'void main(){ vec3 n=normalize(vN); float d=dot(n,normalize(uSun))*.5+.5; vec3 l=mix(uLow,uSky,n.y*.5+.5)+uSunC*smoothstep(.35,1.,d); vec3 c=vC*l;' +
  ' float rim=pow(1.-max(0.,dot(n,normalize(vec3(0.,.77,.64)))),3.); c+=rim*uSunC*.22;' +
  ' float lit=vA.x; if(vG>.5&&vG<1.2){ c=mix(vec3(.13,.13,.25),vC*1.18+.08,lit); } else if(vG>1.2&&vG<1.8){ c=mix(c*.55,vC*1.25,lit); } else if(vG>1.8&&vG<2.5){ float tw=.72+.38*sin(uTime*5.+vC.g*20.+vC.b*9.+vA.y*30.); c=mix(c*.35,vC*(tw+.35)+.1,lit); } else if(vG>2.5){ c=vC*(1.12+.12*sin(uTime*4.)); }' +
  ' c+=vC*lit*vec3(.17,.09,.02); c=mix(c,vec3(1.),max(0.,vA.z-1.));  gl_FragColor=vec4(misty(c),1.); }', more);

export const shadow = () => mat(
  'attribute vec3 aG; attribute vec4 iA; uniform vec3 uSun; varying vec2 vP;' + bend +
  'void main(){ vec3 p=position;' + swing + ' vec4 w=instanceMatrix*vec4(p,1.); float y=max(0.,w.y); w.xz-=uSun.xz/uSun.y*y; w.y=.025; vP=w.xz; gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'uniform vec3 uShade; varying vec2 vP;' + fog + 'void main(){ gl_FragColor=vec4(misty(uShade),1.); }', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: T.DoubleSide });

export const ground = () => mat(
  'varying vec2 vP;' + bend + 'void main(){ vec3 p=position+vec3(uF.x,0.,uF.y); vP=p.xz; gl_Position=projectionMatrix*viewMatrix*vec4(bend(p),1.); }',
  'uniform vec3 uSnow,uShade,uSunC; uniform float uTime,uR; varying vec2 vP;' + fog + noise +
  'void main(){ float a=ns(vP*.16)*.6+ns(vP*.43+7.)*.28+ns(vP*1.7)*.12; vec3 c=mix(uShade,uSnow,smoothstep(.12,.62,a)*.62+.38); float e=ns(vP*.42+3.)-ns(vP*.42+vec2(3.25,2.8)); c+=e*.16*uSunC;' +
  ' float r=length(vP); c=mix(c,uShade,smoothstep(uR-.5,uR+3.,r)*.55); vec2 g=floor(vP*7.); float s=step(.988,hs(g))*smoothstep(.3,.0,length(fract(vP*7.)-.5)); c+=s*(.25+.55*pow(.5+.5*sin(uTime*2.+hs(g+3.)*40.),4.)); gl_FragColor=vec4(misty(c),1.); }',
  { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });

// Soft light lying on the snow. iA = (strength, ring, -, -)
export const pool = () => mat(
  'attribute vec3 iT; attribute vec4 iA; varying vec2 vU; varying vec3 vT; varying vec4 vA;' + bend + 'void main(){ vU=position.xz; vT=iT; vA=iA; vec4 w=instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'varying vec2 vU; varying vec3 vT; varying vec4 vA; varying float vS; void main(){ float r=length(vU); float a=mix(pow(max(0.,1.-r),2.),smoothstep(.72,.88,r)*smoothstep(1.,.92,r),vA.y); gl_FragColor=vec4(vT*a*vA.x*(1.-smoothstep(14.,32.,vS)),1.); }',
  { transparent: true, depthWrite: false, blending: T.AdditiveBlending });

export const satin = (more) => mat(
  'attribute vec2 aU; attribute float aK; varying vec2 vU; varying float vK;' + bend + 'void main(){ vU=aU; vK=aK; gl_Position=projectionMatrix*viewMatrix*vec4(bend(position),1.); }',
  'uniform vec3 uA,uB; uniform float uFlow,uTime,uGlow; varying vec2 vU; varying float vK;' + fog +
  'vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }' +
  'void main(){ float x=vU.x; float w=abs(vU.y); vec3 a=uA,b=uB; if(uFlow>1.5){ a=hue(x*.045-uTime*.3)*.9+.12; b=a*.4+.6; } else if(uFlow>.5){ a=mix(uA,uB,.5+.5*sin(x*.35-uTime*2.)); b=a*.5+.5; }' +
  ' if(uGlow>.5){ float g=pow(max(0.,1.-w),2.); gl_FragColor=vec4(a*g*.5*vK,1.); return; }' +
  ' vec3 c=mix(a,b,smoothstep(.6,.68,w)*(1.-smoothstep(.9,.96,w))); if(uFlow<.5&&uA.r>.99&&uA.g>.9) c=mix(uA,uB,step(.5,fract(x*.62+vU.y*.42)));' +
  ' c*=.84+.34*pow(.5+.5*sin(x*1.9-uTime*3.+vU.y*.9),3.); c=mix(c,vec3(.6,.62,.8),1.-vK); gl_FragColor=vec4(misty(c),1.); }',
  { side: T.DoubleSide, uniforms: { uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() }, uFlow: { value: 0 }, uGlow: { value: 0 } }, ...more });

export const dots = (additive) => mat(
  'attribute vec4 aD; attribute vec3 aC; varying vec3 vC; varying vec2 vI; uniform float uPx;' + bend + 'void main(){ vC=aC; vI=aD.xy; vec4 v=viewMatrix*vec4(bend(position),1.); gl_Position=projectionMatrix*v; gl_PointSize=min(400.,aD.z*uPx/-v.z); }',
  'varying vec3 vC; varying vec2 vI; void main(){ vec2 p=gl_PointCoord-.5; ' + (additive ? 'float r=length(p)*2.; float a=pow(max(0.,1.-r),2.2)*vI.x; gl_FragColor=vec4(vC*a,1.);' : 'float c=cos(vI.y),s=sin(vI.y); p=mat2(c,s,-s,c)*p; float a=vI.y==0.?smoothstep(.5,.32,length(p)):step(abs(p.x),.4)*step(abs(p.y),.24); if(a<.02) discard; gl_FragColor=vec4(vC,a*vI.x);') + ' }',
  { transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: { uPx: { value: 1700 } } });

export const flash = () => mat('varying vec2 vP;' + bend + 'void main(){ vP=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(bend(position),1.); }',
  'uniform vec3 uC; uniform float uK; varying vec2 vP; void main(){ float s=.7+.3*sin((vP.x+vP.y)*3.); gl_FragColor=vec4(uC*uK*s,1.); }',
  { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uC: { value: new T.Vector3(1, 0.8, 0.4) }, uK: { value: 0 } } });

export const sky = () => mat('varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }',
  'uniform float uDawn,uTime; uniform vec3 uFog,uTop,uAur; varying vec2 vU;' + noise +
  'void main(){ float h=clamp((vU.y-.76)/.24,0.,1.); vec3 c=mix(uFog,uTop,pow(h,.7)); vec2 p=vec2(vU.x*.5625,vU.y);' +
  ' float st=step(.985,hs(floor(p*150.)))*smoothstep(.5,.1,length(fract(p*150.)-.5)); c+=st*(1.-uDawn)*(.5+.5*sin(uTime*2.+hs(floor(p*150.)+2.)*30.))*h*1.6;' +
  ' float w=ns(vec2(vU.x*3.+uTime*.06,uTime*.08)); float b=smoothstep(0.,.5,h-.12-w*.35)*smoothstep(1.,.45,h-w*.2); c+=uAur*b*(.5+.5*ns(vec2(vU.x*22.+uTime*.3,h*2.)))*(1.-uDawn)*.75;' +
  ' float m=length(p-vec2(.315,.897)); c=mix(c,vec3(1.,.96,.84)*(1.-.12*ns(p*70.)),smoothstep(.036,.034,m)*(1.-uDawn)); c+=vec3(.55,.55,.75)*exp(-m*17.)*.55*(1.-uDawn);' +
  ' float s=length((p-vec2(.28,.775))*vec2(1.,1.25)); c+=vec3(1.,.62,.25)*exp(-s*6.5)*uDawn*.95; gl_FragColor=vec4(c,1.); }',
  { depthTest: false, depthWrite: false, uniforms: { uTop: { value: new T.Vector3() }, uAur: { value: new T.Vector3() } } });
