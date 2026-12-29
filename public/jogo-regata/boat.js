// O Vouga em 3D, construído a partir da geometria do desenho (geo.js).
// Modelo: x popa->proa, y bombordo, z cima. Cena three: X = y (bombordo), Y = z, Z = x - MID (proa em +Z).
import * as THREE from './three.module.min.js';
import G from './geo.js';
import GENTE from './gente.js';

const MID = 3.15, LOA = 6.295;
export const P = (x, y, z) => new THREE.Vector3(y, z, x - MID);
const col = G.deck;                                   // [x, meia boca, borda, meio]
const at = (x, i) => {
  if (x <= col[0][0]) return col[0][i];
  for (let k = 1; k < col.length; k++) if (x <= col[k][0]) {
    const a = col[k - 1], b = col[k]; return a[i] + (b[i] - a[i]) * (x - a[0]) / (b[0] - a[0]);
  }
  return col[col.length - 1][i];
};
export const beam = x => at(x, 1), sheer = x => at(x, 2), centre = x => at(x, 3);
export const deckZ = (x, y) => {
  const e = sheer(x) + 0.01, c = centre(x), u = Math.min(1, Math.abs(y) / Math.max(0.02, beam(x)));
  return c > e ? e + (c - e) * (1 - u * u) : e;
};
const CP = G.cockpit;                                 // meio contorno do poço (x, y)
const CX0 = CP[0][0], CX1 = CP[CP.length - 1][0];
const cockHalf = x => {
  if (x < CX0 || x > CX1) return 0;
  for (let k = 1; k < CP.length; k++) if (x <= CP[k][0]) {
    const a = CP[k - 1], b = CP[k]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }
  return 0;
};

// grelha filas x colunas -> geometria indexada com uv
function grid(rows, uv, flip = false) {
  const n = rows.length, m = rows[0].length, pos = [], uvs = [], idx = [];
  rows.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uvs.push(...(uv ? uv(i, j, p) : [j / (m - 1), i / (n - 1)])); }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + 1, c = a + m, d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const FINE = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 0.5 : 1;   // num ecrã pequeno, metade da resolução das pinturas: um quarto da memória
const canvas = (w, h, draw) => {
  const k = w > 512 ? FINE : 1, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w * k; c.height = h * k; x.scale(k, k); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8 * FINE; return t;
};
export const mesh = (g, m, parent, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent?.add(o); return o; };

const woodTex = (base, dark, seed = 1) => canvas(256, 256, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) { c.strokeStyle = dark; c.globalAlpha = 0.08 + r() * 0.22; c.lineWidth = 0.5 + r() * 2.5; const x = r() * w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 8 - 4, h * 0.3, x + r() * 8 - 4, h * 0.6, x, h); c.stroke(); }
});
let M;
function materials() {
  if (M) return M;
  const spruce = woodTex('#c98d45', '#6b3f14', 3), mahog = woodTex('#7a3c1d', '#2c0f05', 9);
  M = {
    spruce: new THREE.MeshStandardMaterial({ map: spruce, roughness: 0.35 }),
    mahog: new THREE.MeshStandardMaterial({ map: mahog, roughness: 0.3 }),
    varnish: new THREE.MeshStandardMaterial({ color: 0xc08a4a, roughness: 0.25 }),
    inside: new THREE.MeshStandardMaterial({ color: 0xd9d4c6, roughness: 0.6, side: THREE.DoubleSide }),
    floor: new THREE.MeshStandardMaterial({ map: woodTex('#b07b45', '#4a2a10', 5), roughness: 0.5 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc4c9ce, metalness: 0.85, roughness: 0.3 }),
    black: new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.5 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.6 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x1668a8, roughness: 0.4 }),
    mask: new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }),
  };
  return M;
}

export function tube(pts, r, mat, parent, seg = 0, radial = 6) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
  return mesh(new THREE.TubeGeometry(c, seg || Math.max(1, (pts.length - 1) * 3), r, radial), mat, parent);
}
const cylY = new THREE.CylinderGeometry(1, 1, 1, 7).translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0);
function rod(parent, mat, r) { const o = new THREE.Mesh(cylY, mat); o.castShadow = true; o.userData.r = r; parent.add(o); return o; }
const tmp = new THREE.Vector3();
function place(o, a, b) {
  tmp.subVectors(b, a); const L = tmp.length();
  o.position.copy(a); o.scale.set(o.userData.r, L, o.userData.r);
  o.quaternion.setFromUnitVectors(UP, tmp.multiplyScalar(1 / (L || 1)));
}

