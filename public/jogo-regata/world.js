// A Ria de Aveiro ao largo da Costa Nova: céu, água, margens, ponte, farol, porto, moliceiros e balizas.
import * as THREE from 'three';
import { BANKS, SHORE_W, SHORE_E, MARK_W, MARK_L, LINE, rng } from './sim.js';
import { makeBoat, tube } from './boat.js';

export const SUN = new THREE.Vector3(-0.55, 0.55, 0.42).normalize();
const FOG = new THREE.Color(0xbdd3e2);

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
`;
const SKY = `
uniform vec3 uSun; uniform float uTime;
${NOISE}
vec3 sky(vec3 d, float clouds){
  float h=max(d.y,0.);
  vec3 c=mix(vec3(.74,.83,.90),vec3(.40,.62,.86),smoothstep(0.,.22,h));
  c=mix(c,vec3(.17,.38,.72),smoothstep(.2,.9,h));
  float s=max(dot(d,uSun),0.);
  c+=vec3(1.,.86,.62)*(pow(s,8.)*.16+pow(s,900.)*2.5);
  if(clouds>.5 && d.y>0.){
    vec2 p=d.xz/(d.y+.12)*1.6+vec2(uTime*.004,uTime*.002);
    float n=vn(p)*.55+vn(p*2.3)*.28+vn(p*5.1)*.17;
    c=mix(c,vec3(.97,.97,.98),smoothstep(.52,.82,n)*.75*smoothstep(0.,.12,d.y));
  }
  return c;
}`;

export const waveH = (x, z, t) => 0.045 * Math.sin(x * 0.9 + z * 0.55 + t * 2.1) + 0.035 * Math.sin(-x * 0.42 + z * 1.15 + t * 2.7) + 0.02 * Math.sin(x * 1.9 - z * 0.3 + t * 3.6);

function water(scene) {
  const u = {
    uSun: { value: SUN }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2(0, 1) }, uKn: { value: 12 },
    uPuffs: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    uBoats: { value: Array.from({ length: 9 }, () => new THREE.Vector4(1e5, 1e5, 0, 0)) },
    uCols: { value: Array.from({ length: 9 }, () => new THREE.Color()) },
    uFog: { value: FOG },
  };
  const banks = BANKS.map(([x, z, r, h]) => `q=length(p-vec2(${x.toFixed(1)},${z.toFixed(1)}))/${r.toFixed(1)}; if(q<1.4) d-=${h.toFixed(2)}*exp(-q*q*2.2);`).join('\n');
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `
      uniform float uTime; varying vec3 vW;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        float fade=1.-smoothstep(60.,130.,distance(w.xz,cameraPosition.xz));
        float t=uTime;
        w.y+=fade*(.045*sin(w.x*.9+w.z*.55+t*2.1)+.035*sin(-w.x*.42+w.z*1.15+t*2.7)+.02*sin(w.x*1.9-w.z*.3+t*3.6));
        vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      ${SKY}
      uniform vec2 uWind; uniform float uKn; uniform vec4 uPuffs[8]; uniform vec4 uBoats[9]; uniform vec3 uCols[9]; uniform vec3 uFog;
      varying vec3 vW;
      float depthAt(vec2 p){
        float d=min(4.2,min((p.x-(${SHORE_W.toFixed(1)}))*.085,(${SHORE_E.toFixed(1)}-p.x)*.07)); float q;
        ${banks}
        return max(.15,d);
      }
      void main(){
        vec2 p=vW.xz; float dist=length(cameraPosition-vW);
        float puff=0.;
        for(int i=0;i<8;i++){ float q=length(p-uPuffs[i].xy)/max(uPuffs[i].z,1.); if(q<1.) puff+=uPuffs[i].w*pow(1.-q*q,2.); }
        float chop=clamp(uKn/14.+puff*1.6,.25,1.8);
        // ondulação: várias ondas inclinadas que avançam com o vento
        vec2 w=uWind, s=vec2(-w.y,w.x);
        vec2 grad=vec2(0.); float amp=.075*chop, fr=.75;
        for(int i=0;i<6;i++){
          float a=float(i)*1.9; vec2 dir=normalize(w+s*sin(a)*.9);
          vec2 q=p*fr+vec2(vn(p*fr*.23+a),vn(p*fr*.23-a))*2.6;
          float ph=dot(q,dir)-uTime*sqrt(9.8*fr)*.9+a;
          float fade=1./(1.+dist*fr*.012);
          grad+=dir*cos(ph)*amp*fade*(.5+vn(q*.37)); amp*=.82; fr*=1.57;
        }
        float e=.35; vec2 rp=p*1.7-w*uTime*1.9;
        grad+=vec2(vn(rp+vec2(e,0.))-vn(rp-vec2(e,0.)),vn(rp+vec2(0.,e))-vn(rp-vec2(0.,e)))*.16*chop/(1.+dist*.025);
        vec3 n=normalize(vec3(-grad.x,1.,-grad.y));
        vec3 v=normalize(cameraPosition-vW);
        float fres=.03+.97*pow(1.-max(dot(n,v),0.),5.);
        vec3 r=reflect(-v,n); r.y=abs(r.y);
        vec3 refl=sky(r,0.);
        float d=depthAt(p);
        vec3 body=mix(vec3(.030,.135,.150),vec3(.020,.085,.125),smoothstep(1.5,4.,d));
        body=mix(vec3(.36,.33,.20),body,smoothstep(.25,1.9,d));
        body+=vec3(.0,.035,.03)*max(grad.x*-w.x+grad.y*-w.y,0.)*4.;
        vec3 c=mix(body,refl*.92,clamp(fres,0.,.85));
        c*=1.-clamp(puff,0.,.5)*.55;  c+=vec3(.04,.05,.05)*clamp(-puff,0.,.3);
        float spec=pow(max(dot(reflect(-v,n),uSun),0.),220.);
        c+=vec3(1.,.9,.7)*spec*1.4;
        // sombra e reflexo dos cascos
        for(int i=0;i<9;i++){
          vec2 rel=p-uBoats[i].xy; if(dot(rel,rel)>60.) continue;
          vec2 f=uBoats[i].zw; float al=dot(rel,f), sd=dot(rel,vec2(-f.y,f.x));
          float q=length(vec2(al/3.4,sd/1.5))+(grad.x+grad.y)*1.3;
          c=mix(c,uCols[i]*.45+body*.4,(1.-smoothstep(.7,1.35,q))*.6);
        }
        // espuma do vento forte
        float cap=smoothstep(.80,.93,vn(p*.35-w*uTime*.9)*.6+vn(p*1.3-w*uTime*2.)*.4)*smoothstep(14.,21.,uKn*(1.+puff));
        c=mix(c,vec3(.85,.9,.92),cap*.7);
        c=mix(c,uFog,1.-exp(-pow(dist/1150.,1.6)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // grelha mais densa junto à câmara
  const g = new THREE.PlaneGeometry(2, 2, 240, 240).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), k = v => Math.sign(v) * (Math.abs(v) * 90 + Math.pow(Math.abs(v), 4) * 2400);
    pos.setXYZ(i, k(x), 0, k(z));
  }
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
  return { mesh: m, u };
}

