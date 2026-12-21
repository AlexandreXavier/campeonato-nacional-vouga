import {
  type Model,
  type Warning,
  type Series,
  type Grid,
  type Tide,
  type Feed,
  stations,
  modelIds,
  nowSeconds,
  H,
} from './model';
import { ocean } from './ocean';

export class FeedLimited extends Error {
  constructor(readonly delay: number) {
    super('Provider rate limit');
  }
}

export async function get(url: string, params: Record<string, string | number> = {}, text = false) {
  const target = new URL(url);
  for (const [k, v] of Object.entries(params)) target.searchParams.set(k, String(v));
  const r = await fetch(target, { cache: 'no-store', signal: AbortSignal.timeout(24000) });
  if (r.status === 429) {
    const header = r.headers.get('retry-after');
    const seconds = Number(header) || (header && (Date.parse(header) - Date.now()) / 1000) || 120;
    throw new FeedLimited(Math.max(60, Math.ceil(seconds)));
  }
  if (!r.ok) throw Error(target.hostname + ' ' + r.status);
  return text ? r.text() : r.json();
}
type Weather = { hourly: Record<string, Array<number | null>> };
const gridSizes: Record<Model, number> = {
  icon_eu: 0.0625,
  ecmwf_ifs: 0.1,
  ukmo_global_deterministic_10km: 0.1,
  meteofrance_arpege_europe: 0.1,
  gfs_seamless: 0.2,
};
async function wind(id: Model): Promise<Grid> {
  const step = gridSizes[id],
    cols = Math.ceil(0.6 / step) + 1,
    rows = Math.ceil(0.55 / step) + 1;
  const lonMin = -9.05,
    latMax = 40.9;
  const points = Array.from({ length: cols * rows }, (_, i) => [
    (lonMin + step * (i % cols)).toFixed(4),
    (latMax - step * Math.floor(i / cols)).toFixed(4),
  ]);
  const variables = [
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m',
    'temperature_2m',
    'precipitation',
    'pressure_msl',
  ];
  const result: Weather[] = await get('https://api.open-meteo.com/v1/forecast', {
    latitude: points.map((p) => p[1]).join(','),
    longitude: points.map((p) => p[0]).join(','),
    models: id,
    wind_speed_unit: 'ms',
    hourly: variables.join(','),
    timeformat: 'unixtime',
    past_hours: 25,
    forecast_hours: 77,
    cell_selection: 'nearest',
  });
  if (result.length !== points.length) throw Error('Missing grid points');
  const times = result[0].hourly.time,
    start = times[0]!,
    frames = times.length;
  if (!start || frames < 97 || times.some((t, i) => t !== start + i * H) || start + frames * H < nowSeconds())
    throw Error('Incomplete forecast');
  const bytes = Buffer.alloc(frames * points.length * 3);
  const weather: Array<Array<number | null>> = [[], [], []];
  let valid = 0;
  for (const [i, p] of result.entries()) {
    const h = p.hourly;
    if (h.time.length !== frames || h.time[0] !== start) throw Error('Misaligned forecast');
    for (let f = 0; f < frames; f++) {
      const k = f * points.length + i;
      const speed = h.wind_speed_10m[f],
        dir = h.wind_direction_10m[f],
        gust = h.wind_gusts_10m?.[f];
      for (let j = 0; j < 3; j++) weather[j][k] = h[variables[j + 3]]?.[f] ?? null;
      if (speed == null || dir == null || speed < 0 || speed > 63) continue;
      valid++;
      const r = (dir * Math.PI) / 180;
      bytes[k * 3] = 128 - Math.round(Math.sin(r) * speed * 2);
      bytes[k * 3 + 1] = 128 - Math.round(Math.cos(r) * speed * 2);
      // Zero masks missing cells. 255 denotes valid wind without a gust forecast.
      bytes[k * 3 + 2] = gust == null ? 255 : Math.min(254, 1 + Math.round(gust * 4));
    }
  }
  if (!valid) throw Error('No wind');
  return {
    meta: {
      cols,
      rows,
      lonMin,
      latMax,
      dlon: step,
      dlat: step,
      start,
      frames,
      stepSeconds: H,
      kind: 'wind',
      uvScale: 0.5,
      extraScale: 0.25,
      masked: true,
      source: 'Open-Meteo',
    },
    bytes: bytes.toString('base64'),
    weather,
  };
}
const ipma = 'https://api.ipma.pt/open-data/';
async function observations() {
  const rows = await get(ipma + 'observation/meteorology/stations/observations.json');
  const out: Record<string, Series> = {};
  for (const { id } of stations.slice(0, 2)) {
    const s: Series = [];
    for (const stamp of Object.keys(rows).sort()) {
      const row = rows[stamp][id],
        time = Date.parse(stamp + 'Z') / 1000;
      if (!row || !(row.intensidadeVentoKM >= 0) || row.intensidadeVentoKM == null || !Number.isFinite(time)) continue;
      s.push({
        time,
        value: row.intensidadeVentoKM / 1.852,
        direction: row.idDireccVento >= 1 && row.idDireccVento <= 8 ? (row.idDireccVento - 1) * 45 : undefined,
        temp: row.temperatura > -90 ? row.temperatura : undefined,
        humidity: row.humidade >= 0 ? row.humidade : undefined,
      });
    }
    out[id] = s;
  }
  if (!Object.values(out).some((s) => s.length)) throw Error('IPMA empty');
  return out;
}
async function warnings(): Promise<Warning[]> {
  const rows = await get(ipma + 'forecast/warnings/warnings_www.json');
  if (!Array.isArray(rows) || !rows.some((r) => r.idAreaAviso === 'AVR' && r.awarenessLevelID))
    throw Error('Missing warnings feed');
  return rows
    .filter((w) => w.idAreaAviso === 'AVR' && ['yellow', 'orange', 'red'].includes(w.awarenessLevelID))
    .map((w) => ({
      type: w.awarenessTypeName,
      level: w.awarenessLevelID,
      text: w.text,
      from: Date.parse(w.startTime + 'Z') / 1000,
      to: Date.parse(w.endTime + 'Z') / 1000,
    }));
}
const iso = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0, 19) + 'Z';
export function lisbonTime(date: string) {
  const t = Date.parse(date.replace(' ', 'T') + 'Z');
  const local = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Lisbon',
    timeZoneName: 'longOffset',
  }).formatToParts(t);
  return t / 1000 - (local.find((x) => x.type === 'timeZoneName')?.value.includes('+01') ? 3600 : 0);
}
async function tide(): Promise<Tide> {
  const day = iso(nowSeconds() - 2 * 24 * H).slice(0, 10);
  const rows = await get('https://www.hidrografico.pt/hmapi/tidestation/', { portID: 13, startDate: day, period: 7 });
  const events: Tide = [];
  for (const r of rows)
    if (['PM', 'BM'].includes(r.tide) && Number.isFinite(r.height))
      events.push({ time: lisbonTime(r.date), value: r.height, high: r.tide === 'PM' });
  if (events.length < 4 || events.at(-1)!.time < nowSeconds() + 72 * H) throw Error('Missing tide events');
  return events.sort((a, b) => a.time - b.time);
}
async function coverage(buoy: boolean, instance = 'l2'): Promise<Series> {
  const url =
    'https://ogcapi.hidrografico.pt/collections/' +
    (buoy ? 'buoys_datawell/locations/4' : 'tide_obs_nrt/instances/' + instance + '/locations/857-177');
  const now = nowSeconds();
  const data = await get(url, { datetime: iso(now - 25 * H) + '/' + iso(now), f: 'json' });
  const c = data.coverages?.[0] ?? data;
  const out: Series = [];
  for (const [i, t] of c.domain.axes.t.values.entries()) {
    const read = (name: string) => {
      const q = c.ranges[name + '_qc']?.values[i],
        v = c.ranges[name]?.values[i];
      return (buoy ? q === 1 || q === 2 : q == null || q <= 2) && Number.isFinite(v) ? v : undefined;
    };
    const value = read(buoy ? 'wave_hm0' : 'sea_surface_height');
    if (value != null)
      out.push({
        time: Date.parse(t) / 1000,
        value,
        max: read('wave_hmax'),
        period: read('wave_tp'),
        direction: read('wave_thtp'),
        temp: read('sea_water_temperature'),
      });
  }
  if (!out.length) throw Error('No observations');
  return out.sort((a, b) => a.time - b.time);
}
export async function collect(id: Feed) {
  if (modelIds.includes(id as Model)) return wind(id as Model);
  switch (id) {
    case 'current':
    case 'wave':
      return ocean(id);
    case 'stations':
      return observations();
    case 'warnings':
      return warnings();
    case 'tide':
      return tide();
    case 'gauge':
      return coverage(false).catch(() => coverage(false, 'l1'));
    case 'buoy':
      return coverage(true);
    default:
      throw Error('Unknown source');
  }
}
