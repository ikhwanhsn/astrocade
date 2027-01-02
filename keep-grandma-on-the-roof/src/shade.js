// Shaders: soft cartoon light, dark outlines, shadows on a tilted road, the ribbon, the depths below and the sky.
import * as T from '../vendor/three.js';

const vec = () => ({ value: new T.Vector3() });
export const shared = { uTime: { value: 0 }, uSun: { value: new T.Vector3(-0.45, 0.8, 0.4).normalize() }, uSunC: vec(), uSky: vec(), uLow: vec(), uFog: vec(), uTop: vec(), uFar: { value: new T.Vector2(60, 190) }, uLine: { value: 0.03 }, uAt: vec(), uUp: vec(), uShade: { value: 0.3 }, uGold: { value: 0 } };
export const noise = 'float hs(vec2 p){ p=mod(p,289.); return fract(sin(dot(p,vec2(41.3,89.1)))*4375.85); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }';
const FOG = 'uniform vec3 uFog; uniform vec2 uFar; vec3 mist(vec3 c,float d){ return mix(c,uFog,smoothstep(uFar.x,uFar.y,d)*.96); }';
const mat = (vertexShader, fragmentShader, more = {}) => { const { uniforms, ...rest } = more; return new T.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader, ...rest }); };

// aG = (glow, takes the tint, -); iA = (white flash, gold, fade, -); iT = tint
export const toon = () => mat(
  'attribute vec3 aC,aG,iT; attribute vec4 iA; varying vec3 vC,vN,vV; varying vec3 vF; varying float vG; void main(){ vec4 w=instanceMatrix*vec4(position,1.); mat3 m=mat3(instanceMatrix); vN=m*(normal/max(vec3(1e-6),vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))); vC=mix(aC,aC*iT,aG.y); vG=aG.x; vF=iA.xyz; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  FOG + 'uniform vec3 uSun,uSunC,uSky,uLow; uniform float uTime; varying vec3 vC,vN,vV; varying vec3 vF; varying float vG; void main(){ vec3 n=normalize(vN),v=normalize(vV),s=normalize(uSun); if(!gl_FrontFacing) n=-n; float d=dot(n,s); vec3 l=mix(uLow,uSky,n.y*.5+.5)+uSunC*smoothstep(-.05,.45,d); vec3 c=vC*l; float rim=pow(1.-max(0.,dot(n,v)),3.); c+=rim*uSky*.2*(.4+vC); float sp=pow(max(0.,dot(n,normalize(s+v))),46.); c+=sp*uSunC*.5; if(vG>.5) c=vC*1.12; c=mix(c,vec3(1.,.78,.2)*(.55+.6*max(0.,dot(n,v)))+sp,vF.y); c=mix(c,vec3(1.),clamp(vF.x,0.,1.)); gl_FragColor=vec4(mist(c,length(vV)),1.); }', { side: T.DoubleSide });
export const hull = () => mat('uniform float uLine; void main(){ vec4 w=instanceMatrix*vec4(position,1.); float far=distance(cameraPosition,w.xyz); w.xyz+=normalize(mat3(instanceMatrix)*normal)*uLine*clamp(far*.05,.6,2.2); gl_Position=projectionMatrix*viewMatrix*w; }', 'void main(){ gl_FragColor=vec4(.17,.09,.18,1.); }', { side: 1 });
// Laid on the plane of the road under the car
export const shadow = () => mat('uniform vec3 uSun,uAt,uUp; void main(){ vec4 w=instanceMatrix*vec4(position,1.); float h=max(0.,dot(w.xyz-uAt,uUp)); w.xyz-=uSun*h/dot(uSun,uUp)*vec3(.62,1.,.62); w.xyz-=uUp*(dot(w.xyz-uAt,uUp)-.05); gl_Position=projectionMatrix*viewMatrix*w; }', 'uniform float uShade; void main(){ gl_FragColor=vec4(.08,.05,.2,uShade); }',
  { transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: 517, stencilZPass: 7681, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

// aU = (metres from the middle, metres along, half width); aK = road 1, verge 0.5, land 0
export const land = () => mat('attribute vec3 aC,aU; attribute float aK; varying vec3 vC,vN,vV,vU,vP; varying float vK; void main(){ vC=aC; vN=normal; vU=aU; vK=aK; vP=position; vV=cameraPosition-position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  FOG + noise + `uniform vec3 uSun,uSunC,uSky,uLow,uRoad,uRoad2,uPaint; uniform float uStyle,uTime; varying vec3 vC,vN,vV,vU,vP; varying float vK;
  void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 c=vC; float far=length(vV); float road=step(.75,vK); float fade=smoothstep(90.,30.,far);
    float g=ns(vP.xz*.55+vP.y*.4)*.6+ns(vP.xz*1.9+vP.y*1.3)*.4; c*=.86+.28*g; float band=ns(vec2(vP.y*.55,vP.x*.05+vP.z*.05)); c*=mix(1.,.8+.4*band,smoothstep(.75,.3,n.y));
    if(road>.5){ float x=vU.x,s=vU.y,w=vU.z; float e=w-abs(x); vec3 a=mix(uRoad,uRoad2,ns(vec2(x*.7,s*.35))); a*=1.+.12*fade*(hs(floor(vec2(x,s)*9.))-.5);
      if(uStyle>4.5&&uStyle<5.5){ float b=clamp((x/w)*.5+.5,0.,.999)*6.; float i=floor(b); vec3 r=i<1.?vec3(1.,.42,.45):i<2.?vec3(1.,.68,.35):i<3.?vec3(1.,.9,.4):i<4.?vec3(.5,.87,.5):i<5.?vec3(.42,.72,1.):vec3(.72,.55,.98); a=r*(.94+.08*sin(s*1.5-uTime*4.)); }
      else if(uStyle>3.5&&uStyle<4.5){ float p=step(.5,fract(s*.5)); a=mix(uRoad,uRoad2,p); float r=smoothstep(.22,.14,abs(abs(x)-1.5)); a=mix(a,uPaint,r); }
      else { float dash=step(fract(s/7.),.52); float mid=smoothstep(.13,.09,abs(x))*dash; float edge=smoothstep(.1,.06,abs(e-.35)); float worn=.75+.35*ns(vec2(x*3.,s*2.)); a=mix(a,uPaint,min(1.,(mid+edge))*worn); if(uStyle<.5||uStyle>1.5&&uStyle<2.5||uStyle>5.5) { a=mix(a,a*.8,smoothstep(.55,.2,abs(abs(x)-1.6))*.5); } }
      c=a; }
    float d=dot(n,normalize(uSun)); vec3 l=mix(uLow,uSky,n.y*.5+.5)+uSunC*smoothstep(-.1,.7,d); c*=l; gl_FragColor=vec4(mist(c,far),1.); }`,
  { side: T.DoubleSide, uniforms: { uStyle: { value: 0 }, uRoad: vec(), uRoad2: vec(), uPaint: vec() } });

// What lies far below: 0 fields, 1 woods, 2 water, 3 sand, 4 snow, 5 lava, 6 city lights, 7 clouds, 8 dust
export const depths = () => mat('varying vec3 vP; varying vec3 vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  FOG + noise + `uniform float uKind,uTime; uniform vec3 uA,uB; varying vec3 vP,vV; void main(){ vec2 p=vP.xz; vec3 c; float n=ns(p*.05)*.6+ns(p*.16)*.4; float k=uKind;
    if(k<.5){ vec2 q=floor(p/22.+ns(p*.02)); c=mix(uA,uB,hs(q)); c*=.93+.1*step(.5,fract((p.x+p.y*hs(q))*.3)); }
    else if(k<1.5){ c=mix(uA,uB,smoothstep(.3,.7,ns(p*.35)*.7+ns(p*.9)*.3)); }
    else if(k<2.5){ float w=ns(p*.12+uTime*.25)+ns(p*.23-uTime*.3); c=mix(uA,uB,smoothstep(.6,1.4,w)); c=mix(c,vec3(1.),smoothstep(1.52,1.6,w)*.8); }
    else if(k<4.5){ c=mix(uA,uB,n); c*=.95+.08*sin(p.x*.18+ns(p*.05)*9.); }
    else if(k<5.5){ float w=ns(p*.09+uTime*.08)*.6+ns(p*.3-uTime*.1)*.4; c=mix(uB,uA,smoothstep(.42,.56,w)); }
    else if(k<6.5){ vec2 q=floor(p/9.); vec2 f=fract(p/9.); float b=step(.14,f.x)*step(.14,f.y); c=mix(uA*1.5,uA,b); vec2 r=floor(p*.9); c=mix(c,uB,b*step(.72,hs(r))*step(.25,fract(p.x*.9))*step(.25,fract(p.y*.9))); }
    else if(k<7.5){ float w=ns(p*.045+uTime*.03)*.6+ns(p*.12)*.4; c=mix(uA,uB,smoothstep(.3,.7,w)); }
    else { c=mix(uA,uB,n); vec2 g=p*.06; vec2 q=fract(g)-.5; float r=length(q-(hs(floor(g))-.5)*.4); c*=1.-.2*smoothstep(.22,.16,r); }
    float d=length(vV); gl_FragColor=vec4(mix(mist(c,d*.62),uFog,.16),1.); }`, { uniforms: { uKind: { value: 0 }, uA: vec(), uB: vec() } });
export const sky = () => mat('varying vec3 vP; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; }',
  noise + `uniform vec3 uFog,uTop,uHill,uHill2; uniform float uTime,uSkyKind; varying vec3 vP; void main(){ vec3 d=normalize(vP); float a=atan(d.x,-d.z); float h=d.y; vec3 c=mix(uFog,uTop,smoothstep(-.02,.5,h));
    if(uSkyKind>1.5){ vec2 q=vec2(a*24.,h*24.); float s=step(.93,hs(floor(q)))*smoothstep(.35,.1,length(fract(q)-.5)); c+=s*(.6+.4*sin(uTime*2.+hs(floor(q))*40.))*smoothstep(.0,.2,h); }
    else { float w=ns(vec2(a*3.+uTime*.01,h*14.))*.65+ns(vec2(a*8.,h*30.))*.35; c=mix(c,mix(uFog,vec3(1.),.75),smoothstep(.55,.75,w)*smoothstep(.02,.12,h)*smoothstep(.6,.25,h)*.85); }
    float s=acos(clamp(dot(d,normalize(vec3(.34,.3,-1.))),-1.,1.)); if(uSkyKind<.5) c=mix(c,vec3(1.,.98,.85),smoothstep(.09,.075,s)); else if(uSkyKind<1.5) c=mix(c,vec3(1.,.85,.6),smoothstep(.17,.155,s)); else if(uSkyKind<2.5) c=mix(c,vec3(1.,.97,.86),smoothstep(.1,.09,s)); else { vec3 e=mix(vec3(.2,.5,.95),vec3(.35,.78,.4),step(.55,ns(d.xy*22.))); c=mix(c,mix(e,vec3(1.),step(.66,ns(d.xy*vec2(14.,40.)))),smoothstep(.21,.2,s)); }
    float m=.05+.1*ns(vec2(a*4.+3.,1.))+.05*ns(vec2(a*13.,4.)); float m2=.015+.06*ns(vec2(a*7.,9.))+.02*ns(vec2(a*26.,2.)); c=mix(c,uHill,smoothstep(m,m-.004,h)); c=mix(c,uHill2,smoothstep(m2,m2-.004,h)); c=mix(c,uFog,smoothstep(.03,-.06,h)); gl_FragColor=vec4(c,1.); }`, { side: 1, depthWrite: false, depthTest: false, uniforms: { uHill: vec(), uHill2: vec(), uSkyKind: { value: 0 } } });

// Painted on the road. iA = (strength, shape, fill, -). Shapes: 0 soft disc, 1 ring, 2 filled spot with a rim
export const mark = () => mat('attribute vec3 iT; attribute vec4 iA; varying vec2 vU; varying vec3 vT; varying vec4 vA; void main(){ vU=position.xz; vT=iT; vA=iA; gl_Position=projectionMatrix*viewMatrix*(instanceMatrix*vec4(position,1.)); }',
  'varying vec2 vU; varying vec3 vT; varying vec4 vA; void main(){ float r=length(vU); float a; if(vA.y<.5) a=smoothstep(1.,.45,r); else if(vA.y<1.5) a=smoothstep(1.,.97,r)*smoothstep(vA.z-.04,vA.z,r); else a=smoothstep(1.,.97,r)*max(smoothstep(.84,.88,r),.45*step(r,vA.z)); gl_FragColor=vec4(vT,a*vA.x); }', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

export const dots = (additive) => mat('attribute vec4 aD; attribute vec3 aC; varying vec3 vC; varying vec3 vI; uniform float uPx; void main(){ vC=aC; vI=vec3(aD.xy,aD.w); vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(420.,aD.z*uPx/-v.z); }',
  // aD.w: 0 scrap, 1 puff, 2 drop, 3 ring, 4 star
  'varying vec3 vC; varying vec3 vI; void main(){ vec2 p=gl_PointCoord-.5; ' + (additive ? 'float r=length(p)*2.; float a=pow(max(0.,1.-r),2.)*vI.x; gl_FragColor=vec4(vC*a,1.);' : 'float r=length(p); float c=cos(vI.y),s=sin(vI.y); vec2 q=mat2(c,s,-s,c)*p; float a; vec3 k=vC; if(vI.z<.5) a=step(abs(q.x),.4)*step(abs(q.y)+abs(q.x)*.3,.32); else if(vI.z<1.5){ a=smoothstep(.5,.44,r); k*=.9+.14*smoothstep(.2,-.3,p.y+p.x*.4); } else if(vI.z<2.5){ a=smoothstep(.5,.42,r); k=mix(k,vec3(1.),smoothstep(.16,.08,length(p+vec2(.14,.16)))); } else if(vI.z<3.5){ a=smoothstep(.5,.47,r)*(.25+.6*smoothstep(.34,.48,r)); } else { float t=atan(q.y,q.x); a=step(r,.24+.2*cos(t*5.)); } if(a<.02) discard; gl_FragColor=vec4(k,a*vI.x);') + ' }',
  { transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: { uPx: { value: 1300 } } });