function skyDome(scene, u) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uSun: u.uSun, uTime: u.uTime },
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
    fragmentShader: `${SKY} varying vec3 vD; void main(){ gl_FragColor=vec4(sky(normalize(vD),1.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1; scene.add(m);
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

export function makeWorld(scene) {
  const r = rng(1234);
  const W = water(scene); skyDome(scene, W.u);
  scene.fog = new THREE.Fog(FOG, 250, 1900);
  const add = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const box = (x, y, z, sx, sy, sz, mat, parent) => { const m = add(boxG, mat, x, y + sy / 2, z, parent); m.scale.set(sx, sy, sz); return m; };
  const instanced = (geo, mat, list) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry, color], i) => { d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.y = ry || 0; d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (color !== undefined) m.setColorAt(i, new THREE.Color(color)); });
    scene.add(m); return m;
  };

  // ---- margens ----
  const stone = std(0x9a8f7e), sand = std(0xd9c596), grass = std(0x7c8a4a), road = std(0x55575a), white = std(0xf0ede4), roof = std(0xb4532f), green = std(0x3f5f37), trunk = std(0x6e5036);
  box(SHORE_W - 62, -1, -200, 120, 2.2, 900, sand);
  box(SHORE_W - 20, 1.19, -200, 14, 0.12, 900, road);
  box(SHORE_W - 8, 1.19, -200, 9, 0.16, 900, std(0xcabfa8));
  box(SHORE_E + 75, -1, -200, 140, 1.5, 900, sand);
  box(SHORE_E + 85, 0.4, -200, 120, 0.4, 900, grass);
  const rocks = [];
  for (let z = -640; z < 240; z += 1.7) for (let k = 0; k < 2; k++) {
    rocks.push([SHORE_W - 1.6 + r() * 1.5 - k * 1.3, 0.15 + k * 0.6, z + r(), 0.7 + r(), 0.5 + r() * 0.5, 0.8 + r(), r() * 3]);
    if (k === 0) rocks.push([SHORE_E + 3 + r() * 4, 0, z + r(), r() * 0.9, r() * 0.4, r(), r() * 3]);
  }
  instanced(new THREE.DodecahedronGeometry(1), stone, rocks);

  // ---- palheiros às riscas da Costa Nova ----
  const stripe = c => tex(128, 128, (g, w, h) => { g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = c; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
    g.fillStyle = '#f5f2ea'; for (const [x, y, a, b] of [[20, 70, 30, 58], [78, 70, 30, 34], [20, 18, 30, 28], [78, 18, 30, 28]]) { g.fillRect(x - 3, y - 3, a + 6, b + 6); g.fillStyle = '#2c3a48'; g.fillRect(x, y, a, b); g.fillStyle = '#f5f2ea'; } });
  const stripes = ['#c52f2a', '#2158a6', '#2f7d4a', '#e0a81e', '#7a2430', '#1c86a0'].map(c => std(0xffffff, { map: stripe(c) }));
  const gable = new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  for (let z = -520, i = 0; z < 210; i++) {
    const w = 6 + r() * 4, h = 5 + r() * 2.2, x = SHORE_W - 36 - r() * 3;
    box(x, 1.1, z + w / 2, 8, h, w, stripes[i % stripes.length]);
    const g = add(gable, roof, x, 1.1 + h + 1.05, z + w / 2); g.scale.set(8.6, 2.1, w * 0.62); g.rotation.y = 0;
    z += w + 0.8 + (r() < 0.12 ? 9 : 0);
  }
  // prédios atrás
  const flats = tex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d6f7f'; for (let x = 8; x < w; x += 24) for (let y = 10; y < h; y += 24) g.fillRect(x, y, 13, 12); });
  for (let z = -470; z < 200; z += 34 + r() * 40) box(SHORE_W - 62 - r() * 25, 1, z, 12, 9 + r() * 9, 16 + r() * 12, std([0xf1e6cf, 0xeed9a5, 0xf4f2ee, 0xd9a58a][Math.floor(r() * 4)], { map: flats }));
  // candeeiros, carros, palmeiras e araucárias
  const poles = [], lamps = [], cars = [], palms = [], fronds = [], cones = [], stems = [];
  for (let z = -420; z < 200; z += 19) { poles.push([SHORE_W - 11.5, 4.4, z, 0.09, 6.4, 0.09]); lamps.push([SHORE_W - 11.2, 7.6, z, 0.7, 0.18, 0.35]); }
  for (let z = -430; z < 210; z += 6) if (r() < 0.55) cars.push([SHORE_W - 24, 1.9, z, 1.8, 1.2, 4.1, 0, [0xd8dde0, 0x222428, 0x9a1c1c, 0x1d3c78, 0xf2f2f2, 0x6d7276][Math.floor(r() * 6)]]);
  for (let z = -400; z < 200; z += 26 + r() * 22) {
    const x = SHORE_W - 8 - r() * 3, h = 4 + r() * 2.5;
    stems.push([x, 1.2 + h / 2, z, 0.22, h, 0.22]);
    for (let k = 0; k < 7; k++) fronds.push([x + Math.cos(k * 0.9) * 1.1, 1.2 + h - 0.1, z + Math.sin(k * 0.9) * 1.1, 2.5, 0.12, 0.55, -k * 0.9]);
  }
  for (let i = 0; i < 9; i++) {
    const x = SHORE_W - 48 - r() * 30, z = -330 + r() * 480, h = 13 + r() * 7;
    stems.push([x, 1 + h / 2, z, 0.3, h, 0.3]);
    for (let k = 0; k < 9; k++) { const s = (1 - k / 10) * 3.6; cones.push([x, 3.4 + k * (h - 2.4) / 9, z, s, 0.9, s]); }
  }
  instanced(boxG, std(0x777d82), poles); instanced(boxG, std(0xdfe3e6), lamps); instanced(boxG, std(0xffffff, { roughness: 0.3, metalness: 0.3 }), cars);
  instanced(new THREE.CylinderGeometry(1, 1.2, 1, 7), trunk, stems); instanced(boxG, green, fronds); instanced(new THREE.ConeGeometry(1, 1, 8), std(0x2c4a33), cones);
  // margem leste: Gafanha, pinhal e sapal
  const houses = [], roofs = [], pines = [], pineT = [], reeds = [];
  for (let z = -520; z < 220; z += 11 + r() * 16) { const x = SHORE_E + 42 + r() * 45, h = 3 + r() * 2.5, w = 6 + r() * 5, d = 6 + r() * 4; houses.push([x, 0.8 + h / 2, z, d, h, w, 0, r() < 0.8 ? 0xf2efe6 : 0xe7c9a0]); roofs.push([x, 0.8 + h + 0.9, z, d * 0.78, 1.8, w * 0.75, Math.PI / 4]); }
  for (let i = 0; i < 340; i++) { const x = SHORE_E + 28 + r() * 130, z = -640 + r() * 900, s = 1.6 + r() * 2.2; pines.push([x, 1 + s * 1.6, z, s, s * 0.9, s]); pineT.push([x, 1 + s * 0.5, z, 0.2, s * 1.3, 0.2]); }
  for (let i = 0; i < 1500; i++) { const e = r() < 0.6; reeds.push([e ? SHORE_E + 2 + r() * 20 : SHORE_W - 120 + r() * 30, e ? 0.6 : 1.4, -640 + r() * 880, 0.35 + r() * 0.5, 0.5 + r() * 0.9, 0.35 + r() * 0.5, r() * 3]); }
  instanced(boxG, std(0xffffff), houses); instanced(new THREE.ConeGeometry(0.75, 1, 4), roof, roofs);
  instanced(new THREE.IcosahedronGeometry(1, 1), std(0x40603a), pines); instanced(new THREE.CylinderGeometry(1, 1, 1, 5), trunk, pineT);
  instanced(new THREE.ConeGeometry(1, 1, 5), std(0x9a9a55), reeds);

  // ---- Ponte da Barra ----
  const conc = std(0xc4c6c2), rail = std(0x2e5b8c), BZ = -455;
  box(10, 13.2, BZ, 640, 2.6, 13, conc); box(10, 12.6, BZ, 640, 0.7, 9, std(0xa9aca9));
  for (const x of [-250, -175, -88, 40, 128, 215, 285]) { box(x, -1, BZ, 6, 13.6, 8, conc); box(x, 10.8, BZ, 17, 1.9, 9, conc); box(x, -0.5, BZ, 10, 1.6, 12, stone); }
  for (const s of [-6.2, 6.2]) { box(10, 17.2, BZ + s, 640, 0.18, 0.18, rail); const p = []; for (let x = -305; x < 328; x += 3.2) p.push([x, 16.5, BZ + s, 0.14, 1.4, 0.14]); instanced(boxG, rail, p); }
  const lp = []; for (let x = -280; x < 320; x += 46) lp.push([x, 20.5, BZ - 5, 0.3, 9.5, 0.3]); instanced(boxG, conc, lp);

  // ---- Farol da Barra: 62 m, às riscas vermelhas e brancas ----
  const FX = -300, FZ = -640;
  const red = std(0xb3261e), lh = std(0xf2f0ea);
  box(FX, -1, FZ, 70, 3, 60, sand);
  for (let i = 0; i < 9; i++) { const a = 5 - i * 0.24, b = 5 - (i + 1) * 0.24; add(new THREE.CylinderGeometry(b, a, 5.8, 20), i % 2 ? lh : red, FX, 2 + 5.8 * i + 2.9, FZ); }
  add(new THREE.CylinderGeometry(3.9, 3.9, 0.7, 20), std(0x333638), FX, 54.6, FZ);
  add(new THREE.CylinderGeometry(2.2, 2.2, 4, 14), std(0x9fd6e8, { roughness: 0.15, metalness: 0.6 }), FX, 56.9, FZ);
  add(new THREE.ConeGeometry(2.8, 3, 16), red, FX, 60.4, FZ);
  box(FX + 18, 2, FZ + 4, 18, 6, 14, white); box(FX - 20, 2, FZ - 8, 14, 5, 20, white);

  // ---- Porto de Aveiro: gruas, contentores, silos e um navio ----
  const craneB = std(0x2d78b5), craneW = std(0xd9dde0), yellow = std(0xe2a51c);
  const beamBetween = (a, b, t, mat) => { const d = b.clone().sub(a); const m = add(boxG, mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.scale.set(t, d.length(), t); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  box(190, -1, -700, 330, 3.4, 190, std(0x8f8a80));
  for (const [x, z, mat, dir] of [[60, -640, craneB, 1], [200, -625, craneW, -1], [300, -660, craneB, -1]]) {
    for (const sx of [-6, 6]) for (const sz of [-5, 5]) beamBetween(V(x + sx, 2, z + sz), V(x + sx * 0.5, 17, z + sz * 0.5), 1.1, mat);
    box(x, 16.5, z, 9, 4, 8, mat); beamBetween(V(x, 20, z), V(x, 34, z), 2.6, mat);
    beamBetween(V(x, 26, z), V(x + dir * 30, 55, z), 1.3, mat); beamBetween(V(x, 34, z), V(x + dir * 30, 55, z), 0.35, mat);
    beamBetween(V(x + dir * 30, 55, z), V(x + dir * 30, 34, z), 0.18, craneW); box(x + dir * 30, 32, z, 3, 2, 3, yellow); box(x - dir * 6, 26, z, 8, 4, 5, craneW);
  }
  for (let i = 0; i < 70; i++) box(90 + Math.floor(r() * 14) * 9, 2.4 + Math.floor(r() * 3) * 2.6, -665 - Math.floor(r() * 3) * 6, 8, 2.5, 3, std([0x9c2f24, 0x1f4f8a, 0x2e6b46, 0xc9771d, 0x70767c][Math.floor(r() * 5)]));
  for (const x of [130, 165, 250]) { add(new THREE.CylinderGeometry(11, 11, 10, 24), white, x, 7, -740); add(new THREE.SphereGeometry(11, 24, 10, 0, 7, 0, Math.PI / 2), white, x, 12, -740).scale.y = 0.55; }
  box(-40, -0.5, -610, 86, 6, 14, std(0x8c2a20)); box(-70, 5.5, -610, 16, 11, 11, white); box(-20, 5.5, -610, 40, 2, 9, std(0x55585c)); box(-72, 16, -610, 4, 5, 4, red);
  // margem sul, ao longe
  box(0, -1.2, 640, 900, 2.6, 120, sand);
  const far = []; for (let i = 0; i < 260; i++) far.push([-440 + r() * 880, 4, 600 + r() * 70, 3 + r() * 4, 3 + r() * 4, 3 + r() * 4]);
  instanced(new THREE.IcosahedronGeometry(1, 0), std(0x4f6846), far);

  // ---- moliceiros fundeados ----
  for (const [x, z, ry, c] of [[SHORE_W + 9, -96, 0.1, 0x0f6b4c], [SHORE_W + 8, -74, -0.12, 0x9c2420], [SHORE_E - 12, -20, 3.1, 0x1b4f8f], [SHORE_E - 11, -250, 2.9, 0x171a1c], [SHORE_W + 9, 70, 0.05, 0x1b4f8f]]) moliceiro(scene, x, z, ry, c);

  // ---- balizas e sinalização ----
  const marks = new THREE.Group(); scene.add(marks);
  const buoy = (x, z, color, h = 1.8, rad = 0.55, label) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); marks.add(g);
    const m = std(color, { roughness: 0.45 });
    add(new THREE.CylinderGeometry(rad * 0.82, rad, h, 20), m, 0, h / 2 - 0.15, 0, g);
    add(new THREE.SphereGeometry(rad * 0.82, 20, 10, 0, 7, 0, Math.PI / 2), m, 0, h - 0.15, 0, g);
    if (label) add(new THREE.CylinderGeometry(rad * 0.93, rad * 0.93, h * 0.2, 20, 1, true), std(0xffffff), 0, h * 0.5, 0, g);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  };
  const bW = buoy(MARK_W.x, MARK_W.z, 0xff6a13, 2.5, 0.8, true), bL = buoy(MARK_L.x, MARK_L.z, 0xf5c400, 2.0, 0.7, true);
  const pin = buoy(LINE.b.x, LINE.b.z, 0xff6a13, 1.2, 0.55);
  add(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), std(0x222222), 0, 2.2, 0, pin); add(new THREE.PlaneGeometry(0.8, 0.5), std(0xff6a13, { side: THREE.DoubleSide }), 0.4, 3.1, 0, pin);
  // barco da comissão de regata
  const cr = new THREE.Group(); cr.position.set(LINE.a.x + 1, 0, LINE.a.z); marks.add(cr);
  const hullShape = new THREE.Shape(); [[-1.1, 2.6], [1.1, 2.6], [1.25, 0], [0.9, -1.8], [0, -3.1], [-0.9, -1.8], [-1.25, 0]].forEach(([x, y], i) => i ? hullShape.lineTo(x, y) : hullShape.moveTo(x, y));
  add(new THREE.ExtrudeGeometry(hullShape, { depth: 0.85, bevelEnabled: false }).rotateX(Math.PI / 2), std(0xf4f4f2, { roughness: 0.4 }), 0, 0.7, 0, cr);
  box(0, 0.7, 0.3, 1.5, 1.1, 1.6, white, cr); box(0, 1.25, 0.3, 1.52, 0.35, 1.62, std(0x26333f), cr);
  add(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 6), std(0x333333), 0, 3.3, 0.9, cr);
  const flagM = std(0xff6a13, { side: THREE.DoubleSide }); add(new THREE.PlaneGeometry(0.9, 0.55), flagM, -0.47, 4.55, 0.9, cr);
  const classFlag = add(new THREE.PlaneGeometry(0.9, 0.55), std(0x2158a6, { side: THREE.DoubleSide }), -0.47, 3.9, 0.9, cr);
  cr.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // bóias do canal (verde a estibordo de quem entra)
  for (const [x, z] of [[62, -40], [70, -250], [66, -365]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const gm = std(0x12934a), wm = std(0xf0f0ea);
    for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.22, 0.22, 0.65, 12), i % 2 ? wm : gm, 0, 0.3 + i * 0.65, 0, g);
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 6, 1, true), std(0x12934a, { side: THREE.DoubleSide }), 0, 3.2, 0, g); add(new THREE.ConeGeometry(0.55, 0.8, 12), gm, 0, 4.1, 0, g);
  }
  return { water: W, marks: { W: bW, L: bL, pin, cr }, classFlag };
}

function moliceiro(scene, x, z, ry, color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const N = 26, pos = [], col = [], idx = [], L = 14, cBody = new THREE.Color(color), cTrim = new THREE.Color(0xf2d16b), cDark = new THREE.Color(0x14110f);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1) * 2 - 1, w = 1.15 * Math.max(0.05, 1 - Math.pow(Math.abs(u), 2.4)), e = Math.pow(Math.abs(u), 5);
    const top = 0.55 + e * (u > 0 ? 2.1 : 1.1), bot = -0.15 + e * (u > 0 ? 1.6 : 0.9);
    for (const [s, y, c] of [[-1, top, cTrim], [-1, top - 0.18, cBody], [-0.72, bot, cDark], [0.72, bot, cDark], [1, top - 0.18, cBody], [1, top, cTrim]]) { pos.push(s * w, y, u * L / 2); col.push(c.r, c.g, c.b); }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j; idx.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })));
  tube([new THREE.Vector3(0, 0.1, 0.6), new THREE.Vector3(0, 6.5, 0.6)], 0.07, new THREE.MeshStandardMaterial({ color: 0x8a5a2e }), g);
}

// ---- esteiras e salpicos ----
export function makeWakes(scene, n) {
  const LEN = 70;
  const t = tex(64, 256, (g, w, h) => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { const x = r() * w, edge = Math.abs(x / w - 0.5) * 2; g.fillStyle = `rgba(255,255,255,${(0.1 + r() * 0.5) * (0.35 + edge * 0.65) * (1 - edge ** 6)})`; g.beginPath(); g.arc(x, r() * h, 0.6 + r() * 2.4, 0, 7); g.fill(); } });
  const wakes = Array.from({ length: n }, () => {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(LEN * 6), col = new Float32Array(LEN * 8), uv = new Float32Array(LEN * 4), idx = [];
    for (let i = 0; i < LEN - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
    return { geo, pts: [], acc: 0 };
  });
  const SP = 500, sp = new Float32Array(SP * 3), vel = Array.from({ length: SP }, () => [0, 0, 0, 0]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const dot = tex(32, 32, g => { const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const spray = new THREE.Points(sg, new THREE.PointsMaterial({ map: dot, size: 0.2, transparent: true, depthWrite: false, opacity: 0.85 })); spray.frustumCulled = false; spray.renderOrder = 4; scene.add(spray);
  let next = 0;
  return {
    reset() { wakes.forEach(w => { w.pts.length = 0; }); vel.forEach(v => (v[3] = 0)); sp.fill(-9); },
    update(boats, dt, time) {
      boats.forEach((b, i) => {
        const w = wakes[i]; if (!w) return;
        const fx = Math.sin(b.psi), fz = -Math.cos(b.psi);
        w.acc += dt; w.pts.forEach(p => (p.age += dt));
        const head = { x: b.x - fx * 2.6, z: b.z - fz * 2.6, sx: -fz, sz: fx, v: Math.min(1, b.speed / 2.6), age: 0 };
        if (w.acc > 0.12 || !w.pts.length) { w.acc = 0; w.pts.unshift(head); if (w.pts.length > LEN) w.pts.pop(); } else w.pts[0] = head;
        const pos = w.geo.attributes.position.array, col = w.geo.attributes.color.array, uv = w.geo.attributes.uv.array;
        for (let k = 0; k < LEN; k++) {
          const p = w.pts[Math.min(k, w.pts.length - 1)], wd = 0.55 + p.age * 0.42, al = k < w.pts.length ? p.v * Math.max(0, 1 - p.age / 7.5) * 0.9 : 0;
          for (const [s, j] of [[-1, 0], [1, 1]]) {
            const x = p.x + p.sx * wd * s, z = p.z + p.sz * wd * s;
            pos.set([x, 0.085, z], k * 6 + j * 3); col.set([1, 1, 1, al], k * 8 + j * 4); uv.set([j, k * 0.11 - time * 0.02], k * 4 + j * 2);
          }
        }
        for (const a of ['position', 'color', 'uv']) w.geo.attributes[a].needsUpdate = true;
        // salpicos à proa
        const rate = Math.max(0, b.speed - 1.7) * (Math.abs(b.twa) < 1.6 ? 40 : 18) * dt;
        for (let q = Math.floor(rate + Math.random()); q > 0; q--) {
          const side = Math.random() < 0.5 ? -1 : 1, k = next = (next + 1) % SP;
          sp.set([b.x + fx * 2.4 - fz * side * 0.45, 0.15, b.z + fz * 2.4 + fx * side * 0.45], k * 3);
          vel[k] = [fx * b.speed * 0.6 - fz * side * (0.5 + Math.random()), 0.7 + Math.random() * 1.5, fz * b.speed * 0.6 + fx * side * (0.5 + Math.random()), 0.8];
        }
      });
      for (let k = 0; k < SP; k++) {
        const v = vel[k]; if (v[3] <= 0) { sp[k * 3 + 1] = -9; continue; }
        v[3] -= dt; v[1] -= 6 * dt; sp[k * 3] += v[0] * dt; sp[k * 3 + 1] += v[1] * dt; sp[k * 3 + 2] += v[2] * dt; if (sp[k * 3 + 1] < 0) v[3] = 0;
      }
      sg.attributes.position.needsUpdate = true;
    },
  };
}
