// Regata: vento, maré, fundos, física do barco, regras e adversários. Sem three.js, corre também em Node.
// Mundo: x = leste, z = sul (norte = -z). Rumo psi em radianos de agulha (0 = norte, pi/2 = leste).
import { FROTA } from './frota.js';

export const D = Math.PI / 180;
export const KN = 0.514444;
export const TIME_SCALE = 1.4;                 // o jogo anda um pouco mais depressa que a ria
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const fwd = psi => ({ x: Math.sin(psi), z: -Math.cos(psi) });
export const bearing = (dx, dz) => Math.atan2(dx, -dz);
export function interp(x, xs, ys) {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1]));
  return ys[ys.length - 1];
}
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- Ria: margens e coroas (o mesmo cálculo está no shader da água) ----------
export const SHORE_W = -150, SHORE_E = 172, NORTH = -395, SOUTH = 170;
export const BANKS = [[78, -122, 30, 3.8], [-96, -186, 24, 3.6], [66, 62, 26, 3.5]]; // x, z, raio, quanto sobe
export function depth(x, z) {
  let d = Math.min(4.2, (x - SHORE_W) * 0.085, (SHORE_E - x) * 0.07);
  for (const [bx, bz, r, h] of BANKS) {
    const q = Math.hypot(x - bx, z - bz) / r;
    if (q < 1.4) d -= h * Math.exp(-q * q * 2.2);
  }
  return Math.max(0.15, d);
}

// ---------- Vento ----------
export class Wind {
  constructor(tws, seed) {
    this.r = rng(seed); this.tws = tws; this.base = -18 * D;      // nortada de NNW
    this.ph = [this.r() * 7, this.r() * 7, this.r() * 7];
    this.t = 0; this.puffs = [];
    for (let i = 0; i < 8; i++) this.puffs.push(this.newPuff(-320 + this.r() * 420));
  }
  newPuff(z) {
    const lull = this.r() < 0.3;
    return { x: -120 + this.r() * 260, z, r: 18 + this.r() * 26, k: lull ? -0.22 : 0.22 + this.r() * 0.18, shift: (this.r() - 0.5) * 18 * D };
  }
  get dir() {
    return this.base + 8 * D * Math.sin(this.t * 6.283 / 57 + this.ph[0]) + 4 * D * Math.sin(this.t * 6.283 / 29 + this.ph[1]);
  }
  get speed() { return this.tws * (1 + 0.07 * Math.sin(this.t * 6.283 / 41 + this.ph[2])); }
  step(dt) {
    this.t += dt;
    const v = this.speed * KN * 0.55, d = this.dir;
    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      p.x -= Math.sin(d) * v * dt; p.z += Math.cos(d) * v * dt;
      if (p.z > 150 || Math.abs(p.x) > 220) this.puffs[i] = this.newPuff(-320 - this.r() * 60);
    }
  }
  at(x, z) {
    let k = 1, dir = this.dir;
    for (const p of this.puffs) {
      const q = Math.hypot(x - p.x, z - p.z) / p.r;
      if (q < 1) { const w = (1 - q * q) ** 2; k += p.k * w; dir += p.shift * w; }
    }
    return { dir, kn: this.speed * k };
  }
}

// ---------- Polar estimada do Vouga (nós, a 12 nós de vento) ----------
const P_A = [0, 26, 34, 40, 45, 52, 60, 75, 90, 110, 135, 150, 165, 180];
const P_V = [0, 0.3, 2.9, 4.0, 4.5, 4.95, 5.25, 5.55, 5.75, 5.9, 5.45, 4.85, 4.35, 4.05];
export function polar(twaAbs, kn) {
  return interp(twaAbs / D, P_A, P_V) * interp(kn, [0, 3, 6, 9, 12, 16, 20, 26], [0, 0.32, 0.66, 0.87, 1, 1.12, 1.19, 1.24]);
}
export const bestTrim = awa => interp(awa / D, [0, 22, 30, 60, 90, 120, 150, 180], [4, 7, 11, 30, 48, 66, 80, 84]) * D;

