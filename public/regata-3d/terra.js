import * as THREE from "../jogo-regata/three.module.min.js";
const CHAO = 1.3;
const COR = { estrada: 9144966, areia: 14930854, mata: 6124610, relva: 8823895, campo: 10791014, cidade: 12827047, terra: 11118207 };
const RISCAS = [11743276, 2842531, 3112276, 14260767, 2372175];
const PAREDE = [16052196, 16250092, 15392715, 15197146, 15853266];
const pontos = (a) => Array.from({ length: a.length / 2 }, (_, i) => new THREE.Vector2(a[i * 2] / 10, a[i * 2 + 1] / 10));
const cor = (hex) => new THREE.Color(hex);
class Malha {
  pos = [];
  nor = [];
  cor = [];
  uv = [];
  idx = [];
  /** World axes: x east, y up, z south. */
  ponto(x, y, norte, n, c, u = 0, v = 0) {
    this.pos.push(x, y, -norte);
    this.nor.push(n[0], n[1], -n[2]);
    this.cor.push(c.r, c.g, c.b);
    this.uv.push(u, v);
    return this.pos.length / 3 - 1;
  }
  chapa(aneis, y, c) {
    const [fora, ...dentro] = aneis.map(pontos);
    if (!fora || fora.length < 3) return;
    if (THREE.ShapeUtils.isClockWise(fora)) fora.reverse();
    for (const d of dentro) if (!THREE.ShapeUtils.isClockWise(d)) d.reverse();
    const base = this.pos.length / 3;
    for (const p of [fora, ...dentro].flat()) this.ponto(p.x, y, p.y, [0, 1, 0], c);
    for (const t of THREE.ShapeUtils.triangulateShape(fora, dentro)) this.idx.push(base + t[0], base + t[1], base + t[2]);
  }
  rectangulo(x0, y0, x1, y1, alto, c) {
    this.chapa([[x0, y0, x1, y0, x1, y1, x0, y1].map((v) => v * 10)], alto, c);
  }
  parede(a, b, y0, y1, c, u = 0, uv = false) {
    const l = a.distanceTo(b) || 1;
    const n = [(b.y - a.y) / l, 0, -(b.x - a.x) / l];
    const [u0, u1, v] = uv ? [u, u + l, y1 - y0] : [0, 0, 0];
    const i = this.ponto(a.x, y0, a.y, n, c, u0, 0);
    this.ponto(b.x, y0, b.y, n, c, u1, 0);
    this.ponto(b.x, y1, b.y, n, c, u1, v);
    this.ponto(a.x, y1, a.y, n, c, u0, v);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  geometria(uv = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.cor, 3));
    if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}