// ---------- casco ----------
function hullTexture(o, port) {
  return canvas(2048, 256, (c, w, h) => {
    const base = '#' + o.color.toString(16).padStart(6, '0');
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { c.strokeStyle = r() < 0.5 ? '#000' : '#fff'; c.globalAlpha = o.wood ? 0.14 : 0.04; c.lineWidth = 1 + r() * 2; const y = r() * h, x = r() * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 200 + r() * 500, y + r() * 6 - 3); c.stroke(); }
    c.globalAlpha = 1;
    if (o.label) {
      // v: z de -0.35 (fundo da textura) a 0.55; o nome vai nos ombros da popa
      const px = x => (port ? 1 - x / LOA : x / LOA) * w;
      const x0 = px(port ? 1.75 : 0.2), x1 = px(port ? 0.2 : 1.75);
      c.fillStyle = o.gold || '#d9b45a'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'italic 700 44px Georgia, "Times New Roman", serif';
      c.fillText(o.label, (x0 + x1) / 2, h * (1 - (0.205 + 0.35) / 0.9), Math.abs(x1 - x0));
    }
  });
}
function hull(o, group) {
  const rows = G.hull;
  for (const s of [1, -1]) {
    const v = rows.map(r => r.map(q => P(q[0], s * q[1], q[2])));
    const g = grid(v, (i, j, p) => {
      const x = p.z + MID; return [s > 0 ? 1 - x / LOA : x / LOA, (p.y + 0.35) / 0.9];
    }, s < 0);
    const mat = new THREE.MeshPhysicalMaterial({ map: hullTexture(o, s > 0), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
    mesh(g, mat, group);
    const inner = G.inner.map(r => r.map(q => P(q[0], s * q[1], Math.min(q[2], sheer(q[0])))));
    mesh(grid(inner), M.inside, group, false);
  }
  // painel de popa
  const t = rows[0], pos = [], idx = [];
  t.forEach(q => { for (const s of [1, -1]) { const p = P(q[0], s * q[1], q[2]); pos.push(p.x, p.y, p.z); } });
  for (let j = 0; j < t.length - 1; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  mesh(g, new THREE.MeshPhysicalMaterial({ color: o.color, roughness: 0.28, clearcoat: 1, side: THREE.DoubleSide }), group);
  // roda de proa
  tube(rows[rows.length - 1].map(q => P(q[0] + 0.008, 0, q[2])), 0.016, M.mahog, group, 24);
}

// ---------- convés: ripas claras com juntas escuras que seguem a borda ----------
const deckTex = {};
function deckTexture(base = '#d3a970') {
  return deckTex[base] ||= canvas(2048, 640, (c, w, h) => {
    const px = x => x / LOA * w, py = y => (1 - (y + 1) / 2) * h;
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    let sd = 7; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 700; i++) { c.fillStyle = rr() < 0.5 ? 'rgba(80,45,15,.05)' : 'rgba(255,245,225,.07)'; c.fillRect(rr() * w, rr() * h, 60 + rr() * 260, 2 + rr() * 5); }
    const line = (off, s, wd, style) => {
      c.strokeStyle = style; c.lineWidth = wd; c.beginPath();
      let pen = false;
      for (let x = 0; x <= 6.29; x += 0.05) {
        const y = beam(x) - off; if (y < 0.02) { pen = false; continue; }
        pen ? c.lineTo(px(x), py(s * y)) : c.moveTo(px(x), py(s * y)); pen = true;
      }
      c.stroke();
    };
    for (const s of [1, -1]) {
      for (let k = 1; k < 19; k++) line(0.05 + k * 0.047, s, 3.4, '#4a2c14');
      line(0.035, s, 25, '#80431f'); line(0.075, s, 3, '#2a1408'); line(0.004, s, 5, '#d8b07a');
    }
    c.fillStyle = '#80431f'; c.fillRect(0, py(0.065), w, py(-0.065) - py(0.065));
    c.fillStyle = '#2a1408'; c.fillRect(0, py(0.065), w, 3); c.fillRect(0, py(-0.065), w, 3);
  });
}
function deck(group, base) {
  const xs = [];
  for (let x = 0; x < 6.26; x += 0.11) if (Math.abs(x - CX0) > 0.03 && Math.abs(x - CX1) > 0.03) xs.push(x);
  xs.push(CX0 - 0.001, CX0 + 0.001, CX1, CX1 + 0.001, 6.29); xs.sort((a, b) => a - b);
  const mat = new THREE.MeshStandardMaterial({ map: deckTexture(base), roughness: 0.38, side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const rows = xs.map(x => {
      const b = Math.max(beam(x), 0.012), h = Math.min(cockHalf(x), b - 0.02);
      return Array.from({ length: 7 }, (_, j) => { const y = Math.max(0, h) + (b - Math.max(0, h)) * j / 6; return P(x, s * y, deckZ(x, y)); });
    });
    mesh(grid(rows, (i, j, p) => [(p.z + MID) / LOA, (p.x + 1) / 2], s < 0), mat, group);
  }
  // máscara: impede que a água se veja dentro do poço
  const mrows = CP.map(([x, y]) => [P(x, -y, deckZ(x, y) - 0.02), P(x, y, deckZ(x, y) - 0.02)]);
  const mask = mesh(grid(mrows), M.mask, group, false); mask.renderOrder = 1; mask.receiveShadow = false;
  // braçola
  for (const s of [1, -1]) {
    const pts = CP.map(([x, y]) => [x, s * y]);
    const wall = pts.map(([x, y]) => [P(x, y, deckZ(x, y) - 0.02), P(x, y, deckZ(x, y) + 0.075)]);
    const m = (M.mahog2 ||= Object.assign(M.mahog.clone(), { side: THREE.DoubleSide }));
    mesh(grid(wall), m, group);
    tube(wall.map(w => w[1]), 0.016, M.mahog, group);
    // verdugo / régua da borda
    const rail = []; for (let x = 0.02; x < 6.3; x += 0.2) rail.push(P(x, s * beam(x), sheer(x) + 0.008));
    rail.push(P(6.28, 0, sheer(6.29)));
    tube(rail, 0.022, M.varnish, group, 80);
    // quebra-mar em V no convés de proa
    tube([P(4.55, 0, centre(4.55) + 0.045), P(4.2, s * 0.36, deckZ(4.2, 0.36) + 0.04), P(3.75, s * 0.66, deckZ(3.75, 0.66) + 0.03)], 0.03, M.mahog, group);
    // calha da escota do estai
    tube([P(2.22, s * 0.70, deckZ(2.22, 0.7) + 0.02), P(2.52, s * 0.72, deckZ(2.52, 0.72) + 0.02)], 0.014, M.steel, group);
  }
  const x = CX0; tube([P(x, -cockHalf(x + 0.002), deckZ(x, 0.47) + 0.07), P(x, 0, centre(x) + 0.075), P(x, cockHalf(x + 0.002), deckZ(x, 0.47) + 0.07)], 0.018, M.mahog, group);
  // paneiro, costuras, caixa do patilhão e banco de ré
  const floor = CP.filter(([x]) => x > 1.3 && x < 3.75).map(([x, y]) => [x, Math.min(y, 0.56)]);
  mesh(grid([[1.0, 0.45], ...floor].map(([x, y]) => [P(x, -y, -0.085), P(x, y, -0.085)]), null, false), (M.floor2 ||= Object.assign(M.floor.clone(), { side: THREE.DoubleSide })), group, false);
  for (let y = -0.48; y <= 0.49; y += 0.12) tube([P(1.3, y, -0.08), P(3.4, y, -0.08)], 0.004, M.black, group, 1, 3);
  const box = (x, y, z, lx, ly, lz, m) => { const b = mesh(new THREE.BoxGeometry(ly, lz, lx), m, group); b.position.copy(P(x, y, z)); return b; };
  box(3.09, 0, 0.06, 1.28, 0.09, 0.29, M.mahog);
  for (let i = 0; i < 9; i++) box(1.45, -0.44 + i * 0.11, 0.27, 0.3, 0.09, 0.02, M.mahog);
  // ferragens
  for (const x of [0.46, 5.44]) box(x, 0, centre(x) + 0.025, 0.1, 0.022, 0.025, M.steel);
  tube([P(6.04, -0.02, 0.45), P(6.08, 0, 0.5), P(6.04, 0.02, 0.45)], 0.007, M.steel, group);
}

// ---------- velas ----------
function sailTextures(o, jib) {
  const paint = back => canvas(1024, 1024, (c, w, h) => {
    const X = u => u * w, Y = v => (1 - v) * h;
    c.clearRect(0, 0, w, h);
    c.fillStyle = o.sail || '#f3f1ea'; c.fillRect(0, 0, w, h);
    // panos e costuras
    for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? 'rgba(120,125,120,.035)' : 'rgba(255,255,250,.10)'; const v = 0.08 + k * 0.115, q = jib ? 0.14 : 0.03; c.beginPath(); c.moveTo(X(0), Y(v - q)); c.lineTo(X(1), Y(v)); c.lineTo(X(1), Y(v + 0.115)); c.lineTo(X(0), Y(v + 0.115 - q)); c.fill(); }
    c.strokeStyle = 'rgba(120,112,95,.34)'; c.lineWidth = 2.2; c.setLineDash([7, 3]);
    for (let v = 0.08; v < 1.1; v += 0.115) { c.beginPath(); c.moveTo(X(0), Y(v - (jib ? 0.14 : 0.03))); c.lineTo(X(1), Y(v)); c.stroke(); }
    if (jib) for (const v of [0.3, 0.62]) { c.beginPath(); c.moveTo(X(1), Y(0)); c.lineTo(X(0), Y(v)); c.stroke(); }
    c.setLineDash([]);
    // reforços nos punhos
    c.fillStyle = 'rgba(214,209,196,.38)';
    for (const [u, v, a, b] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1]]) { c.beginPath(); c.moveTo(X(u), Y(v)); c.lineTo(X(u + a * 0.2), Y(v)); c.quadraticCurveTo(X(u + a * 0.11), Y(v + b * 0.05), X(u), Y(v + b * 0.1)); c.fill(); }
    // réguas
    if (!jib) for (const v of [0.26, 0.45, 0.64, 0.82]) { c.strokeStyle = 'rgba(168,160,140,.38)'; c.lineWidth = 9; c.beginPath(); c.moveTo(X(0.62), Y(v - 0.004)); c.lineTo(X(1), Y(v + 0.008)); c.stroke(); }
    // janela com rede
    const win = jib ? [[0.34, 0.075], [0.9, 0.055], [0.9, 0.17], [0.34, 0.19]] : [[0.3, 0.085], [0.82, 0.095], [0.82, 0.16], [0.3, 0.155]];
    c.save(); c.beginPath(); win.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.closePath(); c.clip();
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(196,215,224,.42)'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(70,74,80,.6)'; c.lineWidth = 2;
    for (let k = -w; k < 2 * w; k += 34) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h * 0.9, h); c.moveTo(k, 0); c.lineTo(k - h * 0.9, h); c.stroke(); }
    c.restore();
    // risca azul
    c.strokeStyle = o.stripe || '#1d3f8f'; c.lineWidth = 9; c.beginPath(); c.moveTo(X(0), Y(jib ? 0.55 : 0.53)); c.quadraticCurveTo(X(0.5), Y(jib ? 0.535 : 0.515), X(1), Y(jib ? 0.565 : 0.545)); c.stroke();
    // marcas: desenhadas em centímetros para não ficarem esticadas
    const mark = (u, v, chord, height, draw) => { c.save(); c.translate(X(u), Y(v)); c.scale((back ? -1 : 1) * w / chord / 100, h / height / 100); draw(); c.restore(); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (jib) {
      mark(0.012, 0.13, 2.4, 5.7, () => { c.fillStyle = '#1747b5'; c.beginPath(); c.ellipse(9, 0, 11, 8, 0, 0, 7); c.fill(); });
      mark(0.14, 0.22, 2.1, 5.7, () => { c.fillStyle = '#c8202a'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 12px Georgia'; c.fillText('V', 0, 1); });
    } else {
      mark(0.42, 0.775, 1.5, 7.2, () => { c.fillStyle = '#d6131f'; c.font = '900 52px "Arial Narrow", Arial'; c.fillText('V', 0, 0); });
      mark(0.44, 0.69, 1.75, 7.2, () => { c.fillStyle = '#1f5fae'; c.font = '800 40px "Arial Narrow", Arial'; c.fillText(o.number, 0, 0, 142); });
    }
  });
  return [paint(false), paint(true)];
}
// relevo do pano: costuras, réguas e rugas que saem dos punhos
const bumps = {};
const clothBump = jib => bumps[jib] ||= canvas(1024, 1024, (c, w, h) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
  let s = jib ? 31 : 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, X = u => u * w, Y = v => (1 - v) * h;
  c.filter = 'blur(7px)';
  for (const [u, v, a0, a1, n, L] of [[0, 0, 0.05, 1.45, 26, 0.34], [1, 0, 1.7, 3.05, 34, 0.42], [0, 1, -1.5, -0.7, 14, 0.2]]) for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * r(), q = L * (0.4 + r() * 0.8); c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.20)' : 'rgba(0,0,0,.20)'; c.lineWidth = 6 + r() * 16;
    c.beginPath(); c.moveTo(X(u + Math.cos(a) * 0.03), Y(v + Math.sin(a) * 0.03)); c.lineTo(X(u + Math.cos(a) * q), Y(v + Math.sin(a) * q)); c.stroke(); }
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h; c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)'; c.lineWidth = 12 + r() * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 420, y + (r() - 0.5) * 170); c.stroke(); }
  c.filter = 'blur(1.2px)'; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4;
  for (let v = 0.08; v < 1.1; v += 0.115) { c.beginPath(); c.moveTo(X(0), Y(v - (jib ? 0.14 : 0.03))); c.lineTo(X(1), Y(v)); c.stroke(); }
  if (!jib) for (const v of [0.26, 0.45, 0.64, 0.82]) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 9; c.beginPath(); c.moveTo(X(0.62), Y(v - 0.004)); c.lineTo(X(1), Y(v + 0.008)); c.stroke(); }
});
// o sol atravessa o pano: a face à sombra brilha com a luz que vem do outro lado
const sunThrough = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse += diffuseColor.rgb*directionalLights[0].color*RECIPROCAL_PI*vec3(.66,.62,.54)*max(dot(-normal,directionalLights[0].direction),0.);
  #endif`); };
