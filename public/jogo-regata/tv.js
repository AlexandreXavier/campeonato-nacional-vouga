// Grafismo de transmissão: etiqueta com vela, nome e velocidade por cima dos barcos e linhas de vantagem sobre a água.
// Só lê o estado da regata.
import * as THREE from 'three';
import { KN, TIME_SCALE, MARK_W, MARK_L, wrap } from './sim.js';

const ME = '#66be7b', HIM = '#ff7a3d';
export function makeTV(canvas, ocean) {
  const g = canvas.getContext('2d'), v = new THREE.Vector3(), a = new THREE.Vector3(), b2 = new THREE.Vector3();
  let zones = [], W = 0, H = 0, R = 1, axis = 0, ready = false, gap = 0, secs = 0, tick = 0, pair = null, alpha = 0;
  const F = (px, w = 600) => `${w} ${px}px "Oswald", "Arial Narrow", sans-serif`;
  const project = (cam, x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 && v.z > -1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; };
  function flag(x, y, w, h) { g.fillStyle = '#0b6b3a'; g.fillRect(x, y, w * 0.4, h); g.fillStyle = '#d8141c'; g.fillRect(x + w * 0.4, y, w * 0.6, h); g.fillStyle = '#f2c80f'; g.beginPath(); g.arc(x + w * 0.4, y + h / 2, h * 0.22, 0, 7); g.fill(); }
  // rival com quem se compara: o que vai à frente ou, se fores em primeiro, o segundo
  function rival(race) { const o = race.standings(), i = o.findIndex(q => q.player); return o[i === 0 ? 1 : i - 1]; }
  return {
    avoid(list) { zones = list; },
    resize(w, h, most = 2) { W = w; H = h; R = Math.min(devicePixelRatio, most); canvas.width = w * R; canvas.height = h * R; },
    clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); ocean.u.uLad.value[0].w = ocean.u.uLad.value[1].w = 0; ready = false; alpha = 0; },
    draw(race, views, cam, camMode, dt) {
      g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H);
      let bar = null; const me = race.player, him = rival(race), small = W < 760, k = small ? 0.78 : Math.min(1.15, Math.max(0.85, H / 800));
      // --- linhas de vantagem: perpendiculares à direção da próxima baliza, para baterem certo com a classificação ---
      const leg = race.course[me.leg], mk = leg === 'W' ? MARK_W : leg === 'L' ? MARK_L : { x: 0, z: 0 }, near = him && me.leg === him.leg ? him : me;
      const mx = mk.x - (me.x + near.x) / 2, mz = mk.z - (me.z + near.z) / 2, togo = Math.hypot(mx, mz), want = Math.atan2(mx, -mz);
      axis = ready ? axis + wrap(want - axis) * Math.min(1, dt * 0.8) : want; ready = true;
      const ax = Math.sin(axis), az = -Math.cos(axis), prog = q => q.x * ax + q.z * az;
      const ok = him && race.t > 0 && me.started && him.started && me.leg === him.leg && me.sub === him.sub && me.finish === null && togo > 26 && Math.hypot(me.x - him.x, me.z - him.z) < 130;
      alpha += ((ok ? 1 : 0) - alpha) * Math.min(1, dt * 3);
      const L = ocean.u.uLad.value; ocean.u.uLadAx.value.set(ax, az); if (ok || alpha > 0.02) { const o = ok ? him : pair?.him; if (o) { L[0].set(me.x, me.z, prog(me), alpha); L[1].set(o.x, o.z, prog(o), alpha); } } if (!ok && alpha < 0.02) L[0].w = L[1].w = 0;
      if (ok) pair = { him };
      tick -= dt; if (ok && tick <= 0) { tick = 0.25; gap = race.remaining(him) - race.remaining(me); const chase = gap > 0 ? him : me; secs = Math.abs(gap) / Math.max(0.8, chase.speed * TIME_SCALE * 0.72); }
      if (ok && Math.abs(gap) > 1.5 && camMode !== 2) {
        // cota entre as duas linhas, ao lado do barco que vai atrás
        const lead = gap > 0 ? me : him, back = gap > 0 ? him : me, px = -az, pz = ax, side = Math.sign((back.x - lead.x) * px + (back.z - lead.z) * pz) || 1, s = lead.x * px + lead.z * pz + side * Math.min(9, Math.abs((back.x - lead.x) * px + (back.z - lead.z) * pz) * 0.5 + 3), pl = prog(lead), pb = prog(back);
        const A = project(cam, ax * pl + px * s, 0.1, az * pl + pz * s), B = project(cam, ax * pb + px * s, 0.1, az * pb + pz * s);
        if (A && B && Math.hypot(A[0] - B[0], A[1] - B[1]) < 900) {
          g.globalAlpha = alpha; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(...A); g.lineTo(...B); for (const [x, y] of [A, B]) { g.moveTo(x - 7, y); g.lineTo(x + 7, y); } g.stroke();
          const t1 = `${lead.name.toUpperCase()} LIDERA `, t2 = `${Math.abs(gap).toFixed(0)} m `, t3 = `${secs.toFixed(1)} s`; g.font = F(15 * k); const w = g.measureText(t1 + t2 + t3).width + 18;
          const T = A[1] < B[1] ? A : B; let x = Math.min(W - w - (small ? 8 : 235), Math.max(small ? 8 : 185, T[0] + 12)), y = Math.min(H - (small ? 330 : 235), Math.max(small ? 240 : 125, T[1] - 32 * k)); if (W < H && small) { x = (W - w) / 2; y = 212; } else if (H < 500) { x = (W - w) / 2; y = 58; }   // telemóvel: sítio fixo, longe da tripulação
          bar = [x, y, w, 25 * k];
          g.fillStyle = 'rgba(2,12,34,.78)'; g.fillRect(x, y, w, 25 * k); g.textBaseline = 'middle'; g.textAlign = 'left'; let q = x + 9; const my = y + 13.5 * k;
          for (const [t, c] of [[t1, '#e8eef2'], [t2, '#fff'], [t3, '#ffd34d']]) { g.fillStyle = c; g.fillText(t, q, my); q += g.measureText(t).width; } g.globalAlpha = 1;
        }
      }
      // --- etiquetas ---
      const list = race.boats.map((b, i) => ({ b, i, d: cam.position.distanceTo(a.set(b.x, 3, b.z)) })).filter(q => q.d < 170 && !(q.b.player && (camMode === 0 || camMode === 2))).sort((p, q) => (q.b === him) - (p.b === him) || q.b.player - p.b.player || p.d - q.d), taken = zones.slice();
      let full = 0;
      for (const { b, i, d } of list) {
        const vw = views[i]; b2.set(0, 8.75, 0.79); vw.tilt.localToWorld(b2); const p = project(cam, b2.x, b2.y, b2.z); if (!p || p[0] < -60 || p[0] > W + 60 || p[1] < -30 || p[1] > H) continue;
        const col = b.player ? ME : b === him ? HIM : '#8cc4ee', big = (b.player || b === him || full < 2) && d < 110 && !(small && !(b.player || b === him));
        const s = k * Math.max(0.8, Math.min(1, 46 / d + 0.45)), name = b.name.toUpperCase(); g.font = F(12 * s, 500); const nw = g.measureText(name).width; g.font = F(15 * s); const sw = g.measureText(b.sail || 'POR 108').width;
        const w = big ? Math.max(104 * s, nw + 18 * s, sw + 46 * s) : nw + 16 * s, h = (big ? 62 : 20) * s, x = Math.min(W - w - 4, Math.max(4, p[0] - w / 2)); let y = Math.max(4, p[1] - h - 14 * s);   // mastro acima do ecrã: a etiqueta fica inteira
        if (bar && x < bar[0] + bar[2] + 4 && x + w + 4 > bar[0] && y < bar[1] + bar[3] + 4 && y + h + 4 > bar[1]) y = bar[1] + bar[3] + 5;   // desvia-se da faixa
        if (taken.some(t => x < t[0] + t[2] + 4 && x + w + 4 > t[0] && y < t[1] + t[3] + 4 && y + h + 4 > t[1])) continue; taken.push([x, y, w, h]); if (big) full++;
        g.strokeStyle = col; g.lineWidth = 2; if (p[1] > y + h) { g.beginPath(); g.moveTo(p[0], y + h); g.lineTo(p[0], p[1]); g.stroke(); } g.fillStyle = 'rgba(2,12,34,.80)'; g.fillRect(x, y, w, h); g.fillStyle = col; g.fillRect(x, y + h - 2.5, w, 2.5);
        g.textBaseline = 'middle'; g.textAlign = 'left';
        if (big) { flag(x + 8 * s, y + 7 * s, 21 * s, 14 * s); g.fillStyle = '#fff'; g.font = F(15 * s); g.fillText(b.sail || 'POR 108', x + 35 * s, y + 15 * s); g.fillStyle = '#b9cbd6'; g.font = F(11.5 * s, 500); g.fillText(name, x + 8 * s, y + 29 * s); g.fillStyle = '#fff'; g.font = F(23 * s); const t = (b.speed / KN).toFixed(1); g.fillText(t, x + 8 * s, y + 47 * s); const tw = g.measureText(t).width; g.font = F(12 * s, 500); g.fillText('nós', x + 12 * s + tw, y + 50 * s); }
        else { g.fillStyle = '#fff'; g.font = F(12 * s, 500); g.fillText(name, x + 8 * s, y + h / 2); }
      }
    },
  };
}
