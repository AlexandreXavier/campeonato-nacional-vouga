// A Ria de Aveiro ao largo da Costa Nova: céu, água, margens, ponte, farol, porto, moliceiros e balizas.
import * as THREE from 'three';
import { BANKS, SHORE_W, SHORE_E, MARK_W, MARK_L, LINE, rng } from './sim.js';
import { tube } from './boat.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

// ---------- texturas desenhadas ----------
const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const groundTex = (base, dark, light, seed) => { const t = tex(512, 512, (g, w, h) => { const r = rand(seed * 91); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.05 + r() * 0.16; g.fillStyle = r() < 0.5 ? dark : light; const q = 2 + r() * r() * 46, x = r() * w, y = r() * h; for (const ox of [0, -w]) for (const oy of [0, -h]) { g.beginPath(); g.ellipse(x + ox, y + oy, q, q * (0.4 + r() * 0.6), 0.4, 0, 7); g.fill(); } } g.globalAlpha = 1; }); return t; };
const tileTex = () => tex(256, 256, (g, w, h) => { const r = rand(5); g.fillStyle = '#e8d9cf'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 12) { const v = 175 + r() * 80; g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.9})`; g.fillRect(x, y, 11, 15); g.fillStyle = 'rgba(40,15,5,.30)'; g.fillRect(x, y + 13, 12, 3); g.fillRect(x + 10, y, 2, 16); } });
function facade(kind, color, seed) { // frente de casa: v = 0 no chão, 0,70 no beirado, 1 na cumeeira
  return tex(512, 512, (g, w, h) => {
    const r = rand(seed * 37), wall = kind === 's' ? '#efece3' : color, Y = v => (1 - v) * h;
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    if (kind === 's') { g.fillStyle = color; for (let x = 0; x < w; x += 36) g.fillRect(x + 4, 0, 18, h); }
    for (let i = 0; i < 240; i++) { g.fillStyle = r() < 0.6 ? 'rgba(70,60,45,.035)' : 'rgba(255,255,255,.05)'; const x = r() * w; g.fillRect(x, r() * h, 2 + r() * 12, 40 + r() * 190); }
    const win = (x, v, a, b) => { const y = Y(v) - b; g.fillStyle = '#f6f4ee'; g.fillRect(x - 8, y - 8, a + 16, b + 16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 8, y + b + 8, a + 16, 5); const q = g.createLinearGradient(0, y, 0, y + b); q.addColorStop(0, '#55697a'); q.addColorStop(1, '#1e2831'); g.fillStyle = q; g.fillRect(x, y, a, b); g.fillStyle = '#f6f4ee'; g.fillRect(x + a / 2 - 2, y, 4, b); g.fillRect(x, y + b * 0.4, a, 3); };
    win(56, 0.09, 74, 104); win(382, 0.09, 74, 104); win(60, 0.42, 66, 92); win(386, 0.42, 66, 92);
    g.fillStyle = '#f6f4ee'; g.fillRect(206, Y(0.27), 100, h); g.fillStyle = kind === 's' ? color : ['#4a5a4a', '#5b3f2e', '#31506e'][seed % 3]; g.fillRect(216, Y(0.255), 80, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(254, Y(0.255), 4, h);
    win(216, 0.40, 80, 104); win(236, 0.77, 40, 46);
    g.fillStyle = 'rgba(0,0,0,.30)'; g.fillRect(130, Y(0.375), 252, 12); g.fillStyle = '#f4f1e8'; g.fillRect(130, Y(0.395), 252, 11); for (let x = 134; x < 380; x += 11) g.fillRect(x, Y(0.455), 4, 34); g.fillRect(130, Y(0.462), 252, 6);
    const e = g.createLinearGradient(0, Y(0.70), 0, Y(0.62)); e.addColorStop(0, 'rgba(0,0,0,.34)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, Y(0.70), w, 42);
    const f = g.createLinearGradient(0, Y(0.06), 0, h); f.addColorStop(0, 'rgba(60,55,45,0)'); f.addColorStop(1, 'rgba(60,55,45,.45)'); g.fillStyle = f; g.fillRect(0, Y(0.06), w, h);
  });
}
let flats; const flatsTex = () => flats ||= tex(256, 256, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 50, 0, 170); q.addColorStop(0, '#5b6d7b'); q.addColorStop(1, '#27323c'); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(20, 30, 216, 16); g.fillStyle = q; g.fillRect(28, 46, 92, 130); g.fillRect(156, 56, 60, 88); g.fillStyle = '#fff'; g.fillRect(72, 46, 5, 130); g.fillRect(184, 56, 4, 88); g.fillStyle = '#e9e6dc'; g.fillRect(14, 168, 124, 46); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(14, 214, 124, 8); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 250, w, 6); });
const leafTex = () => tex(256, 256, (g, w) => { const r = rand(12); for (let i = 0; i < 520; i++) { const a = r() * 7, d = Math.pow(r(), 0.62) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = 0.55 + r() * 0.45 - (y / w) * 0.22, q = 5 + r() * 9; g.fillStyle = `rgb(${215 * v + 25},${225 * v + 25},${190 * v + 20})`; g.save(); g.translate(x, y); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, q, q * 0.46, 0, 0, 7); g.fill(); g.restore(); } });
const palmTex = () => tex(256, 64, (g, w, h) => { g.strokeStyle = '#dfe2b8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); const r = rand(3); for (let x = 6; x < w - 4; x += 5) { const L = 30 * Math.sin(Math.min(1, x / 60) * 1.4) * (1 - Math.pow(x / w, 4)); for (const s of [-1, 1]) { const v = 170 + r() * 70; g.strokeStyle = `rgb(${v},${v},${v * 0.72})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 14, h / 2 + s * L); g.stroke(); } } });

