import * as THREE from "../jogo-regata/three.module.min.js";
const HORIZONTE = new THREE.Color(0.56, 0.72, 0.83);
const CEU = (
  /* glsl */
  `
uniform vec3 uSol;
uniform vec3 uWeather;
vec3 ceu(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(vec3(0.56, 0.72, 0.83), vec3(0.075, 0.215, 0.52), 1.0 - exp(-h * 3.2));
  float s = max(dot(d, uSol), 0.0);
  float dusk = 1.0 - smoothstep(0.08, 0.4, uSol.y);
  c = mix(c, vec3(0.89,0.50,0.31), dusk * exp(-h * 5.0) * (0.18 + s * 0.63));
  return c + vec3(1.0, 0.86, 0.62) * (0.22 * pow(s, 24.0) + 0.10 * pow(s, 5.0));
}`
);
function sol(epoch, lng, lat) {
  const R = Math.PI / 180;
  const d = epoch / 86400 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * R;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R;
  const e = 23.439 * R;
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const h = (280.46062 + 360.98564737 * d + lng) * R - ra;
  const f = lat * R;
  const alto = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(h));
  const az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(h));
  return new THREE.Vector3(Math.cos(alto) * Math.sin(az), Math.sin(alto), -Math.cos(alto) * Math.cos(az));
}
const ONDAS = [[1.7, 0.011, 24], [2.6, 0.018, -31], [3.7, 0.026, 12], [5.3, 0.032, -14], [7.4, 0.03, 33], [10.3, 0.024, -4]];
class Ondas {
  /** x, z, wave number, amplitude */
  a = ONDAS.map(() => new THREE.Vector4());
  /** Radians now, wrapped. */
  f = new Float32Array(ONDAS.length);
  /** `de`: where the wind comes from, degrees. `s`: real seconds, never the replay's. */
  mover(de, kn, s) {
    const forca = Math.min(1.7, (kn / 11) ** 1.4);
    ONDAS.forEach(([l, amp, desvio], i) => {
      const k = 2 * Math.PI / l;
      const r = (de + 180 + desvio) * Math.PI / 180;
      this.a[i].set(Math.sin(r), -Math.cos(r), k, amp * forca);
      this.f[i] = (Math.sqrt(9.81 * k) * s + i * 1.7) % (2 * Math.PI);
    });
  }
  altura(x, z) {
    let y = 0;
    this.a.forEach((o, i) => y += o.w * Math.sin(o.z * (o.x * x + o.y * z) - this.f[i]));
    return y;
  }
}
function encrespado() {
  const N = 256;
  const dados = new Uint8Array(N * N * 4);
  let a = 1234567;
  const r = () => (a = Math.imul(a, 1103515245) + 12345 >>> 0) / 4294967296;
  const ondas = Array.from({ length: 46 }, () => {
    const k = 2 + Math.floor(r() ** 1.6 * 26);
    const t2 = r() * Math.PI * 2;
    const [kx, ky] = [Math.round(k * Math.cos(t2)), Math.round(k * Math.sin(t2))];
    return { kx, ky, f: r() * Math.PI * 2, amp: 1 / Math.max(2, Math.hypot(kx, ky)) ** 0.55 };
  });
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let [sx, sy, h] = [0, 0, 0];
      for (const o of ondas) {
        const f = (o.kx * x + o.ky * y) / N * Math.PI * 2 + o.f;
        const n = Math.hypot(o.kx, o.ky) || 1;
        sx += o.amp * o.kx * Math.cos(f) / n;
        sy += o.amp * o.ky * Math.cos(f) / n;
        h += o.amp * Math.sin(f);
      }
      const i = (y * N + x) * 4;
      dados[i] = 128 + Math.max(-127, Math.min(127, sx * 32));
      dados[i + 1] = 128 + Math.max(-127, Math.min(127, sy * 32));
      dados[i + 2] = 128 + Math.max(-127, Math.min(127, h * 30));
      dados[i + 3] = 255;
    }
  const t = new THREE.DataTexture(dados, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
function fazerCeu(luz) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.ShaderMaterial({
      uniforms: luz,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `${CEU}
varying vec3 vD;
void main() {
  vec3 d = normalize(vD);
  vec3 c = ceu(d);
  // Thin, wind-driven cloud streaks. Keep the more expensive noise out of the water shader.
  vec2 p = (d.xz / (0.09 + max(0.0, d.y)) + uWeather.xy) * vec2(1.7, 3.2);
  float field = 0.0;
  float amplitude = 0.49;
  for (int i = 0; i < 5; i++) {
    vec2 k = floor(p);
    vec2 f = fract(p);
    f = f*f*(3.0-2.0*f);
    vec4 n = fract(sin(dot(k,vec2(1.0,157.0)) + vec4(0.,1.,157.,158.)) * 43758.5453);
    field += amplitude * mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
    p = mat2(1.62,1.21,-1.21,1.62)*p + 3.7;
    amplitude *= 0.5;
  }
  float a = smoothstep(0.67,0.92,field + 0.28*uWeather.z) * smoothstep(0.01,0.28,d.y);
  c = mix(c, mix(vec3(0.98,0.78,0.64),vec3(0.90,0.94,1.0),smoothstep(0.10,0.36,uSol.y)), 0.61*a);
  c += vec3(6.0, 5.4, 4.4) * smoothstep(0.99990, 0.99997, dot(d, uSol));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`
    })
  );
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}
class Agua {
  malha;
  u;
  constructor(luz, ondas, aneis, gomos) {
    const pos = [0, 0, 0];
    const idx = [];
    for (let i = 0; i < aneis; i++) {
      const r = 0.6 * (14e3 / 0.6) ** (i / (aneis - 1));
      for (let j = 0; j < gomos; j++) {
        const t = (j + i % 2 / 2) / gomos * Math.PI * 2;
        pos.push(r * Math.cos(t), 0, r * Math.sin(t));
        const [a, b] = [1 + i * gomos + j, 1 + i * gomos + (j + 1) % gomos];
        if (!i) idx.push(0, b, a);
        else idx.push(a - gomos, b - gomos, a, b - gomos, b, a);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.u = {
      ...luz,
      uOnda: { value: ondas.a },
      uFase: { value: ondas.f },
      uCentro: { value: new THREE.Vector2() },
      uDeriva: { value: new THREE.Vector2() },
      uRugas: { value: encrespado() },
      uForca: { value: 1 }
    };
    this.malha = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        side: THREE.DoubleSide,
        vertexShader: (
          /* glsl */
          `
uniform vec4 uOnda[${ONDAS.length}];
uniform float uFase[${ONDAS.length}];
uniform vec2 uCentro;
varying vec3 vP;
varying vec2 vS;
void main() {
  vec2 p = position.xz + uCentro;
  float r = length(position.xz);
  float y = 0.0; vec2 s = vec2(0.0);
  for (int i = 0; i < ${ONDAS.length}; i++) {
    vec4 o = uOnda[i];
    // A wave shorter than the mesh here would only flicker.
    float vale = 1.0 - smoothstep(8.0, 34.0, r * o.z * 0.35);
    float f = o.z * dot(o.xy, p) - uFase[i];
    y += vale * o.w * sin(f);
    s += vale * o.w * o.z * cos(f) * o.xy;
  }
  vP = vec3(p.x, y, p.y);
  vS = s;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`
        ),
        fragmentShader: (
          /* glsl */
          `
${CEU}
uniform sampler2D uRugas;
uniform vec2 uDeriva;
uniform float uForca;
varying vec3 vP;
varying vec2 vS;
void main() {
  vec3 v = cameraPosition - vP;
  float dist = length(v);
  v /= dist;
  vec2 p = vP.xz;
  float mancha = texture2D(uRugas, (p - uDeriva * 5.0) / 420.0).b + 0.6 * texture2D(uRugas, (p.yx - uDeriva.yx * 4.0) / 137.0).b;
  mancha = clamp((mancha - 0.8) * 2.2 + 0.5, 0.0, 1.0);
  float forca = uForca * mix(0.62, 1.3, mancha);
  vec2 s = vS;
  s += (texture2D(uRugas, (p - uDeriva * 0.55) / 4.3).rg - 0.5) * 0.30 * forca;
  s += (texture2D(uRugas, (p.yx + 7.0 - uDeriva.yx * 0.9) / 13.7).gr - 0.5) * 0.34 * forca;
  s += (texture2D(uRugas, (p + 31.0 - uDeriva * 1.3) / 47.0).rg - 0.5) * 0.24 * forca;
  vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
  // Seen edge-on, only the faces turned to the eye show: the mirror never looks below the horizon.
  float longe = smoothstep(60.0, 1500.0, dist);
  float c = max(dot(n, v), 0.02 + 0.10 * longe);
  float espelho = 0.02 + 0.98 * pow(1.0 - c, 5.0);
  espelho *= mix(1.0, 0.72, longe);
  vec3 r = reflect(-v, n);
  r.y = abs(r.y) + 0.05 + 0.13 * longe;
  vec3 fundo = mix(vec3(0.012, 0.072, 0.082), vec3(0.018, 0.115, 0.112), clamp(0.5 + vP.y * 3.0, 0.0, 1.0));
  fundo *= mix(1.12, 0.82, mancha);
  vec3 cor = mix(fundo, ceu(normalize(r)), espelho);
  // The sun on the ripples: small sparks near, a soft sheen far away.
  float brilho = max(dot(normalize(v + uSol), n), 0.0);
  cor += vec3(1.0, 0.93, 0.8) * mix(1.6 * pow(brilho, 900.0), 0.10 * pow(brilho, 90.0), longe);
  cor = mix(cor, vec3(0.56, 0.72, 0.83), 1.0 - exp(-pow(dist / 7500.0, 1.4)));
  gl_FragColor = vec4(cor, 1.0);
  #include <colorspace_fragment>
}`
        )
      })
    );
    this.malha.frustumCulled = false;
    this.malha.renderOrder = 5;
  }
  mover(camara, de, kn, dt) {
    this.u.uCentro.value.set(camara.x, camara.z);
    const r = (de + 180) * Math.PI / 180;
    const d = this.u.uDeriva.value;
    d.set(d.x + Math.sin(r) * dt, d.y - Math.cos(r) * dt);
    this.u.uForca.value = Math.min(1.5, 0.35 + kn / 17);
  }
}
export {
  Agua,
  HORIZONTE,
  Ondas,
  fazerCeu,
  sol
};
