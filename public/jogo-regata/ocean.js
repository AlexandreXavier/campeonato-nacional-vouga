// Água, céu e esteiras. Só imagem: nada aqui altera a física (sim.js).
// - céu: panorama de nuvens volumétricas (ceu.jpg), iluminado pelo mesmo sol do jogo
// - ondas: 9 ondas compridas (iguais no CPU, para os barcos balançarem) + 2 quadrados repetíveis de ondas curtas, refeitos a cada imagem
// - esteiras: desenhadas de cima numa textura (espuma, turbulência, altura) que a água lê
// - reflexos: a cena espelhada, quebrada pela inclinação das ondas
import * as THREE from 'three';
import { BANKS, SHORE_W, SHORE_E, rng } from './sim.js';

export const SUN = new THREE.Vector3(-0.55, 0.55, 0.42).normalize();
const G = 9.81, TAU = Math.PI * 2, f1 = v => (Number.isInteger(v) ? v + '.0' : String(v));
const WIND_BASE = -18 * Math.PI / 180, WD = [-Math.sin(WIND_BASE), Math.cos(WIND_BASE)];

// ---------- espectro ----------
const LONG = [[8.6, .012, -.35], [7.1, .020, .22], [5.9, .030, -.08], [5.1, .031, .42], [4.4, .027, -.5], [3.8, .023, .12], [3.2, .017, .75], [2.7, .013, -.85], [2.25, .010, .3]]
  .map(([L, a, d], i) => { const c = Math.cos(d), s = Math.sin(d), k = TAU / L; return { kx: (WD[0] * c - WD[1] * s) * k, kz: (WD[1] * c + WD[0] * s) * k, a: a * 1.35, w: Math.sqrt(G * k), p: i * 2.399, k }; });
let sea = 1;                                             // estado do mar: 1 com 12 nós
export const seaFor = kn => Math.max(0.35, Math.min(1.6, Math.pow(kn / 12, 1.15)));
export function waveH(x, z, t) { let h = 0; for (const w of LONG) h += w.a * Math.sin(w.kx * x + w.kz * z - w.w * t + w.p); return h * sea; }

const LONG_GLSL = `
const int NL=${LONG.length}; const vec2 WDIR=vec2(${f1(+WD[0].toFixed(5))},${f1(+WD[1].toFixed(5))});
const vec4 LW[NL]=vec4[NL](${LONG.map(w => `vec4(${f1(+w.kx.toFixed(5))},${f1(+w.kz.toFixed(5))},${f1(+w.a.toFixed(5))},${f1(+w.p.toFixed(4))})`).join(',')});
const float LK[NL]=float[NL](${LONG.map(w => f1(+w.k.toFixed(5))).join(',')});
float longPh(int i, vec2 p, float t){ return dot(LW[i].xy,p)-sqrt(9.81*LK[i])*t+LW[i].w; }`;

function tileWaves(seed, n, k0, k1, L, mss) {           // ondas com número inteiro de comprimentos no quadrado
  const r = rng(seed), out = []; let sum = 0;
  while (out.length < n) {
    const m = k0 * Math.pow(k1 / k0, (out.length + r()) / n), th = (r() + r() + r() - 1.5) * 1.75;
    const c = Math.cos(th), s = Math.sin(th), kx = Math.round((WD[0] * c - WD[1] * s) * m), kz = Math.round((WD[1] * c + WD[0] * s) * m), kk = Math.hypot(kx, kz);
    if (!kk) continue;
    const a = 0.6 + r() * 0.8; sum += a * a / 2; out.push([kx, kz, a / (kk * TAU / L), r() * TAU]);
  }
  const g = Math.sqrt(mss / sum); return out.map(([x, z, a, p]) => new THREE.Vector4(x, z, a * g, p));
}

const texLoad = (url, o = {}) => new Promise((ok, no) => new THREE.TextureLoader().load(url, t => { t.wrapS = THREE.RepeatWrapping; Object.assign(t, o); ok(t); }, undefined, () => no(new Error('não foi possível carregar ' + url))));
export async function loadOceanTextures(renderer) {
  const [sky, foam] = await Promise.all([texLoad('ceu.jpg', { minFilter: THREE.LinearMipmapLinearFilter }), texLoad('espuma.jpg', { wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) })]);
  if (renderer.capabilities.maxTextureSize < 4096) sky.minFilter = THREE.LinearFilter;
  return { sky, foam };
}

export const SKY_GLSL = `
uniform sampler2D uSky; uniform vec3 uSun;
vec3 sky(vec3 d, float lod){
  float el=asin(clamp(d.y,0.,1.))*.63662;
  vec3 c=textureLod(uSky,vec2(atan(d.z,d.x)*.1591549,pow(el,.66667)),lod).rgb;
  return c*c*2.;
}
vec3 haze(vec3 d){ return sky(normalize(vec3(d.x,.035,d.z)),6.); }`;