// ---------- geometrias ----------
const geoFrom = (pos, nor, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; };
function houseGeo() { // 1 x 1 de planta, 1 até ao beirado, cumeeira em 1,42 ao longo de x
  const A = 1.42, p = [], uv = [], ix = []; const poly = (pts, uvs) => { const o = p.length / 3; pts.forEach(q => p.push(...q)); uvs.forEach(q => uv.push(...q)); for (let i = 1; i < pts.length - 1; i++) ix.push(o, o + i, o + i + 1); };
  for (const s of [1, -1]) poly([[s / 2, 0, s / 2], [s / 2, 0, -s / 2], [s / 2, 1, -s / 2], [s / 2, A, 0], [s / 2, 1, s / 2]], [[0, 0], [1, 0], [1, 1 / A], [0.5, 1], [0, 1 / A]]);
  for (const s of [1, -1]) poly([[-s / 2, 0, s / 2], [s / 2, 0, s / 2], [s / 2, 1, s / 2], [-s / 2, 1, s / 2]], [[0, 0], [1, 0], [1, 0.69], [0, 0.69]]);
  const walls = geoFrom(p, null, uv, ix); const q = [], u2 = [], i2 = [], X = 0.545, Z = 0.575, y0 = 1 - 0.42 * 0.15;
  for (const s of [1, -1]) for (const dy of [0.035]) { const o = q.length / 3; q.push(-X, y0 + dy, s * Z, X, y0 + dy, s * Z, X, A + dy, 0, -X, A + dy, 0); u2.push(0, 0, 4, 0, 4, 3, 0, 3); (s > 0) === (dy > 0) ? i2.push(o, o + 1, o + 2, o, o + 2, o + 3) : i2.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  return { walls, roof: geoFrom(q, null, u2, i2) };
}
function cards(list) { // cartões [centro, tamanho, normal da luz, orientação]
  const p = [], n = [], u = [], x = [], q = new THREE.Quaternion(), v = new THREE.Vector3(); list.forEach(([c, s, nn, e, sy = 1], i) => { q.setFromEuler(e); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { v.set(a * s, b * s * sy, 0).applyQuaternion(q).add(c); p.push(v.x, v.y, v.z); n.push(nn.x, nn.y, nn.z); u.push((a + 1) / 2, (b + 1) / 2); }); const o = i * 4; x.push(o, o + 1, o + 2, o, o + 2, o + 3); }); return geoFrom(p, n, u, x);
}
function crownGeo(seed, flat, n = 22) { const r = rand(seed * 131 + 7), l = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, h = -0.8 + 1.75 * (i + 0.5) / n, w = Math.sqrt(Math.max(0, 1 - h * h * 0.8)) * (0.45 + r() * 0.4), c = new THREE.Vector3(Math.cos(a) * w, h * 0.72 * flat, Math.sin(a) * w), nn = c.clone().setY(c.y + 0.35).normalize(); l.push([c, 0.42 + r() * 0.2, nn, new THREE.Euler((r() - 0.5) * 1.1, r() * 6.28, (r() - 0.5) * 1.2)]); } return cards(l); }
function araucaria() { const l = [], r = rand(9); for (let k = 0; k < 11; k++) { const y = 0.16 + k * 0.078, s = 1 - k / 11.5; for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.5 + r() * 0.3; l.push([new THREE.Vector3(Math.cos(a) * s * 0.55, y, Math.sin(a) * s * 0.55), s * 0.5, new THREE.Vector3(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6), new THREE.Euler(0, -a, 0), 0.055 / Math.max(0.2, s)]); } } return cards(l); }
function palmGeo() { const p = [], u = [], x = [], r = rand(21); for (let i = 0; i < 17; i++) { const a = i * 2.399, up = 0.9 - i * 0.075, N = 6; for (let k = 0; k <= N; k++) { const t = k / N, d = t * 1.15, y = up * d - d * d * 0.85, w = 0.16; for (const s of [-1, 1]) { p.push(Math.cos(a) * d - Math.sin(a) * s * w, y - Math.abs(s) * 0.04, Math.sin(a) * d + Math.cos(a) * s * w); u.push(t, s > 0 ? 1 : 0); } if (k < N) { const o = p.length / 3 - 2; x.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } r(); } return geoFrom(p, null, u, x); }

// Nada na paisagem se mexe, a não ser as balizas: junta tudo o que tem o mesmo material numa só malha (menos trabalho por imagem)
function joinStill(scene, marks) {
  scene.updateMatrixWorld(true); const by = new Map(), kept = [];
  const visit = o => { if (o === marks) return; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.children.length && !o.material.transparent && !o.material.isShaderMaterial) { const k = `${o.material.uuid}${o.castShadow}${o.receiveShadow}${Object.keys(o.geometry.attributes).sort()}`; (by.get(k) ?? by.set(k, []).get(k)).push(o); } else kept.push(o); o.children.forEach(visit); };
  scene.children.forEach(visit);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const list of by.values()) {
    if (list.length < 2) { kept.push(list[0]); continue; }
    const names = Object.keys(list[0].geometry.attributes), out = Object.fromEntries(names.map(n => [n, []])), idx = []; let base = 0;
    for (const m of list) {
      const g = m.geometry, P = g.attributes.position, flip = m.matrixWorld.determinant() < 0; nm.getNormalMatrix(m.matrixWorld);
      for (const n of names) { const a = g.attributes[n]; for (let i = 0; i < a.count; i++) { if (n === 'position') { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); out[n].push(v.x, v.y, v.z); } else if (n === 'normal') { v.fromBufferAttribute(a, i).applyMatrix3(nm).normalize(); out[n].push(v.x, v.y, v.z); } else for (let c = 0; c < a.itemSize; c++) out[n].push(a.getComponent(i, c)); } }
      const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) idx.push(I[i] + base, I[i + (flip ? 2 : 1)] + base, I[i + (flip ? 1 : 2)] + base);
      base += P.count; m.removeFromParent();
    }
    const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, new THREE.Float32BufferAttribute(out[n], list[0].geometry.attributes[n].itemSize)); g.setIndex(idx);
    const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder; m.matrixAutoUpdate = false; scene.add(m);
  }
  for (const o of kept) if (o.parent) { o.updateMatrix(); o.matrixAutoUpdate = false; }
}

