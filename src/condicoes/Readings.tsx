import { useEffect, useRef } from 'react';
import { ArrowDown, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react';
import {
  compass,
  dateLabel,
  hour,
  H,
  models,
  modelIds,
  SEA,
  stations,
  tideAt,
  type Point,
  type Model,
  type Series,
} from './data/model';
import { weatherAt, type useWeather } from './data/useWeather';
import { windColour, type Theme } from './data/ramp';

export type Weather = ReturnType<typeof useWeather>;
export type ReadingProps = {
  pt: boolean;
  weather: Weather;
  point: Point;
  model: Model;
  t: number;
  theme: Theme;
  place: string;
};
export const format = (v: number | null | undefined, d = 0) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d));
export const stationData = (w: Weather, id: string) =>
  id === 'buoy' ? w.data.buoy?.data : id === 'gauge' ? w.data.gauge?.data : w.data.stations?.data[id];
export const unitFor = (id: string) => (id === 'buoy' || id === 'gauge' ? 'm' : 'kn');
export function seriesValue(s: Series | undefined, t: number, id: string) {
  const last = s
    ?.slice()
    .reverse()
    .find((p) => p.time <= t);
  return last && t - last.time < (id === 'gauge' ? 1 : 3) * H ? last : undefined;
}
export function Graph({ values, label }: { values: (number | null | undefined)[]; label: string }) {
  const valid = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!valid.length) return null;
  const min = Math.min(...valid),
    max = Math.max(...valid);
  const lines = values
    .map((v, i) =>
      v == null
        ? ''
        : (values[i - 1] == null ? 'M' : 'L') +
          (i * 300) / Math.max(values.length - 1, 1) +
          ',' +
          (54 - (48 * (v - min)) / (max - min || 1)),
    )
    .join(' ');
  return (
    <svg
      className="wx-chart"
      viewBox="0 0 300 60"
      role="img"
      aria-label={label + ' ' + format(min, 1) + ' – ' + format(max, 1)}
      preserveAspectRatio="none"
    >
      <path d="M0 6H300M0 30H300M0 54H300" stroke="currentColor" opacity=".14" />
      <path d={lines} fill="none" stroke="var(--wx-line)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
export function Summary({
  pt,
  weather: w,
  point,
  model,
  t,
  place,
  open,
}: ReadingProps & { open: (name: string) => void }) {
  const { data, fields, now } = w;
  const wind = fields[model]?.sample(...point, t),
    tide = tideAt(data.tide?.data, t),
    waves = fields.wave?.wave(...SEA, t),
    current = fields.current?.current(...SEA, t);
  const [temp, rain, pressure] = weatherAt(data[model]?.data, point, t);
  const packet = data[model];
  const labels = pt
    ? ['Rajadas', 'Temperatura', 'Precipitação', 'Pressão']
    : ['Gusts', 'Temperature', 'Rain', 'Pressure'];
  const rising = pt ? 'Enchente' : 'Rising',
    falling = pt ? 'Vazante' : 'Falling';
  const tr = (a: string, b: string) => (pt ? a : b);
  return (
    <>
      <div className="wx-place">
        <small>
          {dateLabel(t, pt)} · {hour(t)} · {tr('Hora de Portugal', 'Lisbon time')}
        </small>
        <h1>{place}</h1>
      </div>
      <div className="wx-hero">
        <div>
          <small>
            {tr('Vento', 'Wind')} · {models[model]}
          </small>
          <div className="wx-big">
            {format(wind?.kn)} <span>kn {wind && compass(wind.from, pt)}</span>
          </div>
        </div>
        <div className="wx-compass">
          {wind && <ArrowDown strokeWidth={2.5} size={46} style={{ transform: 'rotate(' + wind.from + 'deg)' }} />}
          <b>N</b>
        </div>
      </div>
      <div className="wx-pairs">
        {[
          format(wind?.gustKn) + ' kn',
          format(temp, 1) + ' °C',
          format(rain, 1) + ' mm',
          format(pressure) + ' hPa',
        ].map((v, i) => (
          <div key={i}>
            <small>{labels[i]}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <p className="wx-note">
        {packet ? (
          <>
            Open-Meteo · {tr('Recolha', 'Fetched')} {hour(packet.updated)}
            {w.late.includes(model) && tr(' · Em atraso', ' · Delayed')}
          </>
        ) : w.done ? (
          tr('Sem dados', 'No data')
        ) : (
          tr('A atualizar…', 'Updating…')
        )}
      </p>
      <button className="wx-action" onClick={() => open('forecast')}>
        {tr('Previsão e modelos', 'Forecast and models')} · 72 h <ChevronRight />
      </button>
      <section>
        <h2>{tr('Maré na Barra', 'Barra tide')}</h2>
        <div className="wx-row">
          <strong>{format(tide?.value, 2)} m</strong>
          {tide && (
            <span>
              {tide.rising ? <TrendingUp /> : <TrendingDown />} {tide.rising ? rising : falling}
            </span>
          )}
        </div>
        <Graph
          label={tr('Maré', 'Tide')}
          values={Array.from({ length: 49 }, (_, i) => tideAt(data.tide?.data, t + i * 1800)?.value)}
        />
        <div className="wx-row">
          <span>{tr('Próxima preia-mar', 'Next high tide')}</span>
          <b>{tide?.next ? dateLabel(tide.next.time, pt) + ' · ' + hour(tide.next.time) : '—'}</b>
        </div>
        <p className="wx-note">
          IH · {tr('Previsão interpolada · zero hidrográfico', 'Interpolated prediction · chart datum')}
        </p>
      </section>
      <section>
        <h2>{tr('Ao largo da Barra', 'Offshore at Barra')}</h2>
        <div className="wx-row">
          {tr('Ondas', 'Waves')}
          <b>{waves ? format(waves.m, 1) + ' m · ' + format(waves.s) + ' s · ' + compass(waves.from, pt) : '—'}</b>
        </div>
        <div className="wx-row">
          {tr('Corrente', 'Current')}
          <b>{current ? format(current.kn, 1) + ' kn ' + tr('para ', 'to ') + compass(current.to, pt) : '—'}</b>
        </div>
        <p className="wx-note">IH · HYCOM / WAVEWATCH III · 40.64° N, 8.83° W</p>
      </section>
      <section>
        <h2>{tr('Estações e boia', 'Stations and buoy')}</h2>
        {stations.map(({ name, id }) => {
          const p = seriesValue(stationData(w, id), now, id);
          return (
            <button key={id} className="wx-row wx-station" onClick={() => open(id)}>
              <span>
                {name}
                <small>{p ? hour(p.time) : tr('Sem leitura recente', 'No recent reading')}</small>
              </span>
              <b>
                {format(p?.value, 1)} {unitFor(id)}
              </b>
              <ChevronRight />
            </button>
          );
        })}
      </section>
    </>
  );
}
export function Station({ id, pt, weather: w }: { id: string; pt: boolean; weather: Weather }) {
  const series = stationData(w, id) ?? [],
    unit = unitFor(id),
    p = series.at(-1);
  if (!p) return <p>{pt ? 'Sem dados' : 'No data'}</p>;
  return (
    <>
      <p>
        {pt ? 'Última observação' : 'Last observation'} · {dateLabel(p.time, pt)} {hour(p.time)} ·{' '}
        {id === 'gauge' ? 'ZH' : id === 'buoy' ? 'Hm0' : 'IPMA'}
      </p>
      <h2>
        {format(p.value, 2)} {unit} {p.direction != null && compass(p.direction, pt)}{' '}
        {p.temp != null && ' · ' + format(p.temp, 1) + ' °C'}
      </h2>
      <Graph values={series.map((x) => x.value)} label={unit} />
      <div className="wx-scroll">
        <table>
          <thead>
            <tr>
              {[
                pt ? 'Hora' : 'Time',
                unit,
                '°',
                '°C',
                ...(id === 'buoy' ? ['Hmax (m)', 'Tp (s)'] : id === 'gauge' ? [] : ['RH %']),
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {series
              .slice()
              .reverse()
              .filter((_, i) => id !== 'gauge' || i % 5 === 0)
              .map((x) => (
                <tr key={x.time}>
                  <td>
                    {dateLabel(x.time, pt)} {hour(x.time)}
                  </td>
                  <td>{format(x.value, 2)}</td>
                  <td>{format(x.direction)}</td>
                  <td>{format(x.temp, 1)}</td>
                  {id === 'buoy' ? (
                    <>
                      <td>{format(x.max, 1)}</td>
                      <td>{format(x.period, 1)}</td>
                    </>
                  ) : (
                    id !== 'gauge' && <td>{format(x.humidity)}</td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function Forecast({
  pt,
  weather: w,
  point,
  model,
  theme,
  t,
  place,
  choose,
}: ReadingProps & { choose: (t: number) => void }) {
  const scroll = useRef<HTMLDivElement>(null);
  const times = Array.from({ length: 97 }, (_, i) => Math.floor(w.now / H) * H + (i - 24) * H);
  const cols = times.map((h) => {
    const wind = w.fields[model]?.sample(...point, h),
      sea = w.fields.wave?.wave(...SEA, h);
    const met = weatherAt(w.data[model]?.data, point, h);
    return [
      ...modelIds.map((id) => format(w.fields[id]?.sample(...point, h)?.kn, 1)),
      wind ? compass(wind.from, pt) : '—',
      format(wind?.gustKn),
      format(met[0], 1),
      format(met[1], 1),
      format(met[2]),
      format(tideAt(w.data.tide?.data, h)?.value, 2),
      format(sea?.m, 1),
      format(sea?.s),
      format(w.fields.current?.current(...SEA, h)?.kn, 1),
    ];
  });
  const labels = [
    ...modelIds.map((m) => models[m] + ' · kn'),
    ...(pt
      ? [
          'Direção',
          'Rajadas · kn',
          'Temp. · °C',
          'Chuva · mm',
          'Pressão · hPa',
          'Maré · m',
          'Ondas · m',
          'Período · s',
          'Corrente · kn',
        ]
      : [
          'Direction',
          'Gusts · kn',
          'Temp. · °C',
          'Rain · mm',
          'Pressure · hPa',
          'Tide · m',
          'Waves · m',
          'Period · s',
          'Current · kn',
        ]),
  ];
  useEffect(() => {
    const el = scroll.current;
    if (el)
      el.scrollLeft = Math.max(
        0,
        (el.querySelector<HTMLElement>('[aria-current=true]')?.offsetLeft ?? 0) - el.clientWidth / 2,
      );
  }, []);
  return (
    <>
      <p>
        {place} · {models[model]} · {pt ? 'Histórico do modelo e previsão' : 'Model history and forecast'}
      </p>
      <Graph label={models[model] + ' (kn)'} values={times.map((h) => w.fields[model]?.sample(...point, h)?.kn)} />
      <div className="wx-scroll" ref={scroll}>
        <table>
          <thead>
            <tr>
              <th>{pt ? 'Hora local' : 'Local time'}</th>
              {times.map((h) => (
                <th key={h} aria-current={Math.abs(t - h) < 1800}>
                  <button onClick={() => choose(h)}>
                    {dateLabel(h, pt)}
                    <br />
                    {hour(h)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((l, i) => (
              <tr key={l}>
                <th>{l}</th>
                {cols.map((c, j) => (
                  <td
                    key={j}
                    style={
                      i < 5 && c[i] !== '—'
                        ? { borderBottom: '4px solid ' + windColour(theme, Number(c[i])) }
                        : undefined
                    }
                  >
                    {c[i]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="wx-note">
        {pt
          ? 'Maré na Barra (ZH) · Ondas e corrente ao largo · Escolha uma hora para a ver no mapa.'
          : 'Barra tide (chart datum) · Offshore waves and current · Select a time to see it on the map.'}
      </p>
    </>
  );
}
