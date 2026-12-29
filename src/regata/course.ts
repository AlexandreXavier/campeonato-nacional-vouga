import { fleet } from '../content/site';
import { models, type Model, tideAt, type Tide, type Grid, stateOf } from '../condicoes/data/model';
import { Field } from '../condicoes/data/field';
import water from './agua.json';

export type P = [number, number]; // metres east and north from Costa Nova
export const D = Math.PI / 180,
  KN = 0.514444,
  origin: P = [-8.7438, 40.6181];
export const offset = (p: P, d: number, r: number): P => [p[0] + Math.sin(d * D) * r, p[1] + Math.cos(d * D) * r];
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const bearing = (a: P, b: P) => (Math.atan2(b[0] - a[0], b[1] - a[1]) / D + 360) % 360;
export const delta = (a: number) => (((a % 360) + 540) % 360) - 180;
export const lerp = (a: P, b: P, f: number): P => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
export const rings = water.aneis.map((l) =>
  l.map(([x, y]): P => [(x - origin[0]) * 111320 * Math.cos(origin[1] * D), (y - origin[1]) * 111320]),
);
// SAIL's navigable water mask excludes the drying banks. Also reserve room to round each mark.
export function afloat([x, y]: P, margin = 0) {
  let inside = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [u, v] = ring[i],
        [p, q] = ring[j];
      if (v > y !== q > y && x < ((p - u) * (y - v)) / (q - v) + u) inside = !inside;
      if (margin) {
        const dx = p - u,
          dy = q - v,
          f = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)));
        if ((x - u - f * dx) ** 2 + (y - v - f * dy) ** 2 < margin ** 2) return false;
      }
    }
  return inside;
}
export function clear(a: P, b: P, margin = 6) {
  const n = Math.ceil(dist(a, b) / 12);
  for (let i = 0; i <= n; i++) if (!afloat(lerp(a, b, i / (n || 1)), margin)) return false;
  return true;
}
export const profiles = [
  ['Agressiva', 'Aggressive'],
  ['Conservadora', 'Conservative'],
  ['Estratega', 'Strategist'],
  ['Oportunista', 'Opportunist'],
  ['Equilibrada', 'Balanced'],
];
export const courses = [
  ['Barlavento e sotavento', 'Windward / leeward'],
  ['Triangular olímpico', 'Olympic triangle'],
  ['Trapezoidal', 'Trapezoid'],
  ['Costeiro na Ria', 'Coastal'],
  ['Personalizado', 'Custom'],
];
export const presets = [
  ['Nortada', 'Northerly'],
  ['Calmaria', 'Light air'],
  ['Brisa ligeira', 'Gentle breeze'],
  ['Nortada forte', 'Strong northerly'],
  ['Vento instável', 'Shifting wind'],
  ['Personalizado', 'Custom'],
];
export const ranges = [
  [12, 20],
  [2, 5],
  [5, 10],
  [20, 28],
  [6, 22],
  [1, 40],
];
export const palette = [
  '#d34d37',
  '#267eaa',
  '#df9623',
  '#168675',
  '#935eac',
  '#245195',
  '#c44c7d',
  '#597e39',
  '#95622b',
  '#0096b8',
  '#d36015',
  '#6b7b91',
  '#934536',
  '#5660c3',
  '#308442',
  '#aa3574',
  '#967912',
  '#27696d',
  '#814576',
];
export type Setup = {
  v: 1;
  seed: number;
  epoch: number;
  boats: string[];
  type: number;
  marks: P[];
  line: number;
  length?: number;
  heats: number;
  laps: number;
  discard: boolean;
  wind: number;
  dir: number;
  current: number;
  source: 'preset' | 'now' | 'forecast';
  model: Model;
  preset: number;
  tide?: number;
  gust?: number;
  change?: [string, number];
};
export function course(type: number, dir: number, length = 480): P[] {
  const layout = [
    [[0, 1]],
    [
      [0, 1],
      [-0.44, 0.52],
    ],
    [
      [0, 1],
      [-0.42, 0.84],
      [-0.42, 0.18],
    ],
    [
      [0.14, 0.55],
      [-0.09, 1],
      [-0.32, 0.68],
      [-0.3, 0.24],
    ],
    [
      [0, 1],
      [0.35, 0.4],
    ],
  ][type];
  for (let l = length; l >= 100; l *= 0.88) {
    const xy = (u: number, w: number) => offset(offset([0, 0], dir, (w - 0.5) * l), dir + 90, u * l);
    const marks = [xy(0, 0), ...layout.map(([u, w]) => xy(u, w)), xy(0, 0.1)];
    if (validCourse(marks, 140)) return marks;
  }
  throw Error('Course');
}
export function lineEnds(m: P[], width: number) {
  const d = bearing(m[0], m[1]);
  return [offset(m[0], d + 90, width / 2), offset(m[0], d - 90, width / 2)];
}
export function validCourse(m: P[], width: number) {
  if (
    m.length < 3 ||
    m.length > 9 ||
    !m.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every((x) => Number.isFinite(x) && Math.abs(x) <= 1400) &&
        afloat(p, 14),
    )
  )
    return false;
  const [a, b] = lineEnds(m, width);
  return (
    clear(a, b, 15) &&
    m.slice(1).every((p, i) => m.slice(0, i + 1).every((q) => dist(p, q) >= 14)) &&
    m.every((p, i) => {
      const prev = m[(i + m.length - 1) % m.length];
      return dist(p, prev) >= 15 && clear(p, prev, 10);
    })
  );
}
export function initial(): Setup {
  return {
    v: 1,
    seed: 318,
    epoch: Date.UTC(2026, 5, 21, 14) / 1000,
    boats: fleet.slice(0, 8).map((b) => b.sail),
    type: 0,
    marks: course(0, 329),
    line: 140,
    heats: 3,
    laps: 2,
    discard: false,
    wind: 15,
    dir: 329,
    current: 0.25,
    source: 'preset',
    model: 'icon_eu',
    preset: 0,
  };
}
export const boat = (s: string) => fleet.find((b) => b.sail === s)!;
export const color = (s: string) => palette[fleet.findIndex((b) => b.sail === s) % palette.length];
export function valid(s: Setup): boolean {
  const between = (v: number, a: number, b: number) => Number.isFinite(v) && v >= a && v <= b;
  const integer = (v: number, a: number, b: number) => Number.isInteger(v) && between(v, a, b);
  return (
    !!s &&
    s.v === 1 &&
    integer(s.seed, 1, 4294967295) &&
    between(s.epoch, 1, 4102444800) &&
    integer(s.heats, 1, 8) &&
    integer(s.laps, 1, 4) &&
    integer(s.type, 0, 4) &&
    integer(s.preset, 0, 5) &&
    between(s.wind, 0.1, 80) &&
    between(s.dir, 0, 360) &&
    between(s.current, -3, 3) &&
    between(s.line, 40, 240) &&
    (s.length === undefined || between(s.length, 170, 720)) &&
    typeof s.discard === 'boolean' &&
    typeof s.model === 'string' &&
    Object.hasOwn(models, s.model) &&
    ['preset', 'now', 'forecast'].includes(s.source) &&
    Array.isArray(s.boats) &&
    s.boats.length >= 2 &&
    s.boats.length <= fleet.length &&
    new Set(s.boats).size === s.boats.length &&
    s.boats.every((k) => !!boat(k)) &&
    Array.isArray(s.marks) &&
    validCourse(s.marks, s.line) &&
    (s.change === undefined ||
      (Array.isArray(s.change) && s.boats.includes(s.change[0]) && integer(s.change[1], 0, 4))) &&
    (s.tide === undefined || between(s.tide, -10, 20)) &&
    (s.gust === undefined || between(s.gust, 0, 180))
  );
}
export function encode(s: Setup) {
  return btoa(encodeURIComponent(JSON.stringify(s)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}
export function decode(hash: string): Setup | null {
  try {
    if (hash.length > 6000) return null;
    const s = JSON.parse(decodeURIComponent(atob(hash.replaceAll('-', '+').replaceAll('_', '/'))));
    return valid(s) ? s : null;
  } catch {
    return null;
  }
}
export const idOf = (s: Setup) =>
  s.seed.toString(36).toUpperCase() + (s.change ? '-' + s.boats.indexOf(s.change[0]) + '-' + s.change[1] : '');
export async function weather(s: Setup, signal: AbortSignal) {
  const now = Math.floor(Date.now() / 1000),
    epoch = s.source === 'now' ? now : s.epoch;
  if (epoch < now - 86400 || epoch > now + 259200) throw Error('time');
  const get = async (id: Model | 'tide') => {
    const r = await fetch('/api/condicoes/' + id, { signal });
    if (!r.ok) throw Error('weather');
    const p = await r.json();
    if (p.id !== id || !p.updated || stateOf(id, now - p.updated) === 'expired') throw Error('weather');
    return p.data;
  };
  const [grid, tides]: [Grid, Tide] = await Promise.all([get(s.model), get('tide').catch(() => [])]);
  const f = new Field(
    grid.meta,
    Uint8Array.from(atob(grid.bytes), (x) => x.charCodeAt(0)),
  );
  const w = f.covers(epoch) && f.sample(...origin, epoch);
  if (!w || w.kn < 0.1) throw Error('wind');
  const tide = tideAt(tides, epoch),
    dir = Math.round(w.from);
  return {
    ...s,
    epoch,
    wind: +w.kn.toFixed(2),
    dir,
    gust: w.gustKn ?? undefined,
    tide: tide?.value,
    current: tide ? (tide.rising ? -0.32 : 0.32) : 0.2,
    marks: s.type === 4 ? s.marks : course(s.type, dir, s.length),
  };
}