export function makeWorld(scene) {
  const r = rng(1234);
  scene.fog = new THREE.FogExp2(0xffffff, 0.0008); scene.fog.color.setRGB(0.40, 0.52, 0.61);
  const add = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const box = (x, y, z, sx, sy, sz, mat, parent) => { const m = add(boxG, mat, x, y + sy / 2, z, parent); m.scale.set(sx, sy, sz); return m; };
  const instanced = (geo, mat, list) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry, color], i) => { d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.y = ry || 0; d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (color !== undefined) m.setColorAt(i, new THREE.Color(color)); });
    scene.add(m); return m;
  };

  // ---- margens ----
  const stone = std(0x8d8475), white = std(0xeceae2), roof = std(0xffffff, { map: tileTex(), roughness: 0.9, side: THREE.DoubleSide }), trunk = std(0x5d4936), sand = std(0xffffff, { map: groundTex('#c9b489', '#a58f66', '#e0cfa6', 3) }), grass = std(0xffffff, { map: groundTex('#7d8148', '#5b6636', '#a39a5c', 5) });
  // faixa de terreno: perfil [x, y] esticado ao longo de z, com relevo miúdo
  const strip = (prof, mat, z0 = -900, z1 = 420, u = 14) => {
    const nz = 150, pos = [], uv = [], idx = [], n = prof.length;
    for (let i = 0; i <= nz; i++) { const z = z0 + (z1 - z0) * i / nz; prof.forEach(([x, y, w = 0]) => { pos.push(x + (r() - 0.5) * w * 3, y + (r() - 0.5) * w, z); uv.push(x / u, z / u); }); }
    for (let i = 0; i < nz; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return add(g, mat, 0, 0, 0);
  };
  const W0 = SHORE_W, E0 = SHORE_E;
  strip([[W0 - 520, 2.5], [W0 - 260, 6, 5], [W0 - 150, 3.4, 2], [W0 - 90, 1.3], [W0 - 28, 1.2]], sand);
  strip([[W0 - 28, 1.22], [W0 - 13, 1.24]], std(0x54565a), -900, 420); strip([[W0 - 13, 1.36], [W0 - 1.7, 1.34], [W0 - 1.6, 1.0]], std(0xffffff, { map: groundTex('#b9ad98', '#a39884', '#cbbfa9', 8) }), -900, 420, 5);
  strip([[W0 - 1.6, 1.3], [W0 - 0.7, 0.2, 0.2], [W0 + 1.8, -0.9]], stone);
  strip([[E0 - 3, -0.7], [E0 + 1.5, 0.05, 0.12], [E0 + 7, 0.55, 0.2], [E0 + 16, 0.95, 0.3]], sand); strip([[E0 + 15, 0.9, 0.2], [E0 + 40, 1.3, 0.4], [E0 + 160, 1.9, 0.8], [E0 + 520, 3, 1]], grass);
  const rocks = [];
  for (let z = -640; z < 240; z += 1.5) for (let k = 0; k < 2; k++) rocks.push([W0 - 1.1 + r() * 1.4 - k * 0.9, 0.1 + k * 0.55, z + r(), 0.45 + r() * 0.7, 0.35 + r() * 0.45, 0.5 + r() * 0.8, r() * 3, [0x8d8475, 0x7a7264, 0xa0978a, 0x5f5a50][Math.floor(r() * 4)]]);
  instanced(new THREE.DodecahedronGeometry(1), std(0xffffff), rocks);

  // ---- casario da Costa Nova: palheiros às riscas e casas caiadas ----
  const styles = [['s', '#b23a34'], ['s', '#2f5f9e'], ['s', '#3b7a50'], ['s', '#cf9f36'], ['s', '#77323a'], ['s', '#2d7f95'], ['p', '#efeadd'], ['p', '#ece4cf'], ['p', '#e6d3a4'], ['p', '#d9a68b'], ['p', '#f1efe9']];
  const facades = styles.map(([k, c], i) => std(0xffffff, { map: facade(k, c, i + 3), roughness: 0.8 })), lots = styles.map(() => []), lids = [], chim = [];
  const house = (x, z, w, h, d, st, face) => { const t = 0.86 + r() * 0.14; const a = face < 0 ? Math.PI : 0; lots[st].push([x, 0, z, d, h, w, a, new THREE.Color(t, t, t * 0.98)]); lids.push([x, 0, z, d, h, w, a, [0xb4644a, 0xa2523a, 0xc07a56, 0x9b5a45][Math.floor(r() * 4)]]); if (r() < 0.5) chim.push([x - d * 0.2, h * 1.36, z + w * 0.22, 0.6, h * 0.34, 0.6, 0, 0xe9e4d8]); };
  for (let row = 0; row < 3; row++) for (let z = -560 + row * 3; z < 330;) {
    const w = 5.2 + r() * 3.6, two = r() < 0.72, h = (two ? 5.6 : 3.4) + r() * 1.2 + row * 0.8, striped = r() < (row ? 0.18 : 0.62);
    house(W0 - 34 - row * 17 - r() * 2.5, z + w / 2, w, h, 9 + r() * 3, striped ? Math.floor(r() * 6) : 6 + Math.floor(r() * 5), 1);
    z += w + (r() < 0.6 ? 0.25 : 1.6) + (r() < 0.09 ? 8 : 0) + row * r() * 8;
  }
  for (let z = -640; z < 330; z += 9 + r() * 24) house(E0 + 44 + r() * 60, z, 7 + r() * 6, 3.2 + r() * 2.8, 8 + r() * 5, 6 + Math.floor(r() * 5), -1);
  const HG = houseGeo(); lots.forEach((l, i) => l.length && instanced(HG.walls, facades[i], l).position.set(0, 1.15, 0)); instanced(HG.roof, roof, lids).position.set(0, 1.15, 0); instanced(boxG, std(0xffffff), chim);
  // prédios
  for (let z = -520; z < 300; z += 30 + r() * 44) {
    const w = 15 + r() * 14, h = 10 + Math.floor(r() * 4) * 3, x = W0 - 88 - r() * 26, c = [0xece2c8, 0xe3cd98, 0xf0eee8, 0xcfa58c, 0xdcd9d2][Math.floor(r() * 5)];
    const m = std(c, { map: flatsTex() }); m.map = m.map.clone(); m.map.repeat.set(Math.round(w / 6), Math.round(h / 3)); m.map.needsUpdate = true;
    box(x, 1, z, 12, h, w, [m, m, std(0xb9b2a6), stone, m, m]); box(x - 1, 1 + h, z + w * 0.1, 4, 2.2, 4, white); box(x, 1 + h, z, 12.4, 0.35, w + 0.4, std(0xd8d4ca));
  }
  // ---- rua: candeeiros, carros, gente a ver a regata ----
  const poles = [], lamps = [], cars = [], tops = [], folk = [];
  for (let z = -420; z < 330; z += 19) { poles.push([W0 - 11.5, 4.4, z, 0.09, 6.4, 0.09]); lamps.push([W0 - 11.1, 7.6, z, 0.8, 0.14, 0.3]); }
  for (let z = -430; z < 330; z += 5.6) if (r() < 0.6) { const c = [0xc9ced2, 0x202226, 0x8a1f1f, 0x23406e, 0xe9e9e6, 0x6d7276][Math.floor(r() * 6)]; cars.push([W0 - 24, 1.95, z, 1.75, 0.72, 4.2, 0, c]); tops.push([W0 - 24, 2.55, z + 0.15, 1.5, 0.55, 2.3, 0, 0x1a1f25]); }
  for (let i = 0; i < 260; i++) folk.push([W0 - 2.6 - r() * r() * 7, 2.15, -330 + r() * 470, 0.24, 0.62, 0.2, r() * 6, [0xc4403a, 0xe8e6df, 0x2b4a78, 0x24272c, 0xd9b45a, 0x4c7a5a, 0x9aa2a8][Math.floor(r() * 7)]]);
  instanced(boxG, std(0x777d82), poles); instanced(boxG, std(0xdfe3e6), lamps); instanced(boxG, std(0xffffff, { roughness: 0.3, metalness: 0.2 }), cars); instanced(boxG, std(0xffffff, { roughness: 0.15 }), tops); instanced(new THREE.CapsuleGeometry(1, 0.8, 2, 6), std(0xffffff), folk);

  // ---- árvores: copas feitas de cachos de folhas recortados ----
  const leaf = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95 }), palmM = new THREE.MeshStandardMaterial({ map: palmTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  const crowns = [[], [], []], stems = [], palms = [], araus = [], bushes = [];
  const greens = [0x5f7a45, 0x4d6a3c, 0x6f8450, 0x58734a, 0x7d8a55], pineG = [0x4a6240, 0x415a3c, 0x566c46];
  const tree = (x, z, y, s, pine) => { crowns[pine ? 2 : Math.floor(r() * 2)].push([x, y + s * (pine ? 2.5 : 1.35), z, s * (pine ? 1.5 : 1), s * (pine ? 0.75 : 1), s * (pine ? 1.5 : 1), r() * 6, pine ? pineG[Math.floor(r() * 3)] : greens[Math.floor(r() * 5)]]); stems.push([x, y + s * (pine ? 1.1 : 0.5), z, s * 0.075, s * (pine ? 2.4 : 1.2), s * 0.075]); };
  for (let i = 0; i < 520; i++) tree(E0 + 26 + Math.pow(r(), 0.7) * 210, -760 + r() * 1150, 1.3, 2 + r() * 2.4, r() < 0.55);
  for (let i = 0; i < 120; i++) tree(W0 - 44 - r() * 90, -560 + r() * 880, 1.2, 1.5 + r() * 1.5, r() < 0.3);
  for (let z = -400; z < 320; z += 24 + r() * 26) { const h = 4.5 + r() * 3; stems.push([W0 - 9 - r() * 2, 1.3 + h / 2, z, 0.17, h, 0.17]); palms.push([stems.at(-1)[0], 1.3 + h, z, 1.9, 1.9, 1.9, r() * 6, 0x7f8f55]); }
  for (let i = 0; i < 11; i++) { const x = W0 - 46 - r() * 34, z = -330 + r() * 480, h = 12 + r() * 8; stems.push([x, 1 + h / 2, z, 0.26, h, 0.26]); araus.push([x, 1, z, h * 0.24, h, h * 0.24, r() * 6, 0x3c5540]); }
  for (let i = 0; i < 900; i++) { const e = r() < 0.72, s = 0.5 + r() * 1.1; bushes.push([e ? E0 + 9 + r() * r() * 60 : W0 - 60 - r() * 90, e ? 0.9 + s * 0.3 : 1.6, -760 + r() * 1100, s * 1.5, s * 0.8, s * 1.5, r() * 6, [0x8b8a50, 0x77804a, 0x9c9358, 0x5f7146][Math.floor(r() * 4)]]); }
  crowns.forEach((l, i) => instanced(crownGeo(i * 9 + 2, i === 2 ? 0.55 : 0.95), leaf, l)); instanced(crownGeo(40, 0.6, 9), leaf, bushes); instanced(palmGeo(), palmM, palms); instanced(araucaria(), leaf, araus);
  instanced(new THREE.CylinderGeometry(0.8, 1.15, 1, 7), trunk, stems);

  // ---- barcos pequenos nas amarrações ----
  const tiny = new THREE.Shape(); [[-0.9, -2.2], [0.9, -2.2], [1, 0.4], [0.55, 1.9], [0, 2.7], [-0.55, 1.9], [-1, 0.4]].forEach(([x, y], i) => i ? tiny.lineTo(x, y) : tiny.moveTo(x, y));
  const skiffs = [], cabins = [], sticks = []; for (let i = 0; i < 46; i++) { const e = r() < 0.45, x = e ? E0 - 9 - r() * 14 : W0 + 7 + r() * 9, z = e ? -380 + r() * 520 : (r() < 0.5 ? -390 + r() * 190 : 60 + r() * 120), a = -0.3 + r() * 0.5; skiffs.push([x, 0.55, z, 0.9, 1, 0.9 + r() * 0.5, a, [0xf1f0ec, 0xe7e3d8, 0x2b5688, 0xf1f0ec, 0x9c3a33][Math.floor(r() * 5)]]); if (r() < 0.5) cabins.push([x, 0.95, z, 1.1, 0.8, 1.6, a, 0xf4f3ef]); if (r() < 0.4) sticks.push([x, 4, z, 0.05, 7, 0.05]); }
  instanced(new THREE.ExtrudeGeometry(tiny, { depth: 0.75, bevelEnabled: false }).rotateX(Math.PI / 2), std(0xffffff, { roughness: 0.4 }), skiffs); instanced(boxG, std(0xffffff), cabins); instanced(boxG, std(0xb9bec2, { metalness: 0.5, roughness: 0.4 }), sticks);

  // ---- Ponte da Barra: tabuleiro de altura variável, como nas fotos ----
  const conc = std(0xc9cac4), rail = std(0x2e5b8c), BZ = -455, piers = [-250, -175, -88, 40, 128, 215, 285];
  { const s = new THREE.Shape(); s.moveTo(-330, 15.8); s.lineTo(350, 15.8); const bot = x => { let d = 1e9; for (const p of piers) d = Math.min(d, Math.abs(x - p)); return 15.8 - 1.9 - 2.6 * Math.exp(-d * d / 420); }; for (let x = 350; x >= -330; x -= 4) s.lineTo(x, bot(x));
    add(new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }), conc, 0, 0, BZ - 3.5); }
  box(10, 15.3, BZ, 680, 0.55, 13.4, conc);
  for (const x of piers) { box(x, -1, BZ, 5, 13, 6.4, conc); box(x, -0.5, BZ, 10, 1.7, 12, stone); }
  for (const q of [-6.4, 6.4]) { box(10, 17.0, BZ + q, 680, 0.12, 0.12, rail); box(10, 16.5, BZ + q, 680, 0.07, 0.07, rail); const p = []; for (let x = -329; x < 348; x += 2.4) p.push([x, 16.45, BZ + q, 0.1, 1.25, 0.1]); instanced(boxG, rail, p); }
  const lp = []; for (let x = -300; x < 340; x += 42) lp.push([x, 20.5, BZ - 5, 0.18, 9.5, 0.18]); instanced(boxG, conc, lp);
  const traffic = []; for (let x = -300; x < 330; x += 14 + r() * 50) traffic.push([x, 16.4, BZ + (r() < 0.5 ? 2 : -2), 4.2, 1.3, 1.8, 0, [0xd9dde0, 0x2a2d32, 0x8a2323, 0x23406e, 0xf0f0ee][Math.floor(r() * 5)]]); instanced(boxG, std(0xffffff, { roughness: 0.35 }), traffic);
  // serras ao longe, para nascente (Caramulo) e linha de árvores da ria
  for (const [R, h, c] of [[2300, 95, 0x5d7383], [1750, 42, 0x566a6c]]) {
    const pos = [], idx = []; const n = 160; for (let i = 0; i <= n; i++) { const a = -1.25 + 2.6 * i / n, y = h * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.071 + R) * 0.6 + Math.sin(i * 0.19 + h) * 0.3 + Math.sin(i * 0.53) * 0.1)) * Math.min(1, i / 14, (n - i) / 14); pos.push(Math.cos(a) * R, -4, Math.sin(a) * R, Math.cos(a) * R, y, Math.sin(a) * R); if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); add(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), 0, 0, 0);
  }

  // ---- Farol da Barra: 62 m, às riscas vermelhas e brancas ----
  const FX = -300, FZ = -640;
  const red = std(0xa8352c), lh = std(0xeceae2);
  box(FX, -1, FZ, 90, 3, 80, sand);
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
  { const q = new THREE.Shape(); [[-84, 6.4], [-83, 0.5], [-78, -1], [-2, -1], [4, 1.5], [9, 8.6], [-4, 8.2], [-7, 6.2]].forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); add(new THREE.ExtrudeGeometry(q, { depth: 13, bevelEnabled: false }), std(0x8a3a30), 0, 0, -617); box(-40, -0.6, -610.5, 80, 1.5, 13.4, std(0x2a2422));
    box(-72, 6, -610, 12, 13, 12, std(0xffffff, { map: flatsTex() })); box(-72, 19, -610, 9, 2.6, 14, white); box(-72, 21, -610, 4, 5, 4, std(0x37506e)); box(-30, 6, -610, 58, 1.2, 10, std(0x5d6266)); for (const x of [-48, -22]) { box(x, 7, -610, 1.6, 12, 1.6, yellow); beamBetween(V(x, 18, -610), V(x + 15, 13, -608), 0.7, yellow); } }
  // margem sul, ao longe
  box(0, -1.2, 660, 1100, 2.4, 160, sand);
  const far = []; for (let i = 0; i < 420; i++) { const q = 3 + r() * 4; far.push([-540 + r() * 1080, 1 + q * 0.8, 596 + r() * 90, q * 1.2, q, q * 1.2, r() * 6, greens[Math.floor(r() * 5)]]); }
  instanced(crownGeo(77, 0.8, 12), leaf, far);

  // ---- moliceiros fundeados ----
  for (const [x, z, ry, c] of [[SHORE_W + 9, -96, 0.1, 0x0f6b4c], [SHORE_W + 8, -74, -0.12, 0x9c2420], [SHORE_E - 12, -20, 3.1, 0x1b4f8f], [SHORE_E - 11, -250, 2.9, 0x171a1c], [SHORE_W + 9, 70, 0.05, 0x1b4f8f]]) moliceiro(scene, x, z, ry, c);

  // ---- balizas e sinalização ----
  const marks = new THREE.Group(); scene.add(marks);
  const buoy = (x, z, color, h = 1.8, rad = 0.55, label) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); marks.add(g);
    const m = std(color, { roughness: 0.5 }), pr = [[0, -0.35], [0.8, -0.35], [0.98, -0.2], [1, 0.1], [0.955, 0.3], [1, 0.5], [0.99, 0.7], [0.95, 0.86], [0.8, 0.96], [0.45, 1], [0, 1.01]].map(([a, b]) => new THREE.Vector2(a * rad, b * h));
    add(new THREE.LatheGeometry(pr, 28), m, 0, 0, 0, g);
    if (label) { add(new THREE.CylinderGeometry(rad * 1.012, rad * 1.012, h * 0.16, 28, 1, true), std(0xf3f1ea, { roughness: 0.6 }), 0, h * 0.6, 0, g); for (let k = 0; k < 4; k++) { const b = box(Math.cos(k * 1.571) * rad, h * 0.02, Math.sin(k * 1.571) * rad, 0.05, h * 0.8, 0.05, std(0x2a2d31), g); b.rotation.y = -k * 1.571; } }
    add(new THREE.TorusGeometry(0.09, 0.02, 6, 14), std(0x2a2d31), 0, h * 1.04, 0, g);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  };
  const bW = buoy(MARK_W.x, MARK_W.z, 0xff6a13, 2.5, 0.8, true), bL = buoy(MARK_L.x, MARK_L.z, 0xf5c400, 2.0, 0.7, true);
  const pin = buoy(LINE.b.x, LINE.b.z, 0xff6a13, 1.2, 0.55);
  add(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), std(0x222222), 0, 2.2, 0, pin); add(new THREE.PlaneGeometry(0.8, 0.5), std(0xff6a13, { side: THREE.DoubleSide }), 0.4, 3.1, 0, pin);
  // barco da comissão de regata
  const cr = new THREE.Group(); cr.position.set(LINE.a.x + 1, 0, LINE.a.z); marks.add(cr);
  { // casco em V com amurada, cabina envidraçada, varandim e motor (proa para norte)
    const N = 24, pos = [], idx = [], ring = [[0, -0.35], [0.62, -0.18], [0.98, 0.22], [1.0, 0.62], [1.06, 0.95], [0.94, 0.95], [0.9, 0.66], [0, 0.62]];
    for (let i = 0; i <= N; i++) { const u = i / N, w = 1.22 * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.6), lift = u * u * 0.42; ring.forEach(([a, y], k) => { for (const q of [1, -1]) pos.push(q * a * w, y + lift * (y > 0 ? 1 : 0.8) + (k === 0 ? Math.pow(u, 4) * 0.9 : 0), 2.9 - u * 6.4); }); }
    const M2 = ring.length * 2; for (let i = 0; i < N; i++) for (let k = 0; k < ring.length - 1; k++) for (const q of [0, 1]) { const a = i * M2 + k * 2 + q, b = a + 2, c = a + M2, d = c + 2; q ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, std(0xf2f1ec, { roughness: 0.3, side: THREE.DoubleSide }), 0, 0, 0, cr);
    box(0, 0.05, 2.88, 2.3, 0.9, 0.08, std(0xeceae4), cr); box(0, 0.1, 3.2, 0.5, 1.15, 0.5, std(0x1e2227), cr); box(0, 0.5, 0, 2.05, 0.1, 5.2, std(0xb9b5aa), cr);
    const glass = std(0x1b2a36, { roughness: 0.08, metalness: 0.2 }), trim = std(0xf4f3ef, { roughness: 0.4 });
    box(0, 0.6, -0.35, 1.5, 0.75, 1.7, trim, cr); box(0, 1.35, -0.33, 1.42, 0.62, 1.55, glass, cr); for (const x of [-0.72, 0.72]) for (const z of [-1.12, -0.35, 0.44]) box(x, 1.3, z, 0.07, 0.7, 0.07, trim, cr); box(0, 1.97, -0.2, 1.72, 0.09, 2.3, trim, cr);
    const inox = std(0xc4c9ce, { metalness: 0.8, roughness: 0.3 }); for (const q of [1, -1]) tube([new THREE.Vector3(q * 1.02, 1.5, -0.6), new THREE.Vector3(q * 0.9, 1.72, -2), new THREE.Vector3(q * 0.35, 1.86, -3), new THREE.Vector3(0, 1.88, -3.15)], 0.018, inox, cr); for (const [x, z] of [[0.97, -1.2], [0.85, -2.1], [0.4, -2.95]]) for (const q of [1, -1]) box(q * x, 1.1, z, 0.03, 0.62, 0.03, inox, cr);
    for (const [x, z, c] of [[-0.45, 1.5, 0xc4403a], [0.4, 1.9, 0x2b4a78]]) { add(new THREE.CapsuleGeometry(0.17, 0.5, 4, 10), std(c), x, 1.35, z, cr); add(new THREE.SphereGeometry(0.115, 14, 10), std(0xb98263), x, 1.9, z, cr); add(new THREE.CapsuleGeometry(0.15, 0.4, 3, 8), std(0x20252e), x, 0.95, z, cr); }
  }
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
  joinStill(scene, marks);
  return { marks: { W: bW, L: bL, pin, cr }, classFlag };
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

