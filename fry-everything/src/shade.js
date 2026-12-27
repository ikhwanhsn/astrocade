// Shaders. Anything can be fried: iA = (how far it has puffed, how brown it is, flash, its own random number).
import * as T from '../vendor/three.js';

const vec = () => ({ value: new T.Vector3() });
export const shared = { uTime: { value: 0 }, uSun: { value: new T.Vector3(-0.45, 0.8, 0.55) }, uSunC: vec(), uSky: vec(), uLow: vec(), uFog: vec(), uTop: vec(), uFloorA: vec(), uFloorB: vec(), uOil: vec(), uPlace: { value: 0 }, uHeat: { value: 0 }, uLine: { value: 0.05 }, uStars: { value: 0 }, uFar: { value: 28 }, uRim: { value: 0.5 } };
export const noise = 'float hs(vec2 p){ p=mod(p,289.); return fract(sin(dot(p,vec2(41.3,89.1)))*4375.85); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }';
const mat = (vertexShader, fragmentShader, more = {}) => { const { uniforms, ...rest } = more; return new T.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader, ...rest }); };
const fog = 'uniform vec3 uFog; uniform float uFar; varying float vD; vec3 misty(vec3 c){ return mix(c,uFog,smoothstep(uFar+12.,uFar+95.,vD)); }';

// The puff: lumps everywhere, and thin snacks also curl up at the edges.
const swell = noise + 'uniform float uThin; vec3 swell(vec3 p,float q,float s){ if(q<.001) return p; float l=ns(p.xz*2.3+s*37.+p.y*1.9); vec3 o=p+aS*q*((l-.32)*.36+.04); if(uThin>.5){ o.y=p.y*(1.+q*.7)+aS.y*q*(l*.34); o.y+=q*.34*(dot(p.xz,p.xz)-.45)*(.55+.85*sin(atan(p.z,p.x)*2.+s*6.28)); } return o; }';
const inst = 'vec3 nor=normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));';

// soft is how much gold covers the thing's own colour
export const toon = (thin = false, soft = 0.58) => mat(
  'attribute vec3 aC,aS,iT; attribute vec2 aG; attribute vec4 iA; varying vec3 vC,vN,vV,vO; varying vec4 vA; varying float vG,vD;' + swell +
  'void main(){ vO=position; vec4 w=instanceMatrix*vec4(swell(position,iA.x,iA.w),1.);' + inst + ' vN=mat3(instanceMatrix)*nor; vC=mix(aC,aC*iT,aG.y); vG=aG.x; vA=iA; vV=cameraPosition-w.xyz; vD=length(vV); gl_Position=projectionMatrix*viewMatrix*w; }',
  'uniform vec3 uSun,uSunC,uSky,uLow; varying vec3 vC,vN,vV,vO; varying vec4 vA; varying float vG;' + noise + fog +
  `uniform float uSoft; float bub(vec3 o){ vec3 p=mat3(3.9,2.7,-2.6,-3.4,4.1,1.,2.4,1.1,4.7)*o+vA.w*19.; return (ns(p.xy)+ns(p.yz+7.)+ns(p.zx+3.))*.62-.43; }
  void main(){ vec3 n=normalize(vN),v=normalize(vV),s=normalize(uSun); vec3 c=vC; float q=vA.x*step(-.5,vG); float crust=0.;
    if(q>.01){ float b=bub(vO); float e=b-bub(vO+vec3(.09,.05,-.08)); crust=e*q; float k=vA.y; float lum=dot(c,vec3(.3,.6,.1)); vec3 cream=mix(c,vec3(1.,.97,.88),.55); vec3 gold=mix(c*mix(vec3(1.06,.95,.8),vec3(1.05,.86,.56),step(.5,uSoft)),vec3(1.,.7,.2),clamp(uSoft+(b-.45)*1.1,0.,1.)); gold=mix(gold,gold*vec3(.95,.76,.55),smoothstep(.55,.82,b));
      vec3 f=mix(cream,gold,clamp(k,0.,1.)); f=mix(f,vec3(.47,.23,.09)*(.75+b*.5),clamp(k-1.,0.,1.)); f=mix(f,vec3(.1,.08,.1)*(.7+b),clamp(k-2.,0.,1.)); c=mix(c,f,q*mix(.55,1.,max(smoothstep(.06,.3,lum),clamp(k-1.,0.,1.)))); }
    float d=dot(n,s)+crust*1.15; vec3 l=mix(uLow,uSky,n.y*.5+.5)+uSunC*smoothstep(-.05,.5,d); c*=l; c*=1.+crust*.42;
    float rim=pow(1.-max(0.,dot(n,v)),3.); c+=rim*uSky*.24*(.4+vC); float sp=pow(max(0.,dot(n,normalize(s+v))+crust*.3),38.); c+=sp*uSunC*(.5+q*.25);
    if(vG>0.) c=mix(c,vC*1.15,vG); c=mix(c,vec3(1.,.97,.85),clamp(vA.z,0.,1.)); gl_FragColor=vec4(misty(c),1.); }`, { uniforms: { uThin: { value: thin ? 1 : 0 }, uSoft: { value: soft } } });