function makeSail(o, jib, group) {
  const NR = o.player ? 29 : 17, NC = o.player ? 19 : 13;
  const tex = sailTextures(o, jib), bump = clothBump(jib);
  const rows = Array.from({ length: NR }, () => Array.from({ length: NC }, () => new THREE.Vector3()));
  const geo = grid(rows, (i, j) => [j / (NC - 1), i / (NR - 1)]);
  const sides = [[tex[0], THREE.FrontSide], [tex[1], THREE.BackSide]].map(([map, side]) => {
    const mat = new THREE.MeshStandardMaterial({ map, side, roughness: 0.62, transparent: true, bumpMap: bump, bumpScale: 2.2, envMapIntensity: 0.9 }); mat.onBeforeCompile = sunThrough;
    const m = mesh(geo, mat, group, side === THREE.FrontSide);
    m.frustumCulled = false; m.material.shadowSide = THREE.DoubleSide; return m;
  });
  return { geo, sides, NR, NC };
}
const table = jib => jib ? G.jib : G.main;
function sample(tbl, v) {
  const f = v * (tbl.length - 1), i = Math.min(tbl.length - 2, Math.floor(f)), t = f - i;
  return tbl[i].map((a, k) => a + (tbl[i + 1][k] - a) * t);
}
// devolve o ponto (u, v) da vela; side = +1 com a retranca a bombordo
function sailPoint(out, jib, u, v, beta, side, flap, time) {
  const t = sample(table(jib), v);
  let x, z, c, dz = 0;
  if (jib) { x = t[1]; z = t[0]; c = t[1] - t[3]; dz = (t[2] - t[0]) * u - 0.054 * 4 * u * (1 - u) * (1 - v) ** 6; }
  else { x = t[1]; z = t[0]; c = t[1] - t[2]; }
  const b = beta + v * v * 0.2 * (1 - 0.5 * flap);             // torção: abre em cima
  const s = Math.sin(b), k = Math.cos(b);
  let camber = c * 4 * u * (1 - u) * (1.25 - 0.5 * u) * (jib ? 0.11 : 0.085) * (jib && v > 0.9 ? (1 - v) * 10 : 1);
  if (flap > 0.01) camber = camber * (1 - flap) + flap * Math.sin(u * 11 - time * 17 + v * 5) * 0.11 * c * u * 0.55;
  return out.set(side * (s * c * u + k * camber), z + dz, x - MID - k * c * u + s * camber);
}
function updateSail(sail, jib, beta, side, flap, time) {   // a mesma conta de sailPoint, com o que é comum a cada régua feito uma só vez
  const at = sail.geo.attributes.position, A = at.array, { NR, NC } = sail, tbl = table(jib); let n = 0;
  for (let i = 0; i < NR; i++) {
    const v = i / (NR - 1), t = sample(tbl, v), x = t[1], z = t[0], c = jib ? t[1] - t[3] : t[1] - t[2], b = beta + v * v * 0.2 * (1 - 0.5 * flap), s = Math.sin(b), k = Math.cos(b), dz = jib ? t[2] - t[0] : 0, foot = jib ? 0.216 * (1 - v) ** 6 : 0, full = c * 4 * (jib ? 0.11 : 0.085) * (jib && v > 0.9 ? (1 - v) * 10 : 1);
    for (let j = 0; j < NC; j++) {
      const u = j / (NC - 1); let camber = full * u * (1 - u) * (1.25 - 0.5 * u); if (flap > 0.01) camber = camber * (1 - flap) + flap * Math.sin(u * 11 - time * 17 + v * 5) * 0.11 * c * u * 0.55;
      A[n++] = side * (s * c * u + k * camber); A[n++] = z + dz * u - foot * u * (1 - u); A[n++] = x - MID - k * c * u + s * camber;
    }
  }
  at.needsUpdate = true; gridNormals(A, sail.geo.attributes.normal, NR, NC);
}
// normais de uma grelha por diferenças entre vizinhos: muito mais rápido do que somar triângulo a triângulo
export function gridNormals(A, normal, NR, NC) {
  const N = normal.array;
  for (let i = 0, n = 0; i < NR; i++) for (let j = 0; j < NC; j++, n += 3) {
    const l = (i * NC + Math.max(0, j - 1)) * 3, r = (i * NC + Math.min(NC - 1, j + 1)) * 3, d = (Math.max(0, i - 1) * NC + j) * 3, u = (Math.min(NR - 1, i + 1) * NC + j) * 3;
    const ax = A[r] - A[l], ay = A[r + 1] - A[l + 1], az = A[r + 2] - A[l + 2], bx = A[u] - A[d], by = A[u + 1] - A[d + 1], bz = A[u + 2] - A[d + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, q = 1 / (Math.hypot(x, y, z) || 1); N[n] = x * q; N[n + 1] = y * q; N[n + 2] = z * q;
  }
  normal.needsUpdate = true;
}

// ---------- tripulação (figuras genéricas, sem retratar ninguém) ----------
const bodies = {};
function bodyPart(lod, name) {
  return bodies[lod + name] ||= (() => {
    const q = GENTE[lod][name], raw = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, v = new Int16Array(raw(q.v)), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(v, x => x / 20000), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(q.i)), 1)); g.computeVertexNormals(); g.userData.r = q.r; return g;
  })();
}
const crewMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
// junta as peças pedidas numa só malha, com as cores desta pessoa
function dressed(lod, names, colors) {
  const pos = [], nor = [], colr = [], idx = []; let o = 0; const c = new THREE.Color();
  for (const n of names) {
    const g = bodyPart(lod, n), P = g.attributes.position.array, N = g.attributes.normal.array; for (let k = 0; k < P.length; k++) { pos.push(P[k]); nor.push(N[k]); }
    for (const [reg, count] of g.userData.r) { c.setHex(colors[reg]); for (let k = 0; k < count; k++) colr.push(c.r, c.g, c.b); }
    for (const k of g.index.array) idx.push(k + o); o += P.length / 3;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); return g;
}
function joined(first, parts, upper) {
  const pos = [], nor = [], col = [], idx = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), M4 = new THREE.Matrix4(); let o = 0;
  for (const p of parts) {
    if (!p.home) continue; const G2 = p === parts[0] ? first : p.has.lo ??= p.make('lo'); p.m.updateMatrix(); M4.copy(p.m.matrix); if (p.home !== upper) { p.home.updateMatrix(); M4.premultiply(p.home.matrix); } nm.getNormalMatrix(M4);
    const P = G2.attributes.position, N = G2.attributes.normal, C = G2.attributes.color.array;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); }
    for (const i of G2.index.array) idx.push(i + o); o += P.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function sailor(look, group, lod) {
  const parts = [], part = (names, parent, shift = 0) => { const make = q => { const g = dressed(q, names, C); return shift ? g.translate(0.012, -0.572, 0) : g; }, m = mesh(make(lod), crewMat, parent); parts.push({ m, make, home: parent === g ? null : parent, has: { [lod]: m.geometry } }); return m; }; let whole = null;
  const C = [look.shirt, look.vest, look.skin, look.cap, 0x0b0c0e, look.shorts ?? 0x1a2130, 0xdedad0, 0xf4f3ee, look.glove ?? 0x24262a, look.hair ?? 0x2a211b];
  const g = new THREE.Group(); group.add(g); const upper = new THREE.Group(); g.add(upper);           // tronco: inclina para fora na prancha
  part(['tronco'], upper);
  const head = new THREE.Group(); head.position.set(-0.012, 0.55, 0); upper.add(head);
  part(['cabeca', look.bare ? 'cabelo' : 'bone', ...(look.shades === false ? [] : ['oculos'])], head, 1);
  part(['pernas'], g);
  const seg = (n, len) => { const o = part([n], upper); o.userData.len = len; return o; };
  const X = new THREE.Vector3(), Yv = new THREE.Vector3(), Z = new THREE.Vector3(), R = new THREE.Matrix4(), fwdV = new THREE.Vector3(1, 0, 0);
  const bone = (o, a, b) => { o.position.copy(a); Yv.subVectors(b, a); const L = Yv.length(); Yv.divideScalar(L || 1); o.scale.y = Math.max(0.7, Math.min(1.25, L / o.userData.len)); Z.crossVectors(fwdV, Yv).normalize(); X.crossVectors(Yv, Z); R.makeBasis(X, Yv, Z); o.quaternion.setFromRotationMatrix(R); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), rest = look.hands || [[0.36, 0.2, -0.12], [0.36, 0.2, 0.12]];
  const arms = [-1, 1].map((s, i) => ({ s, u: seg('braco', 0.25), f: seg('antebraco', 0.25), hand: V(...rest[i]) }));
  const sh = V(0, 0, 0), el = V(0, 0, 0), d = V(0, 0, 0), h = V(0, 0, 0), bend = V(0, 0, 0);
  g.userData = {
    upper, head, hands: arms.map(a => a.hand), // 'hi' de perto, 'lo' normal, 'min' tronco, cabeça e braços numa só malha (figura parada da cintura para cima)
    detail(q) {
      const min = q === 'min', rest = parts.filter(p => p.m.parent !== g && p !== parts[0]).map(p => p.m);
      if (min && !whole) whole = joined(parts[0].has.lo ??= parts[0].make('lo'), parts, upper);
      parts.forEach((p, i) => { p.m.geometry = min && i === 0 ? whole : p.has[min ? 'lo' : q] ??= p.make(min ? 'lo' : q); });
      if (min) for (const m of rest.concat(head)) m.removeFromParent(); else if (!head.parent) { upper.add(head); for (const p of parts) if (p.home) p.home.add(p.m); }
    },
    dispose() { for (const p of parts) for (const q of Object.values(p.has)) q.dispose(); whole?.dispose(); },
    pose() { // ombro -> cotovelo -> mão, com braços de comprimento fixo
      for (const a of arms) {
        sh.set(0.005, 0.448, a.s * 0.186); h.copy(a.hand); d.subVectors(h, sh); let L = d.length(); if (L > 0.49) { d.multiplyScalar(0.49 / L); L = 0.49; h.copy(sh).add(d); }
        bend.set(-0.25, -1, a.s * 0.75); bend.addScaledVector(d, -bend.dot(d) / (L * L)).normalize();
        el.copy(sh).addScaledVector(d, 0.5).addScaledVector(bend, Math.sqrt(Math.max(0, 0.0625 - L * L / 4))); bone(a.u, sh, el); bone(a.f, el, h);
      }
    },
  };
  g.userData.pose();
  return g;
}