// ---------- Barco ----------
export class Boat {
  constructor(o) {
    Object.assign(this, {
      id: 0, name: '', player: false, skill: 1, x: 0, z: 0, psi: -90 * D, speed: 0,
      rudder: 0, boom: 30 * D, sheet: 30 * D, autoTrim: true, boardDown: true, board: 1,
      heel: 0, hike: 0, tack: 1, penalty: 0, capsize: 0, overT: 0, grounded: false, luff: false,
      pilot: null, hold: false, lane: 0, lastTack: 0, tackSide: 1,
    }, o);
    this.twa = 0; this.awa = 0; this.aws = 0; this.windKn = 0; this.dirty = 0;
    this.leg = 0; this.sub = 0; this.started = false; this.ocs = false; this.finish = null; this.px = this.x; this.pz = this.z;
  }
  step(dt, wind, current, t) {
    const w = wind.at(this.x, this.z);
    const kn = w.kn * (1 - this.dirty);
    this.windKn = kn;
    this.twa = wrap(w.dir - this.psi);
    const a = Math.abs(this.twa);
    if (a > 4 * D && a < 176 * D) this.tack = Math.sign(this.twa);
    // vento aparente
    const vx = -Math.sin(w.dir) * kn * KN - Math.sin(this.psi) * this.speed;
    const vz = Math.cos(w.dir) * kn * KN + Math.cos(this.psi) * this.speed;
    this.aws = Math.hypot(vx, vz) / KN;
    this.awa = wrap(bearing(-vx, -vz) - this.psi);
    const aw = Math.abs(this.awa);
    // vela
    const best = bestTrim(aw);
    if (this.autoTrim) this.sheet = best;
    const wanted = this.hold ? Math.max(0, aw - 0.05) : Math.min(this.sheet, Math.max(aw, 4 * D));
    this.boom += clamp(wanted - this.boom, -1.3 * dt, 1.3 * dt);
    const err = (this.boom - best) / (34 * D);
    const trim = this.hold ? 0 : 1 - clamp(err * err, 0, 0.65);
    this.trim = trim;
    this.luff = this.hold || this.boom > aw - 7 * D || (this.boom - best) > 16 * D;
    // patilhão
    this.board += clamp((this.boardDown ? 1 : 0) - this.board, -dt / 1.2, dt / 1.2);
    // adornamento
    const power = (this.aws / 15) ** 2 * Math.sin(clamp(aw, 0, Math.PI * 0.86)) * (this.hold ? 0 : clamp(1 - (this.boom - best) / (30 * D), 0, 1.25));
    let need = power * 50;
    if (this.autoTrim) need = Math.min(need, 36);             // a tripulação folga nas rajadas
    this.hike += (clamp(need / 15, 0, 1) - this.hike) * Math.min(1, dt * 1.6);
    let heelT = clamp(need - this.hike * 13, 0, 48) * (0.75 + 0.25 * this.board);
    if (this.capsize > 0) heelT = 78;
    this.heel += (heelT * D - this.heel) * Math.min(1, dt * 1.8);
    if (this.heel > 34 * D && this.capsize <= 0) this.overT += dt; else this.overT = Math.max(0, this.overT - dt);
    if (this.overT > 4 && this.player) { this.capsize = 9; this.overT = 0; }
    // velocidade
    let target = polar(a, kn) * KN * trim * this.skill;
    if (a < 100 * D) target *= 0.55 + 0.45 * this.board;
    else if (a > 120 * D) target *= 1 + 0.06 * (1 - this.board);
    target *= 1 - clamp((this.heel / D - 20) * 0.012, 0, 0.3);
    if (this.penalty > 0) { this.penalty -= dt; target *= 0.45; }
    if (this.capsize > 0) { this.capsize -= dt; target = 0; }
    const tau = target > this.speed ? 3.2 : (a < 32 * D ? 2.6 : 4.5);
    this.speed += (target - this.speed) * Math.min(1, dt / tau);
    // leme
    const bite = 0.3 + 0.7 * clamp(this.speed / 1.6, 0, 1);
    this.psi = wrap(this.psi + this.rudder * 42 * D * bite * dt);
    this.speed *= 1 - 0.09 * Math.abs(this.rudder) * dt;
    // posição: proa, abatimento e corrente
    const leeway = (3 + 16 * (1 - this.board)) * D * clamp(1 - (a - 45 * D) / (100 * D), 0, 1);
    const course = this.psi - this.tack * leeway;
    const dp = depth(this.x, this.z);
    this.grounded = dp < 0.34 + 0.75 * this.board;
    if (this.grounded) this.speed *= Math.max(0, 1 - 3 * dt);
    const cur = current * KN * clamp(dp / 3.5, 0.2, 1) * (this.grounded ? 0 : 1);
    this.px = this.x; this.pz = this.z;
    const move = (this.speed + (this.grounded ? 0.12 : 0)) * TIME_SCALE * dt;
    const f = fwd(course);
    this.x += f.x * move;
    this.z += f.z * move - cur * TIME_SCALE * dt;
    this.x = clamp(this.x, SHORE_W + 6, SHORE_E - 6);
    this.z = clamp(this.z, NORTH, SOUTH);
  }
}