// A dark line round everything, in one tone, so shapes read at phone size.
export const hull = (thin = false) => mat('uniform float uLine; attribute vec3 aS; attribute vec4 iA; varying float vD; varying float vR;' + swell + 'void main(){ vec4 w=instanceMatrix*vec4(swell(position,iA.x,iA.w),1.); vec3 n=normalize(mat3(instanceMatrix)*aS); vD=length(cameraPosition-w.xyz); w.xyz+=n*uLine*clamp(vD/27.,.6,3.); vR=step(.99,iA.y)*step(iA.y,1.05)*step(.5,uThin); gl_Position=projectionMatrix*viewMatrix*w; }', fog + 'varying float vR; uniform float uTime; void main(){ gl_FragColor=vec4(misty(mix(vec3(.24,.1,.14),vec3(.5,.2,.05),vR)),1.); }', { side: 1, uniforms: { uThin: { value: thin ? 1 : 0 } } });

export const oil = () => mat('varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  noise + `uniform float uTime,uHeat; uniform vec3 uOil; varying vec2 vP;
  float cells(vec2 p,float s){ vec2 i=floor(p); float m=0.; for(int x=0;x<2;x++) for(int y=0;y<2;y++){ vec2 c=i+vec2(x,y); float h=hs(c+s); float life=fract(uTime*(.7+h)+h*7.); float r=length(p-c-.5+vec2(hs(c+3.)-.5,hs(c+5.)-.5)*.7+vec2(.0)); float R=.34*life; m=max(m,smoothstep(.07,.0,abs(r-R))*(1.-life)); } return m; }
  void main(){ float r=length(vP)/5.; float w=ns(vP*.7+vec2(uTime*.35,uTime*.2)); float w2=ns(vP*1.3-vec2(uTime*.4,uTime*.1)); vec3 deep=uOil*vec3(.72,.55,.35); vec3 c=mix(uOil,deep,smoothstep(.1,1.,r)*.8); c+=smoothstep(.06,.0,abs(w-w2*.8-.1))*vec3(.32,.26,.12);
    float b=cells(vP*1.15,1.)*.8+cells(vP*2.1,9.)*.7; c+=b*(.35+uHeat*.4)*vec3(1.,.9,.6); c+=smoothstep(.93,1.,r)*vec3(.35,.28,.15); c+=pow(max(0.,1.-length(vP-vec2(-1.8,-2.6))/2.6),2.)*.35; gl_FragColor=vec4(c,1.); }`);

// Flat rings and spots. iA = (strength, shape: 0 soft, 1 foam, 2 ring, 3 sparkle)
export const mark = () => mat('attribute vec3 iT; attribute vec4 iA; varying vec2 vU; varying vec3 vT; varying vec4 vA; void main(){ vU=position.xz; vT=iT; vA=iA; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
  noise + 'uniform float uTime; varying vec2 vU; varying vec3 vT; varying vec4 vA; void main(){ float r=length(vU); float a; if(vA.y<.5) a=pow(max(0.,1.-r),1.2); else if(vA.y<1.5){ float f=ns(vU*(5.+vA.z*3.5)+vA.w*30.+uTime*3.)*.6+ns(vU*(11.+vA.z*7.)-uTime*4.)*.4; a=smoothstep(1.,.72,r)*smoothstep(.36,.62,f+.18*smoothstep(1.,.6,r)); } else a=smoothstep(1.,.95,r)*smoothstep(.74,.84,r); gl_FragColor=vec4(vT,a*vA.x); }', { transparent: true, depthWrite: false });

export const dots = (additive) => mat('attribute vec4 aD; attribute vec3 aC; varying vec3 vC; varying vec2 vI; uniform float uPx; void main(){ vC=aC; vI=aD.xy; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(420.,aD.z*uPx/-v.z); }',
  'varying vec3 vC; varying vec2 vI; void main(){ vec2 p=gl_PointCoord-.5; ' + (additive ? 'float r=length(p)*2.; float a=pow(max(0.,1.-r),1.8)*vI.x; gl_FragColor=vec4(vC*a,1.);' : 'float c=cos(vI.y),s=sin(vI.y); p=mat2(c,s,-s,c)*p; float a=vI.y==0.?smoothstep(.5,.42,length(p)):step(abs(p.x)+abs(p.y)*.7,.42); if(a<.02) discard; gl_FragColor=vec4(vC,a*vI.x);') + ' }',
  { transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: { uPx: { value: 1760 } } });

export const floor = () => mat('varying vec2 vP; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; vD=length(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
  noise + fog + `uniform vec3 uFloorA,uFloorB; uniform float uPlace,uTime; varying vec2 vP;
  void main(){ vec3 c; float n=ns(vP*.4),m=ns(vP*1.9);
    if(uPlace<.5){ vec2 q=vec2(vP.x+mod(floor(vP.y/1.1),2.)*1.1,vP.y); vec2 t=floor(q/vec2(2.2,1.1)); vec2 f=abs(fract(q/vec2(2.2,1.1))-.5)*vec2(2.2,1.1); c=mix(uFloorA,uFloorB,hs(t)); c*=1.-.22*smoothstep(.06,.0,min(1.1-f.x,.55-f.y)); }
    else if(uPlace<1.5){ c=mix(uFloorA,uFloorB,n*.6+.2*sin(vP.y*2.+n*6.)); float sea=smoothstep(-19.5,-20.5,vP.y+sin(vP.x*.4+uTime*.6)*.7); c=mix(c,mix(vec3(.12,.66,.86),vec3(.3,.86,.92),m),sea); c+=smoothstep(.6,.0,abs(vP.y+20.+sin(vP.x*.4+uTime*.6)*.7))*.5; }
    else if(uPlace<2.5){ vec2 f=abs(fract(vP/2.6)-.5); c=mix(uFloorA,uFloorB,step(.5,hs(floor(vP/2.6)))); c*=1.-.16*smoothstep(.47,.49,max(f.x,f.y)); }
    else if(uPlace<3.5){ c=mix(uFloorA,uFloorB,n)+(m-.5)*.08; }
    else { c=mix(uFloorA,uFloorB,n)+(m-.5)*.07; vec2 t=floor(vP*.55); float r=length(fract(vP*.55)-.5); c*=1.-.25*step(.7,hs(t))*smoothstep(.34,.28,r); }
    c*=1.-.3*smoothstep(9.,5.,length(vP)); gl_FragColor=vec4(misty(c),1.); }`);

export const sky = () => mat('varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }',
  noise + 'uniform float uTime,uStars,uRim; uniform vec3 uFog,uTop; varying vec2 vU; void main(){ vec3 c=mix(uFog,uTop,smoothstep(uRim,uRim+.5,vU.y)); vec2 p=vec2(vU.x*.5625,vU.y); float cl=smoothstep(.55,.72,ns(vec2(vU.x*3.+uTime*.04,vU.y*11.))*.7+ns(vec2(vU.x*8.+uTime*.07,vU.y*26.))*.3); c=mix(c,vec3(1.),cl*.6*(1.-uStars)*smoothstep(uRim+.02,uRim+.12,vU.y)); float st=step(.985,hs(floor(p*90.)))*smoothstep(.5,.1,length(fract(p*90.)-.5)); c+=st*step(uRim,vU.y)*uStars*(.5+.5*sin(uTime*2.+hs(floor(p*90.)+2.)*30.)); gl_FragColor=vec4(c,1.); }', { depthTest: false, depthWrite: false });

// Sunburst behind the giant while the tower is on show.
export const rays = () => mat('varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', 'uniform float uTime,uK; varying vec2 vU; void main(){ float r=length(vU); float a=atan(vU.y,vU.x); float s=smoothstep(.42,.58,fract(a*1.91+uTime*.12)); gl_FragColor=vec4(1.,.95,.7,s*uK*smoothstep(1.,.1,r)*.6); }', { transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uK: { value: 0 } } });
