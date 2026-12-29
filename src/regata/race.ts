import polar from './parametros.json';
import { D, KN, type P, type Setup, offset, delta, dist, bearing, lerp, clear, boat, valid } from './course';

// SAIL's estimated Vouga polars. Speeds are identical for every hull.
function cell(axis: number[], n: number) {
  let i = 0;
  while (i < axis.length - 2 && axis[i + 1] < n) i++;
  return [i, Math.min(1, Math.max(0, (n - axis[i]) / (axis[i + 1] - axis[i])))];
}
export function lookup(kn: number, angle: number, table = polar.nos) {
  const [i, f] = cell(polar.ventos, kn),
    [j, g] = cell(polar.angulos, Math.abs(delta(angle)));
  const v = (k: number) => table[k][j] * (1 - g) + table[k][j + 1] * g;
  return (v(i) * (1 - f) + v(i + 1) * f) * Math.min(1, kn / 4);
}
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const start = 300;
export type Moment = {
  t: number;
  p: P;
  heading: number;
  kn: number;
  leg: number;
  remaining: number;
  distance: number;
  turns: number;
};
export type Track = {
  sail: string;
  profile: number;
  path: Moment[];
  splits: number[];
  finish: number;
  penalty: number;
  place: number;
};
export type Incident = {
  t: number;
  kind: 'start' | 'early' | 'mark' | 'finish' | 'pass' | 'close' | 'priority' | 'shift';
  sail: string;
  other?: string;
  n?: number;
};
export type Heat = { tracks: Track[]; events: Incident[]; end: number; index: number; targets: P[] };
export type Race = { setup: Setup; heats: Heat[] };
export function wind(s: Setup, t: number, index: number, p: P = [0, 0]) {
  const phase = (s.seed % 991) + index * 17 + t / 49 + p[0] / 155 + p[1] / 320;
  const swing = s.source === 'preset' && s.preset === 4 ? 26 : 6;
  const gust = Math.max(0, Math.min(s.wind * 0.55, (s.gust ?? s.wind * 1.17) - s.wind));
  return {
    dir: (s.dir + swing * (Math.sin(phase) * 0.7 + Math.sin(phase * 0.61) * 0.3) + 360) % 360,
    kn: Math.max(0.1, s.wind + gust * (Math.sin(phase * 1.7) * 0.64 + Math.sin(t / 11 + phase) * 0.36)),
  };
}
export function frame(track: Track, t: number): Moment {
  const path = track.path;
  if (t <= 0) return path[0];
  if (t >= track.finish) return path[path.length - 1];
  let a = 0,
    b = path.length - 1;
  while (a + 1 < b) {
    const m = (a + b) >> 1;
    if (path[m].t <= t) a = m;
    else b = m;
  }
  const l = path[a],
    r = path[b],
    f = (t - l.t) / (r.t - l.t);
  return {
    ...l,
    t,
    p: lerp(l.p, r.p, f),
    heading: l.heading + delta(r.heading - l.heading) * f,
    kn: l.kn + (r.kn - l.kn) * f,
    remaining: l.remaining + (r.remaining - l.remaining) * f,
    distance: l.distance + (r.distance - l.distance) * f,
  };
}
export function order(h: Heat, t: number) {
  return h.tracks
    .map((track) => ({ track, ...frame(track, t) }))
    .sort((a, b) => a.remaining - b.remaining || a.track.finish - b.track.finish);
}
export function standings(r: Race, count = r.heats.length) {
  const rows = r.setup.boats.map((sail) => {
    const scores = r.heats.slice(0, count).map((h) => h.tracks.find((b) => b.sail === sail)!.place);
    const drop = count >= 4 && r.setup.discard ? scores.indexOf(Math.max(...scores)) : -1;
    const counted = scores.filter((_, i) => i !== drop).sort((a, b) => a - b);
    return {
      sail,
      scores,
      drop,
      total: counted.reduce((sum, n) => sum + n, 0),
      rank: [...counted, ...[...scores].reverse()],
    };
  });
  return rows.sort((a, b) => a.total - b.total || (a.rank.map((n, i) => n - b.rank[i]).find((n) => n !== 0) ?? 0));
}
type Waypoint = { p: P; leg: number; round: boolean };
// Split upwind legs into alternating tacks. Shorten each tack where the water narrows.
function lay(a: P, b: P, dir: number, side: number, angle: number): P[] {
  const diff = delta(bearing(a, b) - dir);
  if (Math.abs(diff) >= angle) return [b];
  const along = dist(a, b) * Math.cos(diff * D),
    across = dist(a, b) * Math.sin(diff * D);
  for (const steps of [2, 3, 5, 8, 13, 21, 34])
    for (const sign of [side, -side]) {
      const pts: P[] = [];
      let last = a;
      for (let k = 0; k < steps; k++) {
        const root = lerp(a, b, k / steps),
          end = lerp(a, b, (k + 1) / steps);
        const tack = sign * (k % 2 ? -1 : 1);
        const len = (along / Math.cos(angle * D) + (tack * across) / Math.sin(angle * D)) / (2 * steps);
        const mid = offset(root, dir + tack * angle, len);
        if (!clear(last, mid, 2) || !clear(mid, end, 2)) break;
        pts.push(mid, end);
        last = end;
      }
      if (pts.length === steps * 2) return pts;
    }
  throw Error('shore');
}
function heat(s: Setup, index: number): Heat {
  const marks = s.marks,
    axis = bearing(marks[0], marks[1]);
  const targets = Array.from({ length: s.laps }, (_, i) => [
    ...marks.slice(1, -1),
    i === s.laps - 1 ? marks[0] : marks[marks.length - 1],
  ]).flat();
  const lengths = targets.map((p, i) => dist(targets[i - 1] ?? marks[0], p));
  const remaining = lengths.map((_, i) => lengths.slice(i + 1).reduce((a, b) => a + b, 0));
  const events: Incident[] = [{ t: start, kind: 'start', sail: '' }];
  const states = s.boats.map((sail, i) => {
    const rng = random(s.seed + Math.imul(i + 1, 9011) + index * 68543);
    const profile = s.change?.[0] === sail ? s.change[1] : Math.floor(random(s.seed ^ Math.imul(i + 3, 7919))() * 5);
    const offsetAt = ((i - (s.boats.length - 1) / 2) / s.boats.length) * s.line * 0.84;
    const line = offset(marks[0], axis + 90, offsetAt);
    const early = rng() < [0.16, 0.015, 0.04, 0.08, 0.05][profile];
    const delay = early ? 12 : Math.round(rng() * [2, 7, 4, 3, 5][profile]);
    const track: Track = { sail, profile, path: [], splits: [], finish: Infinity, penalty: early ? 12 : 0, place: 0 };
    if (early) events.push({ t: start, kind: 'early', sail, n: 12 });
    const route: Waypoint[] = [];
    let pos = line;
    for (const [leg, target] of targets.entries()) {
      const finish = leg === targets.length - 1;
      const aim = finish
        ? offset(marks[0], axis + 90, offsetAt * 0.46)
        : offset(target, axis + (leg % 2 ? 270 : 90), 4 + (i % 4));
      const best = clear(pos, aim, 1) ? aim : target;
      const angle = [43, 48, 44, 46, 45][profile] + rng() * 2;
      const side = profile === 2 ? (wind(s, start + leg * 180, index, pos).dir > s.dir ? 1 : -1) : rng() > 0.5 ? 1 : -1;
      const pts = lay(pos, best, s.dir, side, angle);
      pts.forEach((p, k) => route.push({ p, leg, round: k === pts.length - 1 }));
      pos = best;
    }
    const heading = bearing(line, route[0].p);

    for (let t = 0; t <= start; t += 3) {
      const f = (start - t) / start;
      const drift = (7 + 3 * Math.sin(f * 13 + i)) * (1 - Math.exp(-f * 40));
      const p = offset(
        offset(line, axis + 180, drift - (early ? 3 * Math.exp(-f * 100) : 0)),
        axis + 90,
        Math.sin(f * 22 + i) * 2 * f,
      );
      track.path.push({
        t,
        p,
        heading: heading + Math.sin(f * 17) * 55,
        kn: t === start ? 1 : 0.6,
        leg: 0,
        remaining: remaining[0] + lengths[0] + dist(p, line),
        distance: 0,
        turns: 0,
      });
    }
    return {
      track,
      route,
      pos: line,
      k: 0,
      kn: 1,
      heading,
      wait: start + delay,
      travelled: 0,
      turns: 0,
      eff: 0.972 + rng() * 0.048,
      penalised: -100,
    };
  });
  let left = states.length,
    leader = '',
    lastPass = start,
    near = -100;
  const step = 2;
  for (let t = start + step; left && t <= start + 14400; t += step) {
    for (const a of states) {
      const tr = a.track;
      if (Number.isFinite(tr.finish)) continue;
      const target = a.route[a.k],
        dir = bearing(a.pos, target.p);
      const w = wind(s, t, index, a.pos),
        relative = delta(w.dir - dir);
      let air = w.kn;
      for (const b of states) {
        if (a === b || Number.isFinite(b.track.finish)) continue;
        const dx = b.pos[0] - a.pos[0],
          dy = b.pos[1] - a.pos[1],
          d2 = dx * dx + dy * dy;
        if (d2 > 900) continue;
        if (Math.abs(delta(bearing(a.pos, b.pos) - w.dir)) < 19) air *= 0.85;
        if (d2 < 120 && t - near > 60 && t > start + 15) {
          events.push({ t, kind: 'close', sail: tr.sail, other: b.track.sail });
          near = t;
        }
        if (d2 < 24 && t - a.penalised > 18 && t > start + 10) {
          const opposite = relative * delta(w.dir - b.heading) < 0;
          const yields = opposite ? relative < 0 : Math.abs(delta(bearing(a.pos, b.pos) - dir)) < 70;
          if (yields) {
            a.penalised = t;
            a.wait = t + 2;
            tr.penalty += 4;
            events.push({ t, kind: 'priority', sail: tr.sail, other: b.track.sail, n: opposite ? 1 : 0 });
          }
        }
      }
      const turn = Math.abs(delta(dir - a.heading));
      if (turn > 75 && t > start + 5) a.turns++;
      const drift = s.current * Math.cos((dir - 334) * D) * Math.cos((t - start) / 7100);
      const trim = [0.99, 1, 0.995, air < w.kn ? 1.045 : 0.99, 1][tr.profile];
      // Crew trim moderates heel as apparent wind builds. Keep the polar in true wind.
      const apparent = Math.hypot(air * Math.sin(relative * D), air * Math.cos(relative * D) + a.kn);
      const hike = Math.min(1, apparent / 16) * [0.88, 0.97, 1, 0.92, 0.95][tr.profile];
      const drag = Math.max(0, lookup(air, relative, polar.adorno) - hike * 16) * 0.005;
      const targetKn = Math.max(0.46, lookup(air, relative) * trim * a.eff * (1 - drag) + drift);
      a.kn =
        t <= a.wait ? 0 : (a.kn + (targetKn - a.kn) * (1 - Math.exp(-step / polar.inercia_s))) * (turn > 55 ? 0.55 : 1);
      a.heading = dir;
      const d = dist(a.pos, target.p),
        travel = Math.min(d, a.kn * KN * step);
      a.pos = lerp(a.pos, target.p, travel / (d || 1));
      a.travelled += travel;
      if (travel >= d - 0.001) {
        a.k++;
        if (target.round) {
          tr.splits.push(t);
          if (a.k === a.route.length) {
            tr.finish = t - Math.max(0, a.kn * KN * step - d) / Math.max(0.01, a.kn * KN);
            left--;
          } else events.push({ t, kind: 'mark', sail: tr.sail, n: target.leg + 1 });
        }
      }
      const leg = target.leg,
        finish = Number.isFinite(tr.finish);
      const toward = targets[leg],
        from = targets[leg - 1] ?? marks[0];
      const remain = Math.max(
        0.01,
        remaining[leg] + dist(a.pos, toward) * Math.cos(delta(bearing(a.pos, toward) - bearing(from, toward)) * D),
      );
      tr.path.push({
        t: finish ? tr.finish : t,
        p: a.pos,
        heading: dir,
        kn: finish ? 0 : a.kn,
        leg,
        remaining: finish ? 0 : remain,
        distance: a.travelled,
        turns: a.turns,
      });
    }
    if (t % 6 === 0 && left === states.length) {
      const best = states.reduce((a, b) => (a.track.path.at(-1)!.remaining < b.track.path.at(-1)!.remaining ? a : b));
      if (leader !== best.track.sail && t - lastPass >= 25) {
        if (leader) events.push({ t, kind: 'pass', sail: best.track.sail, other: leader });
        lastPass = t;
        leader = best.track.sail;
      }
    }
  }
  if (left) throw Error('timeout');
  const tracks = states.map((a) => a.track);
  const sorted = [...tracks].sort((a, b) => a.finish - b.finish);
  sorted.forEach((track, i) => {
    track.place = i + 1;
    events.push({ t: track.finish, kind: 'finish', sail: track.sail, n: i + 1 });
  });
  for (let leg = 0; leg < targets.length - 1; leg++) {
    const order = [...tracks].sort((a, b) => a.splits[leg] - b.splits[leg]);
    const slow = order.at(-1)!;
    if (slow.splits[leg] - order[0].splits[leg] > 40)
      events.push({ t: slow.splits[leg], kind: 'shift', sail: slow.sail, n: leg + 1 });
  }
  return {
    tracks,
    events: events.sort((a, b) => a.t - b.t),
    end: Math.ceil(sorted.at(-1)!.finish) + 6,
    index,
    targets,
  };
}
export function simulate(s: Setup): Race {
  if (!valid(s)) throw Error('invalid');
  return { setup: s, heats: Array.from({ length: s.heats }, (_, i) => heat(s, i)) };
}
export function timecode(n: number) {
  const s = Math.floor(Math.abs(n));
  return (n < 0 ? '−' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
export function recent(h: Heat, t: number, within: number) {
  for (let i = h.events.length - 1; i >= 0; i--) {
    const event = h.events[i];
    if (event.t <= t) return t - event.t <= within ? event : undefined;
  }
}
export function caption(e: Incident, pt: boolean) {
  const b = e.sail ? boat(e.sail).name : '',
    o = e.other ? boat(e.other).name : '';
  switch (e.kind) {
    case 'start':
      return pt ? 'Largada!' : 'Start!';
    case 'early':
      return (
        b + (pt ? ' · Largada antecipada. Regressa à linha (+12 s).' : ' · Early start. Return to the line (+12 s).')
      );
    case 'finish':
      return b + (pt ? ' terminou em ' + e.n + '.º lugar.' : ' finished in position ' + e.n + '.');
    case 'mark':
      return b + (pt ? ' contornou a baliza ' : ' rounded mark ') + e.n + '.';
    case 'pass':
      return b + (pt ? ' passou para a frente de ' : ' took the lead from ') + o + '.';
    case 'close':
      return b + (pt ? ' e ' : ' and ') + o + (pt ? ' cruzam-se muito perto.' : ' cross at close quarters.');
    case 'priority':
      return (
        b +
        (pt ? ' dá prioridade a ' : ' gives way to ') +
        o +
        (e.n ? (pt ? ' · Amuras a estibordo' : ' · Starboard tack') : pt ? ' · Barco à frente' : ' · Boat ahead') +
        ' (+4 s)'
      );
    case 'shift':
      return b + (pt ? ' perdeu terreno na baliza ' : ' lost ground at mark ') + e.n + '.';
  }
}