// junta numa só malha por material as peças do barco que não mexem (menos chamadas de desenho)
function mergeStatic(group, keep) {
  const by = new Map();
  for (const m of [...group.children]) { if (!m.isMesh || keep.has(m) || m.material === M.mask) continue; let q = by.get(m.material); if (!q) by.set(m.material, q = [[], []]); q[m.castShadow ? 1 : 0].push(m); }
  for (const list of [...by.values()].flat()) {
    if (list.length < 2) continue;
    const pos = [], nor = [], uv = [], idx = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0;
    for (const m of list) {
      m.updateMatrix(); nm.getNormalMatrix(m.matrix); const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
      if (g.index) for (const i of g.index.array) idx.push(i + o); else for (let i = 0; i < P.count; i++) idx.push(i + o);
      o += P.count; group.remove(m);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    mesh(g, list[0].material, group, list[0].castShadow);
  }
}

// ---------- barco completo ----------
export function makeBoat(opts) {
  materials();
  const o = { color: 0x6e1a24, number: 'POR 50', label: '', ...opts };
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); root.rotation.order = 'YXZ';
  hull(o, tilt); deck(tilt, o.deck);
  // mastro, tabernáculo, cruzetas e aparelho fixo
  const taper = (a, b, r0, r1, m) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 12).translate(0, d.length() / 2, 0); const c = mesh(g, m, tilt); c.position.copy(a); c.quaternion.setFromUnitVectors(UP, d.normalize()); return c; };
  taper(P(4.01, 0, 0.45), P(3.94, 0, 8.45), 0.058, 0.026, M.spruce);
  for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(0.035, 0.87, 0.11), M.mahog, tilt); b.position.copy(P(4.01, s * 0.08, 0.34)); }
  for (const [z, y, x] of [[4.4, 0.358, 3.97], [6.5, 0.28, 3.96]]) tube([P(x, -y, z), P(x, y, z)], 0.014, M.mahog, tilt);
  const wire = (...p) => { for (let i = 1; i < p.length; i++) place(rod(tilt, M.steel, 0.0045), P(...p[i - 1]), P(...p[i])); };
  for (const q of [1, -1]) {
    wire([4.014, q * 0.72, sheer(4.014) + 0.03], [3.974, q * 0.358, 4.4], [3.95, q * 0.03, 6.4]);
    wire([3.595, q * 0.67, sheer(3.595) + 0.03], [3.966, q * 0.031, 4.34]);
    wire([3.945, q * 0.024, 8.27], [3.96, q * 0.274, 6.5], [3.974, q * 0.03, 4.48]);
  }
  wire([6.078, 0, 0.47], [3.99, 0, 6.455]); wire([0.008, 0, 0.345], [3.71, 0, 8.41]);
  // retranca (roda em torno do mastro)
  const boom = new THREE.Group(); boom.position.copy(P(3.93, 0, 0.873)); tilt.add(boom);
  const bm = mesh(new THREE.BoxGeometry(0.046, 0.06, 3.3), M.spruce, boom); bm.position.z = -1.65;
  const main = makeSail(o, false, tilt), jib = makeSail(o, true, tilt);
  // escotas vermelhas
  const sheets = { ms1: rod(tilt, M.red, 0.008), ms2: rod(tilt, M.red, 0.008), ms3: rod(tilt, M.red, 0.008), ms4: rod(tilt, M.red, 0.008), j1: rod(tilt, M.red, 0.008), j2: rod(tilt, M.red, 0.006) };
  // leme e cana
  const rudder = new THREE.Group(); rudder.position.copy(P(0.93, 0, 0)); tilt.add(rudder);
  const blade = pts => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).translate(0, 0, -0.0175).rotateY(-Math.PI / 2); };
  mesh(blade(G.rudder.map(([x, z]) => [x - 0.93, z])), M.mahog, rudder);
  tube([new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0, 0.39, 0)], 0.015, M.steel, rudder);
  tube([new THREE.Vector3(0, 0.37, 0), new THREE.Vector3(0, 0.45, 0.5), new THREE.Vector3(0, 0.49, 0.93)], 0.024, M.mahog, rudder);
  const stick = rod(tilt, M.blue, 0.015);
  // patilhão
  const board = new THREE.Group(); board.position.copy(P(3.5765, 0, -0.121)); tilt.add(board);
  mesh(blade(G.board.map(([x, z]) => [x - 3.5765, z + 0.121])), M.mahog, board);
  // galhardete no topo (aponta com o vento aparente) e bandeira à popa
  const flag = new THREE.Group(); flag.position.copy(P(3.94, 0, 8.6)); tilt.add(flag);
  tube([P(3.94, 0, 8.42), P(3.94, 0, 8.7)], 0.006, M.black, tilt);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.09, 0, 0, -0.09, 0, 0, 0, 0.55], 3)); fg.computeVertexNormals();
  mesh(fg, new THREE.MeshBasicMaterial({ color: o.player ? 0xffc61a : 0x2b55c9, side: THREE.DoubleSide }), flag);
  if (o.player) {
    const tex = canvas(96, 64, c => { c.fillStyle = '#0b6b3a'; c.fillRect(0, 0, 38, 64); c.fillStyle = '#d8141c'; c.fillRect(38, 0, 58, 64); c.fillStyle = '#f2c80f'; c.beginPath(); c.arc(38, 32, 13, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(33, 25, 10, 13); });
    tube([P(0.0, 0, 0.32), P(-0.2, 0, 0.82)], 0.008, M.mahog, tilt);
    const f = mesh(new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }), tilt);
    f.position.copy(P(-0.36, 0, 0.73)); f.rotation.y = Math.PI / 2;
  }
  // tripulantes: leme, meio e proa
  const looks = o.crew || [{ shirt: 0xc3151c, vest: 0x1c1f26, skin: 0xb98263, bare: true, hair: 0x2b2320 }, { shirt: 0xeceae4, vest: 0x39424f, skin: 0xc79173, bare: true, hair: 0x8b8a86, shades: false }, { shirt: 0x17213a, vest: 0x59616e, skin: 0xb57c5d, cap: 0x101830 }];
  const hands = [[[0.3, 0.16, -0.16], [0.36, 0.3, 0.1]], [[0.38, 0.22, -0.1], [0.34, 0.16, 0.13]], [[0.4, 0.24, -0.08], [0.3, 0.12, 0.17]]];
  const crew = looks.map((l, i) => sailor({ hands: hands[i], ...l }, tilt, 'lo'));
  mergeStatic(tilt, new Set([...main.sides, ...jib.sides, ...Object.values(sheets), stick]));
  const crewX = [1.55, 2.35, 3.0], crewY = [1, 1, 1];

  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  let sideNow = 1, simple = false;
  for (const m of tilt.children) if (m.isMesh && !Object.values(sheets).includes(m) && m !== stick) { m.updateMatrix(); m.matrixAutoUpdate = false; }
  return {
    group: root, tilt,
    // b: estado de sim.Boat; t: tempo em segundos
    // calm: barco longe ou aparelho lento, as velas só se refazem de vez em quando
    detail(level) {
      const q = level > 1 && o.player ? 'hi' : level < 1 && !o.player ? 'min' : 'lo'; for (const c of crew) c.userData.detail(q); simple = level < 1;
      for (const m of [...main.sides, ...jib.sides]) { const b = simple ? null : m.userData.bump ??= m.material.bumpMap; if (m.material.bumpMap !== b) { m.userData.bump ??= m.material.bumpMap; m.material.bumpMap = b; m.material.needsUpdate = true; } }   // sem relevo do pano nos aparelhos lentos
    },
    dispose() { root.removeFromParent(); root.traverse(x => { if (!x.isMesh || x.material === crewMat) return; x.geometry.dispose(); for (const k of ['map']) if (x.material[k] && Object.values(M).indexOf(x.material) < 0) x.material[k].dispose(); }); for (const c of crew) c.userData.dispose(); },
    update(b, t, dt, calm = false) {
      sideNow += Math.max(-dt * 2.6, Math.min(dt * 2.6, b.tack - sideNow));   // a retranca passa de um bordo ao outro
      const side = sideNow >= 0 ? 1 : -1;
      const pass = Math.abs(sideNow);                        // 1 = assente; 0 = a meio da passagem
      const beta = b.boom * pass + 0.02, flap = b.capsize > 0 ? 0 : Math.min(1, (b.luff ? (b.hold ? 0.85 : 0.45) : 0) + (1 - pass) * 0.8);
      for (const k in sheets) sheets[k].visible = !(simple && !o.player);
      if (!calm) updateSail(main, false, beta, side, flap, t);
      const jbeta = Math.min(1.45, b.boom * 0.85 + 0.12) * pass + 0.02;
      if (!calm) updateSail(jib, true, jbeta, side, flap, t + 1.3);
      boom.rotation.y = -side * beta;
      // escotas
      const end = C.set(side * Math.sin(beta) * 3.15, 0.85, 3.93 - MID - Math.cos(beta) * 3.15);
      place(sheets.ms1, end, A.copy(P(0.66, 0, centre(0.66) + 0.02)));
      place(sheets.ms2, A.copy(end).setY(0.83), B.copy(P(0.72, side * 0.3, deckZ(0.72, 0.3) + 0.02)));
      const mid = new THREE.Vector3(side * Math.sin(beta) * 1.65, 0.84, 3.93 - MID - Math.cos(beta) * 1.65);
      place(sheets.ms3, end, mid);
      place(sheets.ms4, mid, A.copy(P(2.4, 0, -0.07)));
      sailPoint(A, true, 1, 0, jbeta, side, flap, t);
      place(sheets.j1, A, B.copy(P(2.37, side * 0.71, deckZ(2.37, 0.71) + 0.02)));
      place(sheets.j2, B, A.copy(P(2.0, side * 0.4, 0.05)));
      // leme e patilhão
      rudder.rotation.y += (b.rudder * 0.55 - rudder.rotation.y) * Math.min(1, dt * 8);
      board.rotation.x = -(1 - b.board) * 1.02;
      // tripulação: a barlavento, faz prancha conforme o vento
      const hike = b.hike * pass;
      crew.forEach((c, i) => {
        const want = b.capsize > 0 ? -side : side;            // lado de barlavento = oposto à retranca
        crewY[i] += Math.max(-dt * 1.9, Math.min(dt * 1.9, want - crewY[i]));
        const x = crewX[i], w = beam(x) - 0.2;
        const inboard = b.hike < 0.12 && i === 2 ? 0.35 : 1;
        const y = -crewY[i] * w * inboard;                    // y do modelo: negativo = estibordo
        const lift = (1 - Math.abs(crewY[i])) * 0.12;
        c.position.copy(P(x, y, deckZ(x, Math.min(w, Math.abs(y))) + 0.04 + lift + (inboard < 1 ? -0.12 : 0)));
        c.rotation.y = crewY[i] >= 0 ? 0 : Math.PI;           // viradas para sotavento
        c.userData.upper.rotation.z = hike * (i === 2 ? 0.75 : 0.62) - 0.08 + Math.sin(t * 1.3 + i * 2) * 0.015;
        c.userData.upper.rotation.y = Math.sin(t * 0.43 + i * 1.7) * 0.10 * (1 - hike * 0.5);
        // olhos na proa e nas velas, cabeça direita mesmo com o corpo na prancha
        const hd = c.userData.head.rotation, sg = crewY[i] >= 0 ? -1 : 1; hd.order = 'YZX'; hd.y = sg * (0.55 + 0.35 * Math.sin(t * 0.31 + i * 2.1)); hd.z = -c.userData.upper.rotation.z * 0.8 * Math.cos(hd.y) + 0.05; hd.x = -c.userData.upper.rotation.z * 0.8 * Math.sin(hd.y);
      });
      // cana e extensão até à mão do timoneiro
      const th = rudder.rotation.y;
      A.set(Math.sin(th) * 0.93, 0.49, 0.93 - MID + Math.cos(th) * 0.93);
      const helm = crew[0];
      B.set(0.32, 0.36, 0).applyEuler(helm.rotation).add(helm.position);
      place(stick, A, B);
      const u = helm.userData.upper;
      u.updateMatrix(); helm.updateMatrix();
      helm.userData.hands[crewY[0] >= 0 ? 0 : 1].copy(B).applyMatrix4(helm.matrix.clone().invert()).applyMatrix4(u.matrix.clone().invert());
      helm.userData.pose();
      // galhardete
      flag.rotation.y = Math.atan2(Math.sin(b.awa), -Math.cos(b.awa)) + Math.sin(t * 9) * 0.12;
      // adorno: para sotavento (mesmo lado da retranca)
      tilt.rotation.z = -side * b.heel * pass;
    },
    side: () => (sideNow >= 0 ? 1 : -1),
    onboard(v) { crew[0].userData.upper.visible = !v; },
  };
}