export function skyDome(scene, u) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uSun: u.uSun, uSky: u.uSky },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: `${SKY_GLSL} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=sky(d,0.);
      float s=max(dot(d,uSun),0.); c+=vec3(1.,.93,.80)*(smoothstep(.99985,.99996,s)*22.+pow(s,2600.)*3.+pow(s,420.)*.45);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1; scene.add(m); return m;
}

// luz ambiente e reflexos do verniz: o próprio céu por cima, água escura por baixo
export function skyEnvironment(renderer, sky) {
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uSky: { value: sky }, uSun: { value: SUN } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${SKY_GLSL} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 w=mix(vec3(.035,.075,.105),haze(d)*.55,smoothstep(-.35,0.,d.y)); gl_FragColor=vec4(d.y>0.?sky(d,3.):w,1.); }`,
  }));
  s.add(m); const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.01).texture; pm.dispose(); m.geometry.dispose(); return t;
}

const QUAD_VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NB = 9, LEN = 110, STEP = 0.15;

// nível 0: mar simplificado · 1: leve · 2: completo · 3: completo com reflexo dos barcos
export function makeOcean(renderer, scene, tex) {
  const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false };
  const rt = (n, o) => new THREE.WebGLRenderTarget(n, n, { ...half, ...o });
  const u = {
    uSun: { value: SUN }, uSky: { value: tex.sky }, uFoam: { value: tex.foam }, uTime: { value: 0 }, uSea: { value: 1 }, uKn: { value: 12 }, uWind: { value: new THREE.Vector2(...WD) },
    uPuffs: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    uA: { value: null }, uB: { value: null }, uW0: { value: null }, uW1: { value: null }, uC0: { value: new THREE.Vector3(0, 0, 60) }, uC1: { value: new THREE.Vector3(10, -110, 330) },
    uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uGrid: { value: new THREE.Vector2() },
    uLad: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uLadAx: { value: new THREE.Vector2(0, -1) },
  };

  // --- quadrados de ondas curtas ---
  const LA = 19.7, LB = 4.3, quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const qScene = new THREE.Scene(), qCam = new THREE.Camera(); qScene.add(quad);
  const tiles = [[LA, tileWaves(5, 36, 6, 30, LA, 0.0150)], [LB, tileWaves(9, 36, 5, 30, LB, 0.0380)]].map(([L, waves]) => {
    const t = rt(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: u.uTime, uN: { value: waves } }, depthTest: false, depthWrite: false, vertexShader: QUAD_VS,
      fragmentShader: `uniform vec4 uN[36]; uniform float uTime; varying vec2 vUv;
        void main(){ vec2 s=vec2(0.); float h=0.;
          for(int i=0;i<36;i++){ vec2 k=uN[i].xy*${(TAU / L).toFixed(6)}; float kk=length(k); float ph=dot(uN[i].xy,vUv)*6.2831853-sqrt(9.81*kk+7.4e-5*kk*kk*kk)*uTime+uN[i].w; h+=uN[i].z*sin(ph); s+=uN[i].z*k*cos(ph); }
          gl_FragColor=vec4(s,h,dot(s,s)); }`,
    });
    return { t, mat };
  });
  u.uA.value = tiles[0].t.texture; u.uB.value = tiles[1].t.texture;

  // --- esteiras vistas de cima ---
  const wScene = new THREE.Scene(), add1 = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const uView = { value: new THREE.Vector3() };
  const ribbonMat = new THREE.ShaderMaterial({
    ...add1, uniforms: { uView, uFoam: u.uFoam },
    vertexShader: `uniform vec3 uView; attribute vec4 a; attribute float n; varying vec4 vA; varying float vN; varying vec2 vP; void main(){ vA=a; vN=n; vP=position.xz; gl_Position=vec4((position.xz-uView.xy)/uView.z,0.,1.); }`,
    fragmentShader: `uniform sampler2D uFoam; varying vec4 vA; varying float vN; varying vec2 vP; // a = lado (m), idade (s), velocidade (m/s), distância atrás da popa (m)
      void main(){
        float y=abs(vA.x), t=vA.y, v=vA.z, s=vA.w; if(v<.05) discard;
        float q=smoothstep(.7,2.6,v), life=clamp(1.-t/${(LEN * STEP).toFixed(1)},0.,1.);
        float n=texture2D(uFoam,vP*.045).b-.5, n2=texture2D(uFoam,vP*.16+.3).b-.5;
        float w=.50+.13*t+n2*.35; float yy=abs(vA.x+n*(.15+.09*t));
        float core=exp(-pow(yy/w,2.)*1.3);
        float edge=exp(-pow((yy-w*1.05)/(.16+.035*t),2.));
        float foam=smoothstep(1.,.8,abs(vN))*q*(core*(.95*exp(-t*.36)+.48*life*life)+edge*(.55*exp(-t*.25)+.16*life))*(1.+n*1.3);
        // ondas da esteira (Kelvin): braços a 19,5 graus e ondas transversais
        float ya=s*.354+.6, V2=v*v*.72; float k0=9.81/max(V2,.6);
        float fade=1.-smoothstep(.62,.98,abs(vN)); float arm=exp(-pow((y-ya*.93)/(.35+.09*s),2.))*fade;
        float amp=.085*q/(1.+s*.085)*life;
        float h=amp*arm*sin((s*.816+y*.577)*k0*1.5)*1.5 + amp*.55*smoothstep(ya*1.02,ya*.5,y)*sin(s*k0+1.6);
        h*=smoothstep(0.,1.2,s+.4)*fade;
        foam+=q*.30*arm*smoothstep(.2,1.,sin((s*.816+y*.577)*k0*1.5))*exp(-s*.16);
        gl_FragColor=vec4(max(foam,0.),core*q*(.25+.75*exp(-t*.2))*life,h,0.); }`,
  });
  const ribbons = Array.from({ length: NB }, () => {
    const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < LEN - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LEN * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(LEN * 8), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('n', new THREE.BufferAttribute(Float32Array.from({ length: LEN * 2 }, (_, i) => (i % 2 ? 1 : -1)), 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, ribbonMat); m.frustumCulled = false; m.visible = false; wScene.add(m); return { m, g, pts: [], acc: 0 };
  });
  // junto ao casco: bigode da proa, linha de espuma nos costados e sombra
  const hullGeo = new THREE.PlaneGeometry(1, 1), hulls = Array.from({ length: NB }, () => {
    const m = new THREE.Mesh(hullGeo, new THREE.ShaderMaterial({
      ...add1, uniforms: { uView, uB: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector4() }, uFoam: u.uFoam },
      vertexShader: `uniform vec3 uView; uniform vec4 uB; varying vec2 vL; varying vec2 vP; void main(){ vL=vec2(position.y*10.,position.x*7.); vec2 f=uB.zw; vP=uB.xy+f*vL.x+vec2(-f.y,f.x)*vL.y; gl_Position=vec4((vP-uView.xy)/uView.z,0.,1.); }`,
      fragmentShader: `uniform vec4 uS; uniform sampler2D uFoam; varying vec2 vL; varying vec2 vP; // uS = velocidade, lado de sotavento, adorno, choque da proa
        void main(){
          float al=vL.x, sd=vL.y-uS.y*uS.z*.35; float q=smoothstep(.8,2.7,uS.x);
          float hb=.76*max(0.,1.-pow(abs(al-.0)/2.95,2.4)); float d=abs(sd)-hb;
          float lee=.75+.5*smoothstep(-.3,.3,sd*uS.y)*clamp(uS.z*3.,0.,1.);
          float back=2.75-al;                                   // distância atrás da proa
          float n=texture2D(uFoam,vP*.21).b-.5;
          float w=.16+.24*back;
          float bow=smoothstep(-.35,.25,back)*exp(-back*.40)*exp(-pow((d-.13*back+n*.30)/w,2.));
          float side=smoothstep(.3,1.4,back)*smoothstep(-3.6,-2.2,al)*exp(-pow((d-.07)/.16,2.));
          float cut=smoothstep(-.35,-.05,d);
          float foam=q*lee*cut*(bow*(1.9+1.4*uS.w)+side*.55*(1.+n));
          float h=q*cut*(.17*exp(-pow((back-.35)/.75,2.))*exp(-max(d,0.)*2.2)-.075*exp(-pow((back-2.6)/1.3,2.))*exp(-max(d,0.)*1.6)+.075*exp(-pow((back-5.2)/.8,2.))*exp(-max(d,0.)*1.4));
          h-=.34*smoothstep(-.03,-.26,d);   // a água nunca entra pelo convés
          float sh=(1.-smoothstep(-.1,.75,d))*smoothstep(3.5,2.9,abs(al));
          gl_FragColor=vec4(foam,q*side*.4,h,sh); }`,
    }));
    m.frustumCulled = false; m.visible = false; wScene.add(m); return m;
  });
  const near = rt(1024, { magFilter: THREE.LinearFilter }), far = rt(1024); u.uW0.value = near.texture; u.uW1.value = far.texture;

  // --- superfície ---
  const banks = BANKS.map(([x, z, r, h]) => `q=length(p-vec2(${f1(x)},${f1(z)}))/${f1(r)}; if(q<1.4) d-=${f1(h)}*exp(-q*q*2.2);`).join('\n');
  const WAKE = `uniform sampler2D uW0,uW1; uniform vec3 uC0,uC1;
    vec4 wake(vec2 p){ vec2 a=(p-uC0.xy)/uC0.z, b=(p-uC1.xy)/uC1.z; float m=smoothstep(.86,.98,max(abs(a.x),abs(a.y))); vec4 c=vec4(0.);
      if(m<1.) c=textureLod(uW0,a*.5+.5,0.)*(1.-m); if(m>0.&&max(abs(b.x),abs(b.y))<1.) c+=textureLod(uW1,b*.5+.5,0.)*m; return c; }`;
  const DEPTH = `float depthAt(vec2 p){ float d=min(4.2,min((p.x-(${f1(SHORE_W)}))*.085,(${f1(SHORE_E)}-p.x)*.07)); float q; ${banks} return max(.05,d); }
      float puffAt(vec2 p){ float s=0.; for(int i=0;i<8;i++){ float q=length(p-uPuffs[i].xy)/max(uPuffs[i].z,1.); if(q<1.) s+=uPuffs[i].w*pow(1.-q*q,2.); } return s; }`;
  const surface = kind => new THREE.ShaderMaterial({
    uniforms: u, defines: { [kind]: 1 },
    vertexShader: `${LONG_GLSL} ${WAKE}
      uniform float uTime,uSea; uniform vec2 uGrid; varying vec3 vW; varying vec2 vP; varying float vH;
      #ifdef LITE
      uniform vec4 uPuffs[8]; varying vec4 vQ; ${DEPTH}   // no mar simplificado, fundo, rajadas e ondas mais compridas calculam-se por vértice
      #endif
      void main(){
        vec2 p=position.xz+uGrid; float dist=distance(p,cameraPosition.xz); float fade=1.-smoothstep(70.,170.,dist), h=0.; vec2 o=vec2(0.);
        for(int i=0;i<NL;i++){ float ph=longPh(i,p,uTime); h+=LW[i].z*sin(ph); o+=LW[i].xy/LK[i]*LW[i].z*cos(ph); }
        h*=uSea; vH=h; float y=h*fade+wake(p).z*fade;
        #ifdef LITE
        vQ=vec4(depthAt(p),puffAt(p),0.,0.); for(int i=0;i<2;i++) vQ.zw+=LW[i].xy*LW[i].z*uSea*cos(longPh(i,p,uTime))*fade;
        #endif
        vP=p; vW=vec3(p.x+o.x*uSea*fade*.8,y,p.y+o.y*uSea*fade*.8);
        gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
      }`,
    fragmentShader: `${SKY_GLSL} ${LONG_GLSL} ${WAKE}
      uniform sampler2D uA,uB,uFoam,uRefl; uniform mat4 uReflM; uniform float uReflOn,uTime,uSea,uKn; uniform vec2 uWind; uniform vec4 uPuffs[8]; uniform vec4 uLad[2]; uniform vec2 uLadAx;
      varying vec3 vW; varying vec2 vP; varying float vH;
      #ifdef LITE
      varying vec4 vQ;
      #else
      ${DEPTH}
      #endif
      float crest(vec2 p, float t){ float h=0.; for(int i=1;i<7;i++) h+=LW[i].z*sin(longPh(i,p,t)); return h; }
      void main(){
        vec2 p=vP; vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
        float fp=max(length(dFdx(p)),length(dFdy(p)));
        #ifdef LITE
        float puff=vQ.y;
        #else
        float puff=puffAt(p);
        #endif
        vec4 wk=wake(p);
        // inclinação da superfície e variância do que já não cabe no pixel
        #ifdef LITE
        vec2 s=vQ.zw; float var=.0010*uSea*uSea; const int A0=2, A1=7;
        #else
        vec2 s=vec2(0.); float var=0.; const int A0=0, A1=NL;
        #endif
        for(int i=A0;i<A1;i++){ float L=6.2832/LK[i], f=1.-smoothstep(.12*L,.45*L,fp), a=LW[i].z*uSea; s+=LW[i].xy*a*cos(longPh(i,p,uTime))*f; var+=.5*a*a*LK[i]*LK[i]*(1.-f*f); }
        float mac=texture2D(uFoam,p*.0061+.2).b, ripple=clamp((.62+.55*(uKn-12.)/12.)*(1.+puff*2.1)*(.62+.76*mac),.22,1.7), mid=uSea*(.72+.5*mac)*(1.+puff*.7);
        ripple*=1.-.72*clamp(wk.g,0.,1.); mid*=1.-.4*clamp(wk.g,0.,1.);
        
        #ifdef LITE
        vec4 A=texture2D(uA,(p-WDIR*1.55*uTime)/${f1(LA)}), B=texture2D(uB,(p-WDIR*.72*uTime)/${f1(LB)}+.31);   // quadrados feitos uma só vez, a deslizar com o vento
        #else
        vec4 A=texture2D(uA,p/${f1(LA)}), B=texture2D(uB,p/${f1(LB)}+.31);
        #endif
        
        #ifdef LITE
        s+=A.xy*1.02*mid+B.xy*ripple;
        #else
        vec2 p2=mat2(.8290,.5592,-.5592,.8290)*p; vec4 A2=texture2D(uA,p2/${f1(+(LA * 1.63).toFixed(2))}+.17); A2.xy=A2.xy*mat2(.8290,.5592,-.5592,.8290);
        s+=(A.xy*.8+A2.xy*.62)*mid+B.xy*ripple;
        #endif
        var+=max(A.w-dot(A.xy,A.xy),0.)*mid*mid+max(B.w-dot(B.xy,B.xy),0.)*ripple*ripple;
        #ifdef HI
        { float e=.07; vec2 g=vec2(wake(p+vec2(e,0.)).z-wake(p-vec2(e,0.)).z,wake(p+vec2(0.,e)).z-wake(p-vec2(0.,e)).z)/(2.*e); s+=clamp(g,-.6,.6); }
        #endif
        vec3 N=normalize(vec3(-s.x,1.,-s.y)); float NV=max(dot(N,V),.02); float sg=sqrt(var);
        // reflexão do céu, já com a rugosidade média das ondas
        float F=.02+.98*pow(1.-NV,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
        vec3 R=reflect(-V,N); R.y=abs(R.y)+sg*.95; R=normalize(R);
        vec3 refl=sky(R,clamp(log2(sg*1100.+2.),1.,7.));
        if(uReflOn>.5){ vec4 c=uReflM*vec4(vW.x,0.,vW.z,1.); vec2 uv=c.xy/c.w; vec2 fv=normalize(V.xz+1e-4);
          float toV=dot(s,fv), sideV=dot(s,vec2(-fv.y,fv.x)), sc=1./(1.+dist*.02);
          vec2 o=vec2(sideV*.10,-abs(toV)*.42)*sc; vec4 m=texture2D(uRefl,uv+o)+texture2D(uRefl,uv+o*1.9+vec2(0.,-.012-sg*.10)*sc)+texture2D(uRefl,uv+o*.45+vec2(0.,-sg*.05)*sc); m*=.3333;
          refl=mix(refl,m.rgb/max(m.a,.001),clamp(m.a,0.,1.)*.86); }
        // cor do corpo de água
        
        #ifdef LITE
        float d=vQ.x;
        #else
        float d=depthAt(p);
        #endif
        float up=clamp(vH/(.09*uSea)+.2,0.,1.6);
        vec3 body=mix(vec3(.021,.060,.066),vec3(.0085,.0345,.0560),smoothstep(1.2,3.8,d));
        body=mix(vec3(.23,.20,.125),body,smoothstep(.1,1.7,d));
        body*=.80+.34*up; body+=vec3(.012,.058,.052)*up*pow(max(dot(V.xz,-normalize(uSun.xz)),0.),2.)*(1.-NV);
        body+=vec3(.050,.115,.120)*clamp(wk.g,0.,1.2)*.75; body*=1.-.75*clamp(wk.a,0.,1.);
        vec3 col=mix(body,refl*(1.-.55*clamp(wk.a,0.,1.)*(1.-uReflOn*.6)),F);
        col*=1.-clamp(puff,0.,.5)*.42;
        // sol
        vec3 H=normalize(V+uSun); float ch=max(dot(N,H),.001), t2=(1.-ch*ch)/(ch*ch), m2=var*1.9+.0016;
        float D=exp(-t2/m2)/(3.14159*m2*ch*ch*ch*ch), Fs=.02+.98*pow(1.-max(dot(V,H),0.),5.);
        col+=vec3(1.,.90,.74)*min(D*Fs*.75/max(NV,.12)*max(dot(N,uSun),0.),14.);
        // espuma: carneiros que nascem na crista e ficam para trás, mais as esteiras
        vec2 st=vec2(dot(p,uWind),dot(p,vec2(-uWind.y,uWind.x)));
        float wn=smoothstep(8.,20.,uKn*(1.+puff*1.1));
        float g1=texture2D(uFoam,p*.021+uTime*.0015).b*.6;
        #ifdef LITE
        g1+=mac*.4;
        #else
        g1+=texture2D(uFoam,p*.0083-.4).b*.4;
        #endif
        float th=mix(1.45,.92,wn), rm=.069; float c0=vH/uSea/rm;
        float cap=smoothstep(th,th+.7,c0+(g1-.5)*2.3);
        #ifdef HI
        cap=max(cap,max(.62*smoothstep(th,th+.7,crest(p,uTime-.45)/rm+(g1-.5)*2.3),.34*smoothstep(th,th+.7,crest(p,uTime-1.05)/rm+(g1-.5)*2.3)));
        #endif
        cap*=wn*.62;
        vec3 f1=texture2D(uFoam,st*vec2(.13,.085)+vec2(-uTime*.004,0.)).rgb, f2=texture2D(uFoam,p*.31+.4).rgb;
        #ifdef LITE
        vec3 f3=f1; float streak=0.;
        #else
        vec3 f3=texture2D(uFoam,p*.094+s*.02).rgb; float streak=wn*wn*.10*smoothstep(.55,.85,texture2D(uFoam,st*vec2(.012,.055)).r);
        #endif
        float cover=clamp(cap+streak+wk.r*.66,0.,.90);
        float soft=.20+.22*clamp(fp*1.2,0.,1.);
        float lace=mix(f1.r,f3.r,.55)*.72+f2.r*.28;
        float fo=smoothstep(1.-cover-soft*.5,1.-cover+soft,lace)*smoothstep(0.,.05,cover);
        fo=mix(fo,cover*.62,smoothstep(.5,2.2,fp));
        fo*=.52+.30*f2.g+.26*f1.r; fo=clamp(fo+smoothstep(.75,1.5,wk.r)*.35*f2.g,0.,1.);
        vec3 Nf=normalize(N+vec3((f2.r-.5)*.5,0.,(f2.g-.5)*.5)); vec3 fc=vec3(.80,.86,.90)*(.42+.62*max(dot(Nf,uSun),0.));
        col=mix(col,fc*(1.-.45*clamp(wk.a,0.,1.)),fo*.93);
        // rebentação na margem
        float sh=smoothstep(.34,.05,d+vH*.6); col=mix(col,vec3(.62,.64,.62),sh*.55*f1.r);
        // linhas de vantagem da transmissão, pousadas na água
        for(int i=0;i<2;i++) if(uLad[i].w>.01){
          vec2 q=p-uLad[i].xy; float e=abs(dot(p,uLadAx)-uLad[i].z), l=abs(dot(q,vec2(-uLadAx.y,uLadAx.x))); float px=fwidth(dot(p,uLadAx)), w=max(.035,px*.7);
          float ln=(1.-smoothstep(w,w+px*1.2,e))*(1.-smoothstep(20.,48.,l))*smoothstep(1.,2.2,l+abs(dot(q,uLadAx))*3.);
          col=mix(col,i==0?vec3(.10,.62,.24):vec3(1.05,.26,.06),ln*uLad[i].w*.8); }
        col=mix(col,haze(-V),1.-exp(-pow(dist*.0008,2.)));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const kk = v => Math.sign(v) * (Math.abs(v) * 44 + Math.pow(Math.abs(v), 6) * 2900);
  const grids = {}, mats = {}, matFor = k => mats[k] ??= surface(k);
  const gridFor = n => grids[n] ??= (() => { const g = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setXYZ(i, kk(pos.getX(i)), 0, kk(pos.getZ(i))); return g; })();
  const mesh = new THREE.Mesh(gridFor(120), matFor('LITE')); mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh);
  const dome = skyDome(scene, u);

  // --- reflexo plano ---
  const rCam = new THREE.PerspectiveCamera(), refl = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: false });
  const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), cw = new THREE.Vector3(), tg = new THREE.Vector3(), pl = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4(), size = new THREE.Vector2(), clr = new THREE.Color(0);
  function renderReflection(cam) {
    renderer.getDrawingBufferSize(size); const w = Math.max(64, size.x >> 1), h = Math.max(64, size.y >> 1); if (refl.width !== w || refl.height !== h) refl.setSize(w, h);
    cam.updateMatrixWorld(); cw.setFromMatrixPosition(cam.matrixWorld);
    rCam.position.set(cw.x, -cw.y, cw.z); tg.set(0, 0, -1).applyQuaternion(cam.quaternion); rCam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); rCam.up.y *= -1;
    rCam.lookAt(rCam.position.x + tg.x, rCam.position.y - tg.y, rCam.position.z + tg.z); rCam.near = cam.near; rCam.far = cam.far; rCam.updateMatrixWorld(); rCam.projectionMatrix.copy(cam.projectionMatrix);
    u.uReflM.value.copy(bias).multiply(rCam.projectionMatrix).multiply(rCam.matrixWorldInverse.copy(rCam.matrixWorld).invert());
    // plano de corte oblíquo na linha de água (Lengyel)
    pl.set(new THREE.Vector3(0, 1, 0), -0.02).applyMatrix4(rCam.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const e = rCam.projectionMatrix.elements; qv.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(qv)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    const sm = renderer.shadowMap.autoUpdate, a = renderer.getClearAlpha(); renderer.getClearColor(clr);
    mesh.visible = dome.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(refl); renderer.clear(); renderer.render(scene, rCam);
    renderer.setRenderTarget(null); renderer.setClearColor(clr, a); renderer.shadowMap.autoUpdate = sm; mesh.visible = dome.visible = true;
    u.uRefl.value = refl.texture; u.uReflOn.value = 1;
  }

  let mirror = false, lite = false, baked = false, tick = 0;
  const domeMat = dome.material, domeLite = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSky: u.uSky },
    vertexShader: 'varying vec2 vS; void main(){ vS=vec2(.5-uv.x,uv.y*2.-1.); gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: `uniform sampler2D uSky; varying vec2 vS; void main(){ vec3 c=textureLod(uSky,vec2(vS.x,pow(max(vS.y,0.),.66667)),0.).rgb; gl_FragColor=vec4(c*c*2.,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  return {
setLevel(l) {
      mesh.material = matFor(l > 1 ? 'HI' : l ? 'LO' : 'LITE'); mesh.geometry = gridFor(l > 1 ? 340 : l ? 190 : 120);
      const n = l > 1 ? 2048 : l ? 1024 : 384, f = l ? 1024 : 384, q = l ? 256 : 128, an = Math.min(l > 1 ? 8 : l ? 4 : 2, renderer.capabilities.getMaxAnisotropy()); near.setSize(n, n); far.setSize(f, f);
      for (const { t } of tiles) if (t.width !== q || t.texture.anisotropy !== an) { t.texture.anisotropy = an; t.setSize(q, q); t.dispose(); }
      if (tex.foam.anisotropy !== an) { tex.foam.anisotropy = an; tex.foam.needsUpdate = true; }
      lite = !l; baked = false; tick = 0; u.uC0.value.z = l ? 60 : 45; dome.material = l ? domeMat : domeLite;
      mirror = l > 2; if (!mirror) { u.uReflOn.value = 0; refl.dispose(); } this.spray.limit(l > 1 ? 1600 : l ? 600 : 300);
    },
    slam: 0, mesh, u, spray: makeSpray(scene, 1600),
    reset() { tick = 0; ribbons.forEach(r => { r.pts.length = 0; r.acc = 0; }); this.spray.reset(); },
    setSea(kn) { sea = seaFor(kn); u.uSea.value = sea; u.uKn.value = kn; },
    // estado das esteiras (por passo de imagem)
    update(boats, dt, time) {
      u.uTime.value = time;
      for (let i = 0; i < NB; i++) {
        const b = boats[i], r = ribbons[i], hm = hulls[i]; r.m.visible = hm.visible = !!b; if (!b) continue;
        const fx = Math.sin(b.psi), fz = -Math.cos(b.psi), v = b.speed; r.acc += dt; for (const p of r.pts) p.age += dt;
        const head = { x: b.x - fx * 2.3, z: b.z - fz * 2.3, sx: -fz, sz: fx, v, age: 0 };
        if (r.acc > STEP || !r.pts.length) { r.acc = 0; r.pts.unshift(head); if (r.pts.length > LEN) r.pts.pop(); } else r.pts[0] = head;
        const P = r.g.attributes.position.array, A = r.g.attributes.a.array; let s = 0;
        // nas curvas apertadas a faixa estreita, para não se dobrar sobre si própria
        for (let k = 0; k < r.pts.length; k++) { const p = r.pts[k], q = r.pts[Math.min(k + 2, r.pts.length - 1)], ds = Math.hypot(p.x - q.x, p.z - q.z), da = Math.acos(Math.max(-1, Math.min(1, p.sx * q.sx + p.sz * q.sz))); p.r = da > 0.01 ? Math.max(1.3, 0.75 * ds / da) : 99; }
        const room = k => { let m = 99; for (let j = Math.max(0, k - 5); j <= Math.min(r.pts.length - 1, k + 5); j++) m = Math.min(m, r.pts[j].r + Math.abs(j - k) * 0.5); return m; };
        for (let k = 0; k < LEN; k++) {
          const p = r.pts[Math.min(k, r.pts.length - 1)]; if (k && k < r.pts.length) { const q = r.pts[k - 1]; s += Math.hypot(p.x - q.x, p.z - q.z); }
          const w = Math.min(15, 2.2 + s * 0.42, k < r.pts.length ? room(k) : 2), on = k < r.pts.length - 1 ? p.v : 0;
          for (let j = 0; j < 2; j++) { const e = j ? w : -w, a = k * 6 + j * 3, c = k * 8 + j * 4; P[a] = p.x + p.sx * e; P[a + 2] = p.z + p.sz * e; A[c] = e; A[c + 1] = p.age; A[c + 2] = on; A[c + 3] = s; }
        }
        r.g.attributes.position.needsUpdate = r.g.attributes.a.needsUpdate = true;
        // a proa bate quando a onda sobe mais depressa do que o barco
        const bx = b.x + fx * 2.6, bz = b.z + fz * 2.6, rise = (waveH(bx, bz, time + .05) - waveH(bx, bz, time - .05)) * 10 / Math.max(.4, sea), slam = Math.max(0, Math.min(1.6, rise * 2.2)) * Math.min(1, v / 2.4);
        hm.material.uniforms.uB.value.set(b.x, b.z, fx, fz); hm.material.uniforms.uS.value.set(v, -b.tack, b.heel, slam);
        if (!i) this.slam = slam; this.spray.emit(b, fx, fz, slam, dt, time);
      }
      this.spray.step(dt, time);
    },
    // passos antes da imagem principal
    prepass(cam, focus) {
      const g = 0.5; // a grelha acompanha a câmara aos saltos, para as ondas não "nadarem"
      u.uGrid.value.set(Math.round(cam.position.x / g) * g, Math.round(cam.position.z / g) * g);
      const px = u.uC0.value.z * 2 / near.width; u.uC0.value.x = Math.round(focus.x / px) * px; u.uC0.value.y = Math.round(focus.z / px) * px;
      const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.getClearColor(clr); const a = renderer.getClearAlpha(); renderer.autoClear = true; renderer.setClearColor(0, 0);
      if (!lite || !baked) for (const t of tiles) { quad.material = t.mat; renderer.setRenderTarget(t.t); renderer.render(qScene, qCam); }
      uView.value.copy(u.uC0.value); renderer.setRenderTarget(near); renderer.render(wScene, qCam);
      baked = true;
      if (tick++ % (lite ? 6 : 3) === 0) { uView.value.copy(u.uC1.value); renderer.setRenderTarget(far); renderer.render(wScene, qCam); }   // ao longe, as esteiras quase não mudam de imagem para imagem
      renderer.setRenderTarget(old); renderer.setClearColor(clr, a); renderer.autoClear = ac;
      if (mirror) renderReflection(cam);
    },
  };
}

// ---------- salpicos ----------
function makeSpray(scene, MAX) {
  let N = MAX;
  const P = new Float32Array(MAX * 3), S = new Float32Array(MAX * 3), V = Array.from({ length: MAX }, () => ({ x: 0, y: 0, z: 0, l: 0, m: 1, s: .1, k: 0 }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(S, 3).setUsage(THREE.DynamicDrawUsage));
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), r = rng(77);
  for (let i = 0; i < 260; i++) { const a = r() * 7, d = Math.pow(r(), .8) * 54, q = (1 - d / 62); x.fillStyle = `rgba(255,255,255,${.25 + r() * .7 * q})`; x.beginPath(); x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * .9, .6 + r() * r() * 6 * q, 0, 7); x.fill(); }
  for (let i = 0; i < 420; i++) { const a = r() * 7, d = Math.pow(r(), .7) * 50, q = 1 - d / 58, R = 3 + r() * 12 * q + 2; const X = 192 + Math.cos(a) * d * .95, Y = 64 + Math.sin(a) * d * .8, gr = x.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, `rgba(255,255,255,${.10 * q + .02})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(X - R, Y - R, 2 * R, 2 * R); }
  const uH = { value: 700 }, m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: new THREE.CanvasTexture(c) }, uH },
    vertexShader: 'attribute vec3 a; varying vec3 vA; uniform float uH; void main(){ vA=a; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=a.x*uH*projectionMatrix[1][1]/max(-q.z,.3); }',
    fragmentShader: `uniform sampler2D uT; varying vec3 vA; void main(){ float an=vA.z*6.283; vec2 q=gl_PointCoord-.5; q=mat2(cos(an),sin(an),-sin(an),cos(an))*q; if(max(abs(q.x),abs(q.y))>.5) discard; q+=.5; q.x=q.x*.5+(vA.z>.72?.5:0.); float t=texture2D(uT,q).a*vA.y; gl_FragColor=vec4(vec3(.86,.91,.95),t);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m); let next = 0;
  const born = (px, py, pz, vx, vy, vz, life, size, op) => { const k = next = (next + 1) % N, v = V[k]; P[k * 3] = px; P[k * 3 + 1] = py; P[k * 3 + 2] = pz; v.x = vx; v.y = vy; v.z = vz; v.l = v.m = life; v.s = size; v.o = op; S[k * 3 + 2] = Math.random(); };
  return {
    uH, limit(n) { N = Math.min(MAX, n); next = 0; this.reset(); g.setDrawRange(0, N); g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; }, reset() { V.forEach(v => (v.l = 0)); P.fill(-9); S.fill(0); },
    emit(b, fx, fz, slam, dt, t) {
      const v = b.speed, q = Math.max(0, v - 1.3) / 1.4; if (q <= 0) return;
      const R = Math.random, lee = -b.tack, up = Math.abs(b.twa) < 1.7;
      let n = Math.floor(dt * q * ((up ? 60 : 30) + slam * 330) + R());
      while (n-- > 0) {
        const s = R() < (up ? .72 : .5) ? lee : -lee, back = R() * R() * 1.5, wx = -fz * s, wz = fx * s, out = .10 + back * .33;
        const px = b.x + fx * (2.85 - back) + wx * out, pz = b.z + fz * (2.85 - back) + wz * out, big = R() < .16;
        born(px, waveH(px, pz, t) + .10 + R() * .12, pz, fx * v * (.55 + R() * .5) + wx * (.5 + R() * 1.5), .5 + R() * (1.1 + slam * 1.5), fz * v * (.55 + R() * .5) + wz * (.5 + R() * 1.5), .45 + R() * .6, big ? .45 + R() * .55 : .12 + R() * .30, big ? .5 : .95);
      }
      if (R() < dt * q * 9) { const s = R() < .5 ? 1 : -1; born(b.x - fx * 2.6 - fz * s * .4, .08, b.z - fz * 2.6 + fx * s * .4, fx * v * .2, .3 + R() * .5, fz * v * .2, .4, .16 + R() * .16, .5); }
    },
    step(dt) {
      for (let k = 0; k < N; k++) {
        const v = V[k]; if (v.l <= 0) { S[k * 3 + 1] = 0; P[k * 3 + 1] = -9; continue; }
        v.l -= dt; v.y -= 7.5 * dt; const d = 1 - dt * 1.4; v.x *= d; v.z *= d; P[k * 3] += v.x * dt; P[k * 3 + 1] += v.y * dt; P[k * 3 + 2] += v.z * dt;
        const a = Math.max(0, v.l / v.m); S[k * 3] = v.s * (1.5 - .5 * a); S[k * 3 + 1] = v.o * Math.min(1, a * 2.2); if (P[k * 3 + 1] < -.05) v.l = 0;
      }
      g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true;
    },
  };
}
