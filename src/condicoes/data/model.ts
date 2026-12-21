import type { FieldMeta } from './field';

export const models = {
  icon_eu: 'ICON-EU',
  ecmwf_ifs: 'ECMWF IFS',
  ukmo_global_deterministic_10km: 'UKMO',
  meteofrance_arpege_europe: 'ARPEGE',
  gfs_seamless: 'GFS',
};
export type Model = keyof typeof models;
export const modelIds = Object.keys(models) as Model[];
export const feeds = [...modelIds, 'current', 'wave', 'stations', 'warnings', 'tide', 'gauge', 'buoy'] as const;
export type Feed = (typeof feeds)[number];
export const H = 3600;
export const cadence = (id: Feed) =>
  modelIds.includes(id as Model) ? H : id === 'tide' ? 24 * H : id === 'wave' || id === 'current' ? 3 * H : 900;
export const stateOf = (id: Feed, age: number) =>
  age > 3 * cadence(id) ? 'expired' : age > 1.5 * cadence(id) ? 'late' : 'ok';
export type Point = [number, number];
export const HOME: Point = [-8.744, 40.6204];
export const SEA: Point = [-8.83, 40.64];
export const stations = [
  { id: '1210702', name: 'IPMA · Aveiro', point: [-8.65958333, 40.63529722] },
  { id: '1210704', name: 'IPMA · Dunas de Mira', point: [-8.76168055, 40.445955] },
  { id: 'gauge', name: 'IH · Barra de Aveiro', point: [-8.7487, 40.6442] },
  { id: 'buoy', name: 'IH · Leixões (77 km)', point: [-8.9825, 41.3156] },
] as const;
export type Series = {
  time: number;
  value: number;
  direction?: number;
  temp?: number;
  period?: number;
  max?: number;
  humidity?: number;
}[];
export type Tide = { time: number; value: number; high: boolean }[];
export type Warning = { level: 'yellow' | 'orange' | 'red'; type: string; from: number; to: number; text: string };
export type Grid = { meta: FieldMeta; bytes: string; weather?: Array<Array<number | null>>; issued?: number };
export type Payloads = Record<Model | 'wave' | 'current', Grid> & {
  stations: Record<string, Series>;
  gauge: Series;
  buoy: Series;
  tide: Tide;
  warnings: Warning[];
};
export type Packet<K extends Feed> = { id: K; updated: number; data: Payloads[K] };
export type Packets = { [K in Feed]?: Packet<K> };
export const nowSeconds = () => Math.floor(Date.now() / 1000);
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Lisbon',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export const hour = (t: number) => clock.format(t * 1000);
const dateFormats = {
  pt: new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', day: 'numeric', month: 'short' }),
  en: new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', day: 'numeric', month: 'short' }),
};
export const dateLabel = (t: number, pt: boolean) => dateFormats[pt ? 'pt' : 'en'].format(t * 1000);
export const compass = (deg: number, pt: boolean) =>
  (pt ? 'N NE E SE S SO O NO' : 'N NE E SE S SW W NW').split(' ')[Math.round(deg / 45) % 8];
export function tideAt(events: Tide = [], t: number) {
  const i = events.findIndex((e) => e.time > t);
  if (i < 1) return null;
  const a = events[i - 1],
    b = events[i];
  if (a.high === b.high || b.time - a.time > 9 * H) return null;
  const fraction = (1 - Math.cos((Math.PI * (t - a.time)) / (b.time - a.time))) / 2;
  return { value: a.value + (b.value - a.value) * fraction, rising: b.high, next: events.slice(i).find((e) => e.high) };
}
export function activeWarnings(list: Warning[], now: number) {
  const severity = { red: 3, orange: 2, yellow: 1 };
  return list
    .filter((w) => w.to > now)
    .sort(
      (a, b) => Number(a.from > now) - Number(b.from > now) || severity[b.level] - severity[a.level] || a.from - b.from,
    );
}
export function readView(q: URLSearchParams, now: number) {
  const lon = Number(q.get('lon')),
    lat = Number(q.get('lat')),
    z = Number(q.get('zoom'));
  const point: Point = lon >= -9.45 && lon <= -8.05 && lat >= 40.05 && lat <= 41.2 ? [lon, lat] : HOME;
  const raw = q.get('at'),
    at = raw ? (/^\d+$/.test(raw) ? Number(raw) : Date.parse(raw) / 1000) : NaN;
  const time =
    Number.isFinite(at) && Math.abs(at) < 8.64e12 ? Math.max(now - 24 * H, Math.min(now + 72 * H, at)) : null;
  const model = modelIds.find((m) => m === q.get('model')) ?? 'icon_eu';
  const flow = (['wind', 'wave', 'current', 'off'] as const).find((k) => k === q.get('flow')) ?? 'wind';
  return {
    point,
    zoom: z >= 8 && z <= 16 ? z : undefined,
    model,
    flow,
    time,
    missed: time != null && at !== time ? at : null,
  };
}