// ---------- Regata ----------
export const LINE = { a: { x: 30, z: 0 }, b: { x: -30, z: 0 } };   // barco da comissão a leste, bóia a oeste
export const MARK_W = { x: -4, z: -215 }, MARK_L = { x: 2, z: -42 };
// Barcos da frota real; o jogador é o Wonderful 50 e os adversários são sorteados entre os restantes.
const vela = b => b.sail.replace('-', ' ');
export const PLAYER = FROTA.find(b => b.name === 'Wonderful 50') || FROTA[0];
const OTHERS = FROTA.filter(b => b !== PLAYER);
// uma cor de casco por barco (o vinho fica para o jogador)
export const COLORS = [0x173a8a, 0xb5651d, 0x8d99a6, 0xc99a1c, 0x14503c, 0xe9e4d8, 0x1f6f8b, 0x1b1e24, 0x2f7d4f, 0x9fc3e0, 0x3b2f7a, 0xd98c2b, 0x0f5c63, 0xb7c4a0, 0x55606e, 0x2458c5, 0xcbb892, 0x0b2545];
function draw(n, r) {
  const pool = OTHERS.map((b, i) => ({ name: b.name, sail: vela(b), year: b.year, color: COLORS[i % COLORS.length] }));
  for (let i = 0; i < n && i < pool.length; i++) { const j = i + Math.floor(r() * (pool.length - i)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n);
}

export class Race {
  constructor(o = {}) {
    const { rivals = 5, wind = 12, tide = 0.5, laps = 1, level = 1, seed = Date.now() & 0xffff, countdown = 30 } = o;
    this.r = rng(seed + 7); this.wind = new Wind(wind, seed + 3); this.current = tide; this.laps = laps;
    this.t = -countdown; this.events = []; this.done = false;
    const skillBase = [0.86, 0.93, 0.985][level];
    this.player = new Boat({ id: 0, name: PLAYER.name, sail: vela(PLAYER), player: true, x: 6, z: 30, psi: -88 * D });
    this.boats = [this.player];
    const lanes = [-20, -12, -4, 14, 22, -25, 26, 3].slice(0, rivals);
    const fleet = draw(lanes.length, rng(Math.imul(seed + 11, 0x9e3779b1)));   // semente espalhada: sorteio variado logo à primeira
    lanes.forEach((lane, i) => this.boats.push(new Boat({
      id: i + 1, ...fleet[i], lane, x: lane + (this.r() - 0.5) * 3, z: 16 + this.r() * 26,
      psi: -80 * D, skill: skillBase * (0.96 + this.r() * 0.06), goT: 6 + this.r() * (level === 2 ? 2 : 6), tackSide: this.r() < 0.6 ? 1 : -1,
    })));
    this.cool = new Map(); this.finished = 0;
    // sequência de balizas
    this.course = [];
    for (let l = 0; l < laps; l++) { this.course.push('W'); if (l < laps - 1) this.course.push('L'); }
    this.course.push('F');
  }
  emit(type, boat, extra) { this.events.push({ type, boat, ...extra }); }

  step(dt) {
    const before = this.t;
    this.t += dt;
    this.wind.step(dt);
    for (const b of this.boats) this.dirtyAir(b);
    for (const b of this.boats) {
      if (!b.player || b.auto) this.think(b, dt);
      else this.helm(b);
      b.step(dt, this.wind, this.current, this.t);
    }
    if (before < 0 && this.t >= 0) {
      for (const b of this.boats) { b.ocs = b.z < -0.3; if (b.ocs) this.emit('ocs', b); }
      this.emit('gun');
    }
    for (const b of this.boats) this.progress(b);
    this.collisions(dt);
  }

  helm(b) { // piloto do jogador: virar/cambar ou manter o ângulo ao vento
    if (!b.pilot) return;
    const w = this.wind.at(b.x, b.z).dir;
    const des = w - b.pilot.twa;
    const e = wrap(des - b.psi);
    b.rudder = clamp(e * 3, -1, 1);
    if (!b.pilot.lock && Math.abs(e) < 2 * D) { b.pilot = null; b.rudder = 0; }
  }
  tackOrGybe(b) {
    const w = this.wind.at(b.x, b.z).dir;
    let twa = wrap(w - b.psi);
    const a = clamp(Math.abs(twa), 42 * D, 165 * D);
    const lock = b.pilot?.lock || false;
    b.pilot = { twa: -(Math.sign(twa) || 1) * a, lock };
  }
  toggleLock(b) {
    if (b.pilot?.lock) { b.pilot = null; b.rudder = 0; return false; }
    b.pilot = { twa: wrap(this.wind.at(b.x, b.z).dir - b.psi), lock: true };
    return true;
  }

  target(b) { // próximo ponto a apontar
    const leg = this.course[b.leg];
    if (!b.started) return { x: b.lane * 0.8, z: b.ocs || b.z < -1 ? 15 : -18 };
    if (leg === 'W') {
      const m = MARK_W;
      if (b.sub === 0) return b.z < m.z + 1 && (b.x < m.x + 3 || b.z < m.z - 2) ? { x: m.x + 11, z: m.z + 10 } : { x: m.x + 8, z: m.z - 4 };
      return b.x < m.x + 0.5 ? { x: m.x + 8, z: m.z - 9 } : { x: m.x - 9, z: m.z - 8 };
    }
    if (leg === 'L') {
      const m = MARK_L;
      if (b.sub === 0) return b.z > m.z - 1 && (b.x > m.x - 3 || b.z > m.z + 2) ? { x: m.x - 11, z: m.z - 10 } : { x: m.x - 8, z: m.z + 4 };
      return b.x > m.x - 0.5 ? { x: m.x - 8, z: m.z + 9 } : { x: m.x + 9, z: m.z + 8 };
    }
    return b.z > -0.5 ? { x: b.lane * 0.5, z: -14 } : { x: clamp(b.lane, -18, 18), z: 16 };
  }

  think(b, dt) {
    const w = this.wind.at(b.x, b.z);
    b.lastTack += dt;
    b.hold = false;
    if (this.t < 0) { // pré-largada: aguentar abaixo da linha e arrancar a tempo
      const dist = Math.max(0, b.z - 1);
      const go = -this.t < dist / (2.0 * TIME_SCALE) + b.goT * 0.35;
      if (!go || b.z < 4) {
        b.hold = b.z < 75;
        const des = w.dir - 75 * D * (b.x > b.lane ? 1 : -1);
        b.rudder = clamp(wrap(des - b.psi) * 2, -1, 1);
        return;
      }
    }
    const tg = this.target(b);
    const brg = bearing(tg.x - b.x, tg.z - b.z);
    const rel = wrap(w.dir - brg);
    const up = 44 * D, down = 152 * D;
    let des = brg;
    const f = fwd(b.psi);
    const shallow = depth(b.x + f.x * 14, b.z + f.z * 14) < 1.35;
    if (Math.abs(rel) < up) {
      const s = b.tackSide;
      if ((rel * s < -(up - 4 * D) && b.lastTack > 4) || (shallow && b.lastTack > 6)) { b.tackSide = -s; b.lastTack = 0; }
      else if (b.lastTack > 22 && rel * s < -9 * D) { b.tackSide = -s; b.lastTack = 0; }
      des = w.dir - b.tackSide * up;
    } else if (Math.abs(rel) > down) {
      const s = b.tackSide;
      if ((rel * s < 0 && Math.abs(rel) < down + 5 * D && b.lastTack > 4) || (shallow && b.lastTack > 6)) { b.tackSide = -s; b.lastTack = 0; }
      des = w.dir - b.tackSide * down;
    } else {
      b.tackSide = Math.sign(rel);
      if (shallow) des = brg + (b.x > 0 ? -40 * D : 40 * D) * (fwd(brg).z < 0 ? 1 : -1);
    }
    // dar resguardo a quem tem prioridade
    for (const o of this.boats) {
      if (o === b) continue;
      const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz);
      if (d < 17 && d > 0.1 && (dx * f.x + dz * f.z) / d > 0.5 && this.atFault(b, o)) {
        const side = wrap(bearing(dx, dz) - b.psi) >= 0 ? -1 : 1;
        des = b.psi + side * 34 * D;
      }
    }
    b.rudder = clamp(wrap(des - b.psi) * 2.6, -1, 1);
    const dp = depth(b.x, b.z);
    b.boardDown = Math.abs(b.twa) < 130 * D && dp > 1.25;
  }

  dirtyAir(b) {
    const d = this.wind.dir, tx = -Math.sin(d), tz = Math.cos(d);
    let loss = 0;
    for (const o of this.boats) {
      if (o === b) continue;
      const dx = b.x - o.x, dz = b.z - o.z, along = dx * tx + dz * tz, side = Math.abs(dx * tz - dz * tx);
      if (along > 3 && along < 36 && side < 3 + along * 0.18) loss = Math.max(loss, 0.24 * (1 - along / 36));
    }
    b.dirty = this.t > 0 ? loss : 0;
  }

  progress(b) {
    if (b.finish !== null || this.t < 0) return;
    const { x, z, px, pz } = b;
    const inLine = x > LINE.b.x && x < LINE.a.x;
    if (!b.started) {
      if (b.ocs) { if (z > 0.5) { b.ocs = false; this.emit('cleared', b); } return; }
      if (pz > 0 && z <= 0 && inLine) { b.started = true; this.emit('start', b, { time: this.t }); }
      return;
    }
    const leg = this.course[b.leg];
    let next = false;
    if (leg === 'W') {
      const m = MARK_W;
      if (b.sub === 0 && pz > m.z && z <= m.z && x > m.x && x - m.x < 90) { b.sub = 1; }
      else if (b.sub === 1 && px > m.x && x <= m.x && z < m.z && m.z - z < 90) next = true;
    } else if (leg === 'L') {
      const m = MARK_L;
      if (b.sub === 0 && pz < m.z && z >= m.z && x < m.x && m.x - x < 90) { b.sub = 1; }
      else if (b.sub === 1 && px < m.x && x >= m.x && z > m.z && z - m.z < 90) next = true;
    } else if (pz < 0 && z >= 0 && inLine) {
      b.finish = this.t; b.leg++; this.finished++;
      this.emit('finish', b, { time: this.t, place: this.finished });
      return;
    }
    if (next) { b.leg++; b.sub = 0; this.emit('mark', b, { mark: leg }); }
  }

  atFault(a, o) { // true se "a" tem de se desviar de "o"
    if (a.tack !== o.tack) return a.tack < 0;               // amuras a bombordo cede
    const d = this.wind.dir;
    return (a.x - o.x) * Math.sin(d) + (a.z - o.z) * -Math.cos(d) > 0; // mesmo bordo: cede o de barlavento
  }

  penalise(b, why) {
    if (this.t < 0 || b.finish !== null) return;
    b.penalty = 7; b.speed *= 0.55; this.emit('penalty', b, { why });
  }

  collisions(dt) {
    for (const [k, v] of this.cool) { if (v - dt <= 0) this.cool.delete(k); else this.cool.set(k, v - dt); }
    const pts = b => { const f = fwd(b.psi); return [-2.4, -0.8, 0.8, 2.4].map(s => ({ x: b.x + f.x * s, z: b.z + f.z * s })); };
    for (let i = 0; i < this.boats.length; i++) {
      const a = this.boats[i];
      if (a.finish !== null && this.t - a.finish > 6) continue;
      const pa = pts(a);
      for (let j = i + 1; j < this.boats.length; j++) {
        const b = this.boats[j];
        if (b.finish !== null && this.t - b.finish > 6) continue;
        if (Math.hypot(a.x - b.x, a.z - b.z) > 7) continue;
        let min = 9, nx = 0, nz = 0;
        for (const p of pa) for (const q of pts(b)) {
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (d < min) { min = d; nx = (p.x - q.x) / (d || 1); nz = (p.z - q.z) / (d || 1); }
        }
        if (min < 1.7) {
          const push = (1.7 - min) / 2;
          a.x += nx * push; a.z += nz * push; b.x -= nx * push; b.z -= nz * push;
          const key = i * 100 + j;
          if (!this.cool.has(key)) {
            const guilty = this.atFault(a, b) ? a : b;
            if (this.t > 0) this.penalise(guilty, guilty.tack !== (guilty === a ? b : a).tack ? 'bombordo' : 'barlavento');
          }
          this.cool.set(key, 3);
        }
      }
      const marks = [MARK_W, LINE.a, LINE.b]; if (this.laps > 1) marks.push(MARK_L);
      marks.forEach((m, mi) => {
        const R = m === LINE.a ? 2.2 : 1.45;
        for (const p of pa) {
          const d = Math.hypot(p.x - m.x, p.z - m.z);
          if (d < R) {
            a.x += (p.x - m.x) / (d || 1) * (R - d); a.z += (p.z - m.z) / (d || 1) * (R - d);
            const key = 'm' + i + '_' + mi;
            if (!this.cool.has(key) && a.started) this.penalise(a, 'baliza');
            this.cool.set(key, 3);
            break;
          }
        }
      });
    }
  }

  // distância que falta, para a classificação
  remaining(b) {
    if (b.finish !== null) return -1e6 + b.finish;
    const pos = { W: MARK_W, L: MARK_L, F: { x: 0, z: 0 } };
    let from = b, d = 0;
    if (!b.started) { d += Math.hypot(b.x, b.z); from = { x: 0, z: 0 }; }
    for (let i = b.leg; i < this.course.length; i++) {
      const p = pos[this.course[i]];
      d += this.course[i] === 'F' ? Math.abs(p.z - from.z) : Math.hypot(p.x - from.x, p.z - from.z);
      from = p;
    }
    return d;
  }
  standings() { return [...this.boats].sort((a, b) => this.remaining(a) - this.remaining(b)); }
}
