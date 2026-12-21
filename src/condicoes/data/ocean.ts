import { type Grid, H, nowSeconds } from './model';

// OPeNDAP arrays list row indices before the samples. Extract only the requested variable.
function values(raw: string, key: string) {
  const header = raw.split(/-{40,}/)[1]?.split(key + '[')[1];
  if (!header) throw Error('Missing array ' + key);
  return header
    .slice(header.indexOf('\n') + 1)
    .split(/\n\s*\n/)[0]
    .trim()
    .split('\n')
    .flatMap((row) =>
      row
        .replace(/^\s*\[.*?\],\s*/, '')
        .split(',')
        .map(Number),
    );
}
async function run(kind: 'wave' | 'current', day: string) {
  const current = kind === 'current',
    id = current ? 'hycom' : 'ww3';
  const base =
    'https://webgeo6.hidrografico.pt/thredds/dodsC/' + id.toUpperCase() + '/' + day + '_' + id + '.nc.ascii?';
  async function array(name: string, range = '') {
    const r = await fetch(base + encodeURIComponent(name + range), {
      cache: 'no-store',
      signal: AbortSignal.timeout(18000),
    });
    if (!r.ok) throw Error('IH ' + r.status);
    return values(await r.text(), range ? name + '.' + name : name);
  }
  const [lat, lon, times] = await Promise.all(['lat', 'lon', 'time'].map((n) => array(n)));
  const indices = (v: number[], a: number, b: number) =>
    v.map((n, i) => (n >= a && n <= b ? i : -1)).filter((i) => i >= 0);
  const y = indices(lat, 40.31, 40.96),
    x = indices(lon, -9.13, -8.6);
  const rows = y.length,
    cols = x.length;
  if (rows < 2 || cols < 2) throw Error('Missing IH coverage');
  const secs = times.map((t) => Math.round(Date.UTC(1990, 0, 1) / 1000 + t * 86400));
  const slice =
    '[0:' +
    (secs.length - 1) +
    ']' +
    (current ? '[0:0]' : '') +
    '[' +
    y[0] +
    ':' +
    y.at(-1) +
    '][' +
    x[0] +
    ':' +
    x.at(-1) +
    ']';
  const vars = await Promise.all((current ? ['u', 'v'] : ['hs', 'tp', 'dp']).map((n) => array(n, slice)));
  if (vars.some((a) => a.length !== rows * cols * secs.length)) throw Error('Invalid ocean grid');
  return { lat: y.map((i) => lat[i]), lon: x.map((i) => lon[i]), secs, vars, cols, rows };
}
export async function ocean(kind: 'wave' | 'current'): Promise<Grid> {
  const now = nowSeconds(),
    day = (d: number) => new Date((now - d * 86400) * 1000).toISOString().slice(0, 10).replaceAll('-', '');
  const results = await Promise.allSettled([run(kind, day(2)), run(kind, day(1)), run(kind, day(0))]);
  const runs = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  if (!runs.length) throw (results[0] as PromiseRejectedResult).reason;
  const { lat, lon, cols, rows, secs } = runs.at(-1)!;
  const step = secs[1] - secs[0],
    start = Math.floor((now - 24 * H) / step) * step,
    frames = Math.ceil((now + 75 * H - start) / step) + 1;
  const bytes = Buffer.alloc(cols * rows * frames * 3),
    uvScale = kind === 'wave' ? 0.1 : 0.025;
  let valid = 0;
  for (let f = 0; f < frames; f++) {
    const t = start + f * step;
    const r = runs
      .slice()
      .reverse()
      .find((r) => r.secs.includes(t) && r.rows === rows && r.cols === cols);
    if (!r) continue;
    const offset = r.secs.indexOf(t) * rows * cols;
    const wet = (i: number, j: number) =>
      i >= 0 && i < rows && j >= 0 && j < cols && r.vars.every((v) => Number.isFinite(v[offset + i * cols + j]));
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        // Exclude the narrow model channel at the inlet, even when HYCOM assigns it a value.
        if (!wet(i, j) || !(wet(i + 1, j) || wet(i - 1, j)) || !(wet(i, j - 1) || wet(i, j + 1)) || lon[j] > -8.76)
          continue;
        const [a, b, d] = r.vars.map((v) => v[offset + i * cols + j]);
        const u = kind === 'wave' ? -a * Math.sin((d * Math.PI) / 180) : a,
          v = kind === 'wave' ? -a * Math.cos((d * Math.PI) / 180) : b;
        if (Math.hypot(u, v) > 127 * uvScale) continue;
        const p = (f * rows * cols + (rows - i - 1) * cols + j) * 3;
        bytes[p] = 128 + Math.round(u / uvScale);
        bytes[p + 1] = 128 + Math.round(v / uvScale);
        bytes[p + 2] = kind === 'wave' ? Math.max(1, Math.min(255, Math.round(b * 10))) : 1;
        valid++;
      }
  }
  if (!valid) throw Error('No sea data');
  return {
    meta: {
      cols,
      rows,
      lonMin: lon[0],
      latMax: lat.at(-1)!,
      dlon: lon[1] - lon[0],
      dlat: lat[1] - lat[0],
      start,
      frames,
      stepSeconds: step,
      kind,
      uvScale,
      extraScale: 0.1,
      masked: true,
      source: 'IH · ' + (kind === 'wave' ? 'WAVEWATCH III' : 'HYCOM'),
    },
    bytes: bytes.toString('base64'),
    issued: secs[0],
  };
}
