// Shaders. The world curves away from the player so the sky stays in view.
import * as T from '../vendor/three.js';

const vec = (n = 3) => ({ value: n === 2 ? new T.Vector2() : new T.Vector3() });
export const shared = {
  uF: vec(2), uTime: { value: 0 }, uSun: { value: new T.Vector3(-0.5, 0.8, 0.45) }, uSunC: vec(), uSky: vec(), uLow: vec(), uFog: vec(), uFar: { value: 1 },
  uKind: { value: 0 }, uWas: { value: -1 }, uSpot: vec(2), uSpotWas: vec(2), uSpotR: { value: 0 }, uHue: { value: 0 }, uLine: { value: 0.05 },
};
export const BEND = 0.0095; export const FLAT = 5;
const bend = 'uniform vec2 uF; uniform float uFar; varying float vS; vec3 bend(vec3 p){ float s=max(0.,uF.y-p.z-' + FLAT.toFixed(1) + '); vS=s/uFar; p.y-=' + BEND + '/uFar*s*s; return p; }';
const fog = 'uniform vec3 uFog; varying float vS; vec3 misty(vec3 c){ return mix(c,uFog,smoothstep(13.,36.,vS)*.94); }';
export const noise = 'float hs(vec2 p){ p=mod(p,289.); return fract(sin(dot(p,vec2(41.3,89.1)))*4375.85); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }';
const mat = (vertexShader, fragmentShader, more = {}) => { const { uniforms, ...rest } = more; return new T.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader, ...rest }); };
const swing = 'if(aG.z!=0.){ float a=sin(iA.w)*.8*sign(aG.z); float cy=cos(a),sy=sin(a); p.yz=vec2(.5,0.)+mat2(cy,sy,-sy,cy)*(p.yz-vec2(.5,0.)); }';

// iA = (-, -, flash, step)
export const toon = (more = {}) => mat(
  'attribute vec3 aC,aG,iT; attribute vec4 iA; varying vec3 vC,vN,vV; varying float vG,vL;' + bend +
  'void main(){ vec3 p=position;' + swing + ' vec4 w=instanceMatrix*vec4(p,1.); vN=mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))); vC=mix(aC,aC*iT,aG.y); vG=aG.x; vL=iA.z; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'uniform vec3 uSun,uSunC,uSky,uLow; varying vec3 vC,vN,vV; varying float vG,vL;' + fog +
  'void main(){ vec3 n=normalize(vN),v=normalize(vV),s=normalize(uSun); float d=dot(n,s); vec3 l=mix(uLow,uSky,n.y*.5+.5)+uSunC*smoothstep(-.05,.45,d); vec3 c=vC*l;' +
  ' float rim=pow(1.-max(0.,dot(n,v)),3.); c+=rim*uSky*.22*(.4+vC); float sp=pow(max(0.,dot(n,normalize(s+v))),42.); c+=sp*uSunC*.55; if(vG>2.5) c=vC*1.12;' +
  ' c=mix(c,vec3(1.),clamp(vL,0.,1.)); gl_FragColor=vec4(misty(c),1.); }', more);

// A dark line round the cat, Grandma and her helpers, so they stand out from everything else.
export const hull = () => mat('uniform float uLine; attribute vec3 aG; attribute vec4 iA;' + bend + 'void main(){ vec3 p=position;' + swing + ' vec4 w=instanceMatrix*vec4(p,1.); vec3 n=normalize(mat3(instanceMatrix)*normal); w.xyz+=n*uLine*uFar; gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }', 'uniform vec3 uFog; varying float vS; void main(){ gl_FragColor=vec4(mix(vec3(.2,.08,.2),uFog,smoothstep(13.,36.,vS)),1.); }', { side: 1 });

// Flat on the floor; the stencil keeps overlapping shadows from darkening twice.
export const shadow = () => mat(
  'attribute vec3 aG; attribute vec4 iA; uniform vec3 uSun;' + bend + 'void main(){ vec3 p=position;' + swing + ' vec4 w=instanceMatrix*vec4(p,1.); float y=max(0.,w.y); w.xz-=uSun.xz/uSun.y*y*.8; w.y=.03; gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'uniform float uK; varying float vS; void main(){ gl_FragColor=vec4(.07,.05,.22,uK*(1.-smoothstep(14.,32.,vS))); }',
  { uniforms: { uK: { value: 0.27 } }, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: 517, stencilZPass: 7681 });

