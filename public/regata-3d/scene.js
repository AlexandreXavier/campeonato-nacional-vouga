// The same hull, rigging and crew as Jogo. SAIL supplies the local terrain and wave spectrum.
import * as T from '../jogo-regata/three.module.min.js';
import { makeBoat } from '../jogo-regata/boat.js';
import { Agua, Ondas, sol, HORIZONTE, fazerCeu } from './agua.js';
import { fazerTerra } from './terra.js';
const D = Math.PI / 180,
  V = T.Vector3;
export async function create(canvas, signal) {
  const banks = await fetch('/regata-3d/margem.json', { signal }).then((r) => r.json());
  if (signal.aborted) return;
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(47, 1, 0.12, 18000);
  const light = { uSol: { value: new V() }, uWeather: { value: new V() } },
    sun = new T.DirectionalLight(0xffefd3, 2.4);
  const shadows = canvas.clientWidth >= 940 && navigator.hardwareConcurrency >= 8;
  gl.shadowMap.enabled = shadows;
  sun.castShadow = shadows;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 476, far: 524 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  const waves = new Ondas(),
    water = new Agua(light, waves, 90, 120);
  const land = fazerTerra(banks, [-355, 2750], canvas.clientWidth < 800);
  const sky = fazerCeu(light);
  scene.fog = new T.FogExp2(HORIZONTE, 1 / 5100);
  scene.add(sky, new T.HemisphereLight(0xd8efff, 0xa18f78, 1.95), sun, sun.target, water.malha, land);
  const marks = [],
    boats = new Map(),
    tmp = new V();
  let ratio = Math.min(1.5, devicePixelRatio),
    last = 0,
    count = 0,
    ms = 0,
    quality = 1,
    slow = 0;
  function buoy(i) {
    const g = new T.Group(),
      m = new T.MeshStandardMaterial({ color: i < 2 ? 0xff4725 : 0xffa009 });
    g.add(new T.Mesh(new T.CylinderGeometry(0.66, 0.93, 1.95, 16), m));
    const band = new T.Mesh(
      new T.CylinderGeometry(0.735, 0.775, 0.25, 16),
      new T.MeshStandardMaterial({ color: 0xffffff }),
    );
    band.position.y = 0.35;
    g.add(band);
    scene.add(g);
    return g;
  }
  const eye = new V(),
    aim = new V(),
    target = new V();
  function project([x, y], h = 0) {
    tmp.set(x, h, -y).project(camera);
    return tmp.z > 1 || tmp.z < -1
      ? null
      : [(1 + tmp.x) * 0.5 * canvas.clientWidth, (1 - tmp.y) * 0.5 * canvas.clientHeight];
  }
  function draw(f) {
    const { w, h, rows, t, kn, dir, stamp, focus, cam, points, free, hero } = f;
    const before = performance.now(),
      dt = Math.max(0.016, Math.min(0.18, (before - last) / 1000));
    last = before;
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) gl.setSize(width, height, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const selected = rows.find((x) => x.sail === focus) || rows[0];
    const {
        p: [x, y],
        heading,
      } = selected,
      z = -y;
    const headingRad = heading * D,
      fx = Math.sin(headingRad),
      fz = -Math.cos(headingRad);
    waves.mover(dir, kn, t);
    light.uSol.value.copy(sol(stamp, -8.7438, 40.6181));
    const elevation = light.uSol.value.y;
    const cover = Math.min(0.82, 0.16 + kn * 0.021);
    light.uWeather.value.set(Math.sin(dir * D) * t * kn * 0.00005, -Math.cos(dir * D) * t * kn * 0.00005, cover);
    sun.intensity = 2.25 * Math.max(0.13, elevation + 0.32);
    light.uSol.value.y = Math.max(0.09, elevation);
    light.uSol.value.normalize();
    scene.fog.density = (1 + Math.max(0, kn - 12) / 32) / 5300;
    target.set(x, 2.8, z);
    sun.position.copy(light.uSol.value).multiplyScalar(500).add(target);
    sun.target.position.copy(target);
    for (const [id, b] of boats)
      if (!rows.some((r) => r.sail === id)) {
        b.dispose();
        boats.delete(id);
      }
    for (const r of rows) {
      let b = boats.get(r.sail);
      if (!b) {
        b = makeBoat({
          color: parseInt(r.color.slice(1), 16),
          label: r.name,
          number: r.sail.replace('-', ' '),
          wood: r.year < 1970,
          deck: '#efdfc0',
          player: false,
        });
        if (shadows)
          b.group.traverse((m) => {
            if (m.isMesh) m.castShadow = m.receiveShadow = true;
          });
        b.detail(quality);
        scene.add(b.group);
        boats.set(r.sail, b);
      }
      const [bx, by] = r.p,
        angle = r.heading * D;
      const sway = waves.altura(bx, -by);
      b.group.position.set(bx, sway, -by);
      b.group.rotation.set(
        (waves.altura(bx - Math.sin(angle) * 2, -by + Math.cos(angle) * 2) -
          waves.altura(bx + Math.sin(angle) * 2, -by - Math.cos(angle) * 2)) *
          0.23,
        Math.PI - angle,
        sway * 0.17,
      );
      const trueAngle = (dir - r.heading) * D,
        awa = Math.atan2(kn * Math.sin(trueAngle), kn * Math.cos(trueAngle) + r.kn);
      b.update(
        {
          awa,
          tack: Math.sin(awa) > 0 ? 1 : -1,
          boom: Math.max(0.09, Math.min(1.46, Math.abs(awa) * 0.52)),
          heel: r.heel * D,
          hike: Math.min(1, r.heel / 16),
          rudder: 0.08 * Math.sin(t * 0.84),
          board: 1,
          luff: Math.abs(awa) < 0.29,
          capsize: 0,
        },
        t,
        dt,
        false,
      );
      b.onboard(cam === 4 && r === selected && !hero);
    }
    points.forEach(([x, y], i) => {
      const m = (marks[i] ??= buoy(i));
      m.visible = true;
      m.position.set(x, 0.59 + waves.altura(x, -y), -y);
    });
    marks.slice(points.length).forEach((m) => (m.visible = false));
    const narrow = Math.max(1, 1.16 / camera.aspect);
    const around = (angle, d, up) => eye.set(x + Math.sin(angle) * d, up, z - Math.cos(angle) * d);
    const mode = cam === 0 ? [2, 3, 1, 4, 2, 5][Math.floor(t / 13) % 6] : cam;
    if (hero) {
      around(
        headingRad + 2.25 + Math.sin(t * 0.043) * 0.33,
        13 * Math.min(narrow, 1.65),
        3.7 + Math.sin(t * 0.13) * 0.45,
      );
      target.y = w < 720 ? 1.45 : 3.85;
      const right = new V().subVectors(target, eye).cross(camera.up).normalize();
      target.addScaledVector(right, w > 720 ? -3.5 : 0);
    } else if (mode === 1) {
      const cx = rows.reduce((a, b) => a + b.p[0], 0) / rows.length,
        cy = rows.reduce((a, b) => a + b.p[1], 0) / rows.length;
      const extent = Math.max(36, ...rows.map((r) => Math.hypot((cx - r.p[0]) / camera.aspect, cy - r.p[1])));
      eye.set(cx, extent * 2.6, -cy + extent * 0.46);
      target.set(cx, 0, -cy);
    } else if (mode === 2)
      around(headingRad + 1.85 + Math.sin(t * 0.064) * 1.15, 18 * narrow, 8 + Math.sin(t * 0.17) * 3);
    else if (mode === 3) around(headingRad + Math.PI + 0.35, 12 * narrow, 4.7);
    else if (mode === 4) {
      eye.set(x - fx * 1.7 + fz * 0.63, 1.78 + waves.altura(x, z), z - fz * 1.7 - fx * 0.63);
      target.set(x + fx * 18, 2.6, z + fz * 18);
    } else if (mode === 5 || mode === 6) {
      const p =
        mode === 6
          ? points[0]
          : points.slice(2).reduce((a, b) => (Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b));
      eye.set(p[0] + 4, 2.5, -p[1] + 4);
      if (eye.distanceTo(target) > 75 && cam === 0) around(headingRad + 2, 15 * narrow, 3);
    } else around(free[0], free[1] * Math.cos(free[2]), 2 + free[1] * Math.sin(free[2]));
    camera.position.copy(eye);
    aim.copy(target);
    camera.lookAt(aim);
    water.mover(eye, dir, kn, dt);
    gl.render(scene, camera);
    if (dt > 0.068) slow++;
    else slow = Math.max(0, slow - 2);
    ms += performance.now() - before;
    if (++count >= 50) {
      if ((slow > 19 || ms / count > 34) && ratio > 0.65) {
        ratio = Math.max(0.6, ratio * 0.72);
        quality = 0;
        gl.shadowMap.enabled = false;
        for (const b of boats.values()) b.detail(quality);
      }
      slow = 0;
      count = 0;
      ms = 0;
    }
  }
  return {
    draw,
    project,
    dispose() {
      for (const b of boats.values()) b.dispose();
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose?.();
      });
      sun.shadow.dispose();
      gl.dispose();
    },
  };
}