function solo(m) {
  const g = new Malha();
  for (const [nome, lista] of Object.entries(m.chao)) for (const a of lista) g.chapa(a, nome === "areia" ? CHAO - 0.25 : CHAO, cor(COR[nome]));
  const longe = cor(8358492);
  g.rectangulo(3600, -11e3, 11e3, 11e3, CHAO, longe);
  g.rectangulo(-330, -11e3, 3600, -3600, CHAO, longe);
  g.rectangulo(-1480, -11e3, -700, -3600, CHAO, longe);
  g.rectangulo(-900, 3600, 3600, 11e3, CHAO, longe);
  const pedra = cor(9275507);
  for (const l of m.margem) {
    const p = pontos(l);
    for (let i = 1; i < p.length; i++) for (const [a, b] of [[p[i - 1], p[i]], [p[i], p[i - 1]]]) g.parede(a, b, -0.6, CHAO, pedra);
  }
  for (const a of m.bancos) g.chapa(a, 0.07, cor(12166777));
  const malha = new THREE.Mesh(g.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  malha.name = "solo";
  return malha;
}
function casas(m) {
  const paredes = new Malha();
  const telhados = new Malha();
  const sorte = (n) => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  m.edificios.forEach(([alto, riscas, planta], k) => {
    const p = pontos(planta);
    if (THREE.ShapeUtils.isClockWise(p)) p.reverse();
    const topo = CHAO + alto / 10;
    const clara = cor(PAREDE[Math.floor(sorte(k) * PAREDE.length)]);
    let andado = 0;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      const l = a.distanceTo(b);
      if (!riscas) paredes.parede(a, b, CHAO, topo, clara, andado, true);
      else {
        const n = Math.max(1, Math.round(l / 7));
        for (let j = 0; j < n; j++) {
          const c = cor(RISCAS[Math.floor(sorte(k * 31 + i * 7 + j) * RISCAS.length)]);
          paredes.parede(a.clone().lerp(b, j / n), a.clone().lerp(b, (j + 1) / n), CHAO, topo, c, 1e3, true);
        }
      }
      andado += l;
    });
    const telha = cor(alto > 75 ? 12169894 : sorte(k + 9) > 0.25 ? 11821119 : 10310200);
    const meio = p.reduce((s, q) => s.add(q), new THREE.Vector2()).divideScalar(p.length);
    const cruza = (a, b) => (a.x - meio.x) * (b.y - meio.y) - (a.y - meio.y) * (b.x - meio.x);
    const area = Math.abs(THREE.ShapeUtils.area(p));
    if (alto <= 75 && area < 700 && p.every((a, i) => cruza(a, p[(i + 1) % p.length]) > 0.5)) {
      const bico = Math.min(2.6, 0.9 + Math.sqrt(area) * 0.09);
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length];
        const l = a.distanceTo(b) || 1;
        const n = new THREE.Vector3((b.y - a.y) / l, 2.2, -(b.x - a.x) / l).normalize();
        const v = [n.x, n.y, n.z];
        const t = telhados.ponto(a.x, topo, a.y, v, telha);
        telhados.ponto(b.x, topo, b.y, v, telha);
        telhados.ponto(meio.x, topo + bico, meio.y, v, telha);
        telhados.idx.push(t, t + 1, t + 2);
      });
    } else telhados.chapa([planta], topo, telha);
  });
  const fachada = new THREE.MeshLambertMaterial({ vertexColors: true });
  fachada.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFachada;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFachada = uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vFachada;\nfloat faixa(float x, float de, float ate, float w) { return smoothstep(de - w, de + w, x) - smoothstep(ate - w, ate + w, x); }").replace(
      "#include <color_fragment>",
      `#include <color_fragment>
{
  vec2 w = max(fwidth(vFachada), vec2(0.001));
  bool pintada = vFachada.x > 900.0;
  float nitido = 1.0 - smoothstep(0.35, 1.4, max(w.x, w.y));
  float janela = faixa(fract(vFachada.x / 3.2) * 3.2, 1.1, 2.2, w.x) * faixa(mod(vFachada.y, 2.9), 1.0, 2.2, w.y) * step(0.9, vFachada.y);
  if (pintada) {
    float r = abs(fract((vFachada.x - 1000.0) / 0.62) - 0.5) * 2.0;
    float risca = mix(0.5, smoothstep(0.5 - w.x * 1.7, 0.5 + w.x * 1.7, r), 1.0 - smoothstep(0.25, 0.7, w.x));
    diffuseColor.rgb = mix(vec3(0.98, 0.96, 0.92), diffuseColor.rgb, risca);
    janela *= 0.75;
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.13, 0.17), janela * mix(0.35, 0.85, nitido));
}`
    );
  };
  return [new THREE.Mesh(paredes.geometria(true), fachada), new THREE.Mesh(telhados.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true }))];
}
function arvores(m, passo) {
  const g = new THREE.IcosahedronGeometry(0.5, 0);
  const n = Math.floor(m.arvores.length / 3 / passo);
  const malha = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ flatShading: true }), n);
  const [mat, q, p, e] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < n; i++) {
    const [x, y, h] = [0, 1, 2].map((k) => m.arvores[i * 3 * passo + k] / 10);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4);
    malha.setMatrixAt(i, mat.compose(p.set(x, CHAO + h * 0.48, -y), q, e.set(h * 0.95, h, h * 0.95)));
    malha.setColorAt(i, cor([4941110, 5861436, 4151861, 6715711][i % 4]));
  }
  return malha;
}
function referencias(m, farol) {
  const g = new Malha();
  const betao = cor(13223613);
  if (m.ponte.length >= 4) {
    const eixo = pontos(m.ponte);
    const [a, b] = [eixo[0], eixo.at(-1)];
    const comprido = a.distanceTo(b);
    const d = b.clone().sub(a).divideScalar(comprido);
    const lado = new THREE.Vector2(-d.y, d.x);
    const alto = (s) => CHAO + 12.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.6;
    const N = 28;
    const em = (s, l) => a.clone().addScaledVector(d, s * comprido).addScaledVector(lado, l);
    for (let i = 0; i < N; i++) {
      const [s, t] = [i / N, (i + 1) / N];
      const quatro = (x, n) => {
        const k = x.map(([u, l, y]) => {
          const q = em(u, l);
          return g.ponto(q.x, y, q.y, n, betao);
        });
        g.idx.push(k[0], k[1], k[2], k[0], k[2], k[3], k[2], k[1], k[0], k[3], k[2], k[0]);
      };
      const [h, j] = [alto(s), alto(t)];
      quatro([[s, -9, h, 0], [t, -9, j, 0], [t, 9, j, 0], [s, 9, h, 0]], [0, 1, 0]);
      for (const l of [-9, 9]) quatro([[s, l, h - 1.4, 0], [t, l, j - 1.4, 0], [t, l, j + 0.9, 0], [s, l, h + 0.9, 0]], [lado.x * Math.sign(l), 0, lado.y * Math.sign(l)]);
      if (i % 2 === 1 && i < N - 1) for (const l of [-5, 5]) {
        const c = em(s, l);
        const canto = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2(c.x + x, c.y + y));
        canto.forEach((q, k) => g.parede(q, canto[(k + 1) % 4], -1, h - 1, betao));
      }
    }
  }
  const [fx, fy] = farol;
  const banda = [cor(15920870), cor(11680302)];
  const G = 20;
  for (let k = 0; k < 9; k++) {
    const raio = (h) => 4.6 - h / 62 * 2;
    const [y0, y1] = [k / 9 * 58, (k + 1) / 9 * 58];
    for (let j = 0; j < G; j++) {
      const [t, u] = [j / G * Math.PI * 2, (j + 1) / G * Math.PI * 2];
      const n = (x) => [Math.cos(x), 0, Math.sin(x)];
      const q = ([x, y]) => g.ponto(fx + Math.cos(x) * raio(y), CHAO + y, fy + Math.sin(x) * raio(y), n(x), banda[k % 2]);
      const i = q([t, y0]);
      q([u, y0]);
      q([u, y1]);
      q([t, y1]);
      g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  }
  const topo = Array.from({ length: 12 }, (_, j) => new THREE.Vector2(fx + 1.8 * Math.cos(j / 12 * Math.PI * 2), fy + 1.8 * Math.sin(j / 12 * Math.PI * 2)));
  topo.forEach((q, j) => g.parede(q, topo[(j + 1) % 12], CHAO + 58, CHAO + 62, banda[1]));
  return new THREE.Mesh(g.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true }));
}
function fazerTerra(m, farol, leve) {
  const g = new THREE.Group();
  g.add(solo(m), ...casas(m), arvores(m, leve ? 3 : 1), referencias(m, farol));
  g.traverse((o) => {
    o.matrixAutoUpdate = false;
  });
  return g;
}
export {
  fazerTerra
};