const floors = noise + `
  float line(float x,float w){ return smoothstep(w+.05,w-.02,abs(x)); }
  vec3 floorOf(float k, vec2 p){
    vec2 g=fract(p/14.)*14.; vec2 e=min(g,14.-g); float edge=min(e.x,e.y); float n=ns(p*.35), m=ns(p*1.7);
    if(k<.5){ vec2 t=floor(p/1.75); vec2 f=abs(fract(p/1.75)-.5); float c=mod(t.x+t.y,2.); vec3 a=mix(vec3(1.,.96,.84),vec3(.5,.82,.78),c); a*=.96+.08*hs(t); return mix(a,vec3(.72,.8,.74),smoothstep(.47,.495,max(f.x,f.y))); }
    if(k<1.5){ float s=smoothstep(-.12,.12,sin(p.x*1.122)); vec3 a=mix(vec3(.45,.78,.3),vec3(.53,.85,.36),s); a+=(n-.5)*.09; float b=step(.93,hs(floor(p*2.)))*smoothstep(.3,.12,length(fract(p*2.)-.5))*-1.4; return a-b*vec3(.09,.1,.05); }
    if(k<2.5){ vec2 q=vec2(p.x+mod(floor(p.y/.7),2.)*.7,p.y); vec2 t=floor(q/vec2(1.4,.7)); vec2 f=abs(fract(q/vec2(1.4,.7))-.5)*vec2(1.4,.7); vec3 a=mix(vec3(.96,.74,.52),vec3(.99,.83,.62),hs(t)); a=mix(a,vec3(.83,.6,.44),smoothstep(.035,.0,min(.7-f.x,.35-f.y)));
      vec3 r=vec3(.42,.42,.52)+(m-.5)*.03; float d=line(edge,.05)*step(.45,fract((e.x<e.y?p.y:p.x)*.36)); r=mix(r,vec3(1.,.93,.6),d); a=mix(a,vec3(1.,.95,.85),smoothstep(1.5,1.44,edge)); return mix(a,r,smoothstep(1.26,1.2,edge)); }
    if(k<3.5){ vec3 a=mix(vec3(.5,.82,.42),vec3(.6,.88,.47),n)+(m-.5)*.05; vec3 r=vec3(.46,.47,.58); float d=line(edge,.05)*step(.5,fract((e.x<e.y?p.y:p.x)*.36)); r=mix(r,vec3(1.),d); a=mix(a,vec3(.93,.9,.84),smoothstep(1.4,1.34,edge)); return mix(a,r,smoothstep(1.1,1.04,edge)); }
    if(k<4.5){ vec3 a=mix(vec3(.75,.77,.9),vec3(.83,.84,.94),step(.5,hs(floor(p/3.5)))); vec2 f=abs(fract(p/3.5)-.5); a=mix(a,vec3(.68,.69,.84),smoothstep(.47,.49,max(f.x,f.y))); float gr=step(.72,hs(floor(p/3.5)+7.)); a=mix(a,vec3(.55,.83,.5),gr*smoothstep(.42,.4,max(f.x,f.y)));
      vec3 r=vec3(.34,.35,.5); float al=e.x<e.y?p.y:p.x; float d=line(edge,.05)*step(.5,fract(al*.36)); r=mix(r,vec3(1.,.86,.35),d); float o=max(e.x,e.y); float z=smoothstep(1.35,1.4,o)*smoothstep(2.3,2.25,o)*step(.5,fract(edge*2.4)); r=mix(r,vec3(.95),z); return mix(a,r,smoothstep(1.12,1.06,edge)); }
    if(k<5.5){ float w=ns(p*.5+vec2(uTime*.25,uTime*.12)); float v=ns(p*1.1-vec2(uTime*.3,0.)); vec3 a=mix(vec3(.1,.62,.85),vec3(.2,.8,.9),w); float c=smoothstep(.045,.0,abs(w-v*.7-.18)); return a+c*vec3(.3,.25,.2); }
    vec3 a=mix(vec3(.13,.08,.34),vec3(.32,.13,.5),ns(p*.13)); a=mix(a,vec3(.12,.32,.58),smoothstep(.5,.95,ns(p*.09+9.))*.75); vec2 t=floor(p*1.4); float s=step(.84,hs(t))*smoothstep(.24,.0,length(fract(p*1.4)-.5)*(.6+hs(t+3.))); a+=s*(.5+.5*sin(uTime*2.+hs(t+5.)*30.)); return a;
  }`;
export const ground = () => mat(
  'varying vec2 vP;' + bend + 'void main(){ vec3 p=position*vec3(uFar,1.,uFar)+vec3(uF.x,0.,uF.y); vP=p.xz; gl_Position=projectionMatrix*viewMatrix*vec4(bend(p),1.); }',
  'uniform float uTime,uKind,uWas,uSpotR,uHue; uniform vec2 uSpot,uSpotWas; varying vec2 vP;' + fog + floors +
  'void main(){ vec3 c=floorOf(uKind,vP); if(uWas>-.5&&uSpotR>0.){ vec2 q=vP-uSpot; vec2 a=abs(q); float r=pow(pow(a.x,5.)+pow(a.y,5.),.2); if(r<uSpotR){ vec3 o=floorOf(uWas,uSpotWas+q*2.5); c=mix(o,uKind>4.5&&uKind<5.5?vec3(.98,.89,.66):vec3(1.,.97,.9),smoothstep(uSpotR-.5,uSpotR-.42,r)); } else c*=1.-.22*smoothstep(uSpotR+.7,uSpotR,r); }' +
  ' if(uHue>0.){ float h=uHue*1.3; c=mix(c,c.gbr,.5+.5*sin(h)); } gl_FragColor=vec4(misty(c),1.); }', { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });

// Marks painted on the floor. iA = (strength, shape: 0 soft, 1 ring that fills, 2 bar that fills, 3 ring; fill)
export const mark = () => mat(
  'attribute vec3 iT; attribute vec4 iA; varying vec2 vU; varying vec3 vT; varying vec4 vA;' + bend + 'void main(){ vU=position.xz; vT=iT; vA=iA; vec4 w=instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'varying vec2 vU; varying vec3 vT; varying vec4 vA; varying float vS; void main(){ float r=length(vU); float a; if(vA.y<.5) a=pow(max(0.,1.-r),1.3); else if(vA.y<1.5) a=smoothstep(1.,.97,r)*max(smoothstep(.84,.88,r),r<vA.z?.62:.24); else if(vA.y<2.5) a=max(step(.86,abs(vU.x)),(vU.y*.5+.5)<vA.z?.62:.24)*smoothstep(1.,.96,abs(vU.y)); else a=smoothstep(1.,.95,r)*smoothstep(.78,.86,r); gl_FragColor=vec4(vT,a*vA.x*(1.-smoothstep(16.,34.,vS))); }',
  { transparent: true, depthWrite: false });

export const dots = (additive) => mat(
  'attribute vec4 aD; attribute vec3 aC; varying vec3 vC; varying vec2 vI; uniform float uPx;' + bend + 'void main(){ vC=aC; vI=aD.xy; vec4 v=viewMatrix*vec4(bend(position),1.); gl_Position=projectionMatrix*v; gl_PointSize=min(400.,aD.z*uPx/-v.z); }',
  'varying vec3 vC; varying vec2 vI; void main(){ vec2 p=gl_PointCoord-.5; ' + (additive ? 'float r=length(p)*2.; float a=pow(max(0.,1.-r),2.2)*vI.x; gl_FragColor=vec4(vC*a,1.);' : 'float c=cos(vI.y),s=sin(vI.y); p=mat2(c,s,-s,c)*p; float a=vI.y==0.?smoothstep(.5,.4,length(p)):step(abs(p.x),.4)*step(abs(p.y),.24); if(a<.02) discard; gl_FragColor=vec4(vC,a*vI.x);') + ' }',
  { transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: { uPx: { value: 1860 } } });

export const beam = () => mat('varying float vH; varying vec3 vN2;' + bend + 'attribute vec4 iA; varying float vK; void main(){ vH=position.y; vK=iA.x; vec4 w=instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz),1.); }',
  'uniform float uTime; varying float vH,vK,vS; void main(){ gl_FragColor=vec4(.6,1.,.75,vK*(.28+.16*sin(vH*30.-uTime*14.))); }', { transparent: true, depthWrite: false, side: T.DoubleSide });

export const sky = () => mat('varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }',
  'uniform float uTime,uStars; uniform vec3 uFog,uTop; varying vec2 vU;' + noise +
  'void main(){ float h=clamp((vU.y-.72)/.28,0.,1.); vec3 c=mix(uFog,uTop,pow(h,.75)); vec2 p=vec2(vU.x*.5625,vU.y); float cl=smoothstep(.52,.72,ns(vec2(vU.x*4.+uTime*.05,vU.y*16.))*.7+ns(vec2(vU.x*9.+uTime*.08,vU.y*34.))*.3); c=mix(c,vec3(1.),cl*.75*h*(1.-uStars)); float st=step(.984,hs(floor(p*150.)))*smoothstep(.5,.1,length(fract(p*150.)-.5)); c+=st*uStars*(.5+.5*sin(uTime*2.+hs(floor(p*150.)+2.)*30.)); gl_FragColor=vec4(c,1.); }',
  { depthTest: false, depthWrite: false, uniforms: { uTop: vec(), uStars: { value: 0 } } });

// Behind the comic strip and the mug shot, filling the picture. uMode 0 = slanted strip of rays, 1 = height chart
export const card = () => mat('varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,.9999,1.); }',
  'uniform float uTime,uMode,uOpen; uniform vec3 uA,uB; varying vec2 vU; void main(){ vec2 p=vec2(vU.x*720.,vU.y*1280.); if(uMode>.5){ float y=p.y; vec3 c=mix(uA,uB,step(.5,fract(y/90.))); float l=step(fract(y/45.),.05); c=mix(c,vec3(.35,.3,.42),l*.55); gl_FragColor=vec4(c,1.); return; }' +
  ' float m=800.+(p.x-360.)*.16; float d=abs(p.y-m); float h=185.*uOpen; if(d>h) discard; vec3 c; if(d>h-12.) c=vec3(1.); else { float a=atan(p.y-760.,p.x-420.); c=mix(uA,uB,step(.5,fract(a*2.55+uTime*.35))); } gl_FragColor=vec4(c,1.); }',
  { depthTest: false, depthWrite: false, uniforms: { uMode: { value: 0 }, uOpen: { value: 1 }, uA: vec(), uB: vec() } });
