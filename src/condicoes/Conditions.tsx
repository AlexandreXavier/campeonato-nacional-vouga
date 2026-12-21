'use client';
import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import {
  Search,
  Wind,
  Waves,
  MoveHorizontal,
  Layers,
  Share2,
  Sun,
  Moon,
  Maximize,
  Minimize,
  LocateFixed,
  House,
  Plus,
  Minus,
  X,
  Pause,
  Play,
  PanelRightOpen,
  PanelRightClose,
  TriangleAlert,
  Info,
  ChevronUp,
  TableProperties,
  Radio,
  MapPin,
} from 'lucide-react';
import { useLang } from '../i18n';
import {
  activeWarnings,
  compass,
  dateLabel,
  hour,
  HOME,
  H,
  modelIds,
  models,
  nowSeconds,
  readView,
  stations,
  tideAt,
  type Point,
  type Model,
} from './data/model';
import { useWeather } from './data/useWeather';
import { rampGradient, SCALE, windColour, type Theme, type FlowKind } from './data/ramp';
import type { Controller, Pin } from './map/controller';
import type { LayerGroup } from './map/groups';
import { Summary, Forecast, Station, format, seriesValue, stationData, unitFor } from './Readings';
import places from './places.json';
const Share = lazy(() => import('./Share'));
const groups: LayerGroup[] = ['chart', 'stations', 'gates', 'marks', 'terrain'];
const themes: Theme[] = ['day', 'night', 'red'];
const tidy = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
function locationName(point: Point) {
  const dist = (p: number[]) => Math.hypot((p[0] - point[0]) * 84, (p[1] - point[1]) * 111);
  if (dist(HOME) < 1.1) return 'Costa Nova';
  const place = places.slice().sort((a, b) => dist(a.lngLat) - dist(b.lngLat))[0];
  return dist(place.lngLat) < 2.5 ? place.name : point[1].toFixed(3) + '° N · ' + (-point[0]).toFixed(3) + '° W';
}
export default function Conditions() {
  const pt = useLang().lang === 'pt',
    tr = (a: string, b: string) => (pt ? a : b);
  const w = useWeather(),
    { now, data, fields } = w;
  const el = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    drag = useRef(0);
  const [map, setMap] = useState<Controller>(),
    [status, setStatus] = useState('loading');
  const [theme, setTheme] = useState<Theme>('day'),
    [point, setPoint] = useState<Point>(HOME),
    [zoom, setZoom] = useState(12);
  const [model, setModel] = useState<Model>('icon_eu'),
    [flow, setFlow] = useState<FlowKind | 'off'>('wind');
  const [hidden, setHidden] = useState<Set<LayerGroup>>(new Set()),
    [gps, setGps] = useState<Point>();
  const [time, setTime] = useState<number | null>(null),
    [playing, play] = useState(false),
    [modal, open] = useState(''),
    [query, search] = useState('');
  const [full, fullscreen] = useState(false),
    [collapsed, collapse] = useState(false),
    [sheet, expand] = useState(0);
  const [notice, setNotice] = useState(''),
    [mounted, mount] = useState(false);
  const t = time == null ? now : Math.min(now + 72 * H, Math.max(now - 24 * H, time)),
    place = locationName(point),
    from = now - 24 * H,
    end = now + 72 * H;
  const props = { pt, weather: w, point, model, t, theme, place };
  const alerts = activeWarnings(data.warnings?.data ?? [], now),
    alert = alerts[0];
  const wind = fields[model]?.sample(...point, t);
  const field = flow === 'off' ? undefined : fields[flow === 'wind' ? model : flow];
  const wave = flow === 'wave' ? field?.wave(...point, t) : null,
    current = flow === 'current' ? field?.current(...point, t) : null;
  const reading =
    flow === 'wind'
      ? wind && format(wind.kn, 1) + ' kn ' + compass(wind.from, pt)
      : flow === 'wave'
        ? wave && format(wave.m, 1) + ' m · ' + format(wave.s) + ' s ' + compass(wave.from, pt)
        : current && format(current.kn, 1) + ' kn → ' + compass(current.to, pt);
  const tide = tideAt(data.tide?.data, t);
  useEffect(() => {
    let dead = false,
      controller: Controller | undefined;
    const view = readView(new URLSearchParams(location.hash.slice(1) || location.search), nowSeconds());
    let initial: Theme = 'day';
    try {
      const saved = localStorage.getItem('vouga-appearance');
      initial = themes.find((k) => k === saved) ?? 'day';
      const off = JSON.parse(localStorage.getItem('vouga-camadas') || '[]');
      setHidden(new Set(groups.filter((g) => off.includes(g))));
    } catch {}
    mount(true);
    setTheme(initial);
    setPoint(view.point);
    setModel(view.model);
    setFlow(view.flow);
    setTime(view.time);
    if (view.missed != null && view.time)
      setNotice(
        tr('Hora indisponível', 'Unavailable time') +
          ' · ' +
          dateLabel(view.missed, pt) +
          ' ' +
          hour(view.missed) +
          ' → ' +
          dateLabel(view.time, pt) +
          ' ' +
          hour(view.time),
      );
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) {
      setStatus('lost');
      return;
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    import('./map/controller')
      .then(({ attach }) => {
        if (dead || !el.current) return;
        controller = attach(
          el.current,
          { ...view, theme: initial },
          (p, z) => {
            setPoint(p);
            setZoom(z);
          },
          setStatus,
        );
        setMap(controller);
      })
      .catch((e) => {
        console.warn(e);
        if (!dead) setStatus('lost');
      });
    return () => {
      dead = true;
      controller?.remove();
    };
  }, []);
  useEffect(() => {
    if (mounted)
      try {
        localStorage.setItem('vouga-appearance', theme);
        localStorage.setItem('vouga-camadas', JSON.stringify([...hidden]));
      } catch {}
  }, [theme, hidden, mounted]);
  useEffect(() => {
    map?.update(theme, hidden, field, t);
  }, [map, theme, hidden, field, t]);
  useEffect(() => {
    if (!map) return;
    const pins: Pin[] = [];
    if (!hidden.has('stations'))
      for (const { id, point, name } of stations) {
        if (id === 'buoy') continue;
        const obs = seriesValue(stationData(w, id), now, id);
        if (obs)
          pins.push({
            point: [...point],
            label: name.split(' · ')[1] + ' · ' + format(obs.value, 1) + ' ' + unitFor(id),
            kind: 'station',
            action: () => open(id),
          });
      }
    if (!hidden.has('gates') && tide)
      pins.push({
        point: [-8.7602, 40.6415],
        label: (tide.rising ? '↗ ' : '↘ ') + format(tide.value, 2) + ' m',
        kind: 'tide',
        action: () => open('gauge'),
      });
    if (gps) pins.push({ point: gps, label: 'GPS', kind: 'gps' });
    map.pins(pins);
  }, [map, data, now, hidden, gps, tide?.rising, tide?.value]);
  useEffect(() => {
    if (!playing) return;
    if (t >= end) {
      play(false);
      return;
    }
    const tick = setInterval(() => setTime((prev) => Math.min(end, (prev ?? now) + 300)), 100);
    return () => clearInterval(tick);
  }, [playing, now, t >= end]);
  useEffect(() => {
    if (modal) {
      play(false);
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modal) fullscreen(false);
    };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [modal]);
  const fly = (p: Point = HOME, z?: number) => {
    map?.fly(p, z);
    if (!map) setPoint(p);
    open('');
    expand(0);
  };
  const locate = () => {
    const denied = () =>
      setNotice(
        tr('Localização indisponível. Pode pesquisar um local.', 'Location unavailable. You can search for a place.'),
      );
    if (!navigator.geolocation) return denied();
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (c.longitude < -9.05 || c.longitude > -8.45 || c.latitude < 40.35 || c.latitude > 40.9)
          return setNotice(tr('Fora da área da Ria de Aveiro.', 'Outside the Aveiro area.'));
        const pos: Point = [c.longitude, c.latitude];
        setGps(pos);
        fly(pos, 14);
      },
      denied,
      { timeout: 10000 },
    );
  };
  const warningType = (kind: string) =>
    pt
      ? kind
      : ((
          {
            'Agitação Marítima': 'Rough seas',
            Vento: 'Wind',
            Precipitação: 'Rain',
            Nevoeiro: 'Fog',
            Trovoada: 'Thunderstorms',
            'Tempo Quente': 'Hot weather',
            'Tempo Frio': 'Cold weather',
            Neve: 'Snow',
          } as Record<string, string>
        )[kind] ?? kind);
  const labels = { wind: tr('Vento', 'Wind'), current: tr('Corrente', 'Current'), wave: tr('Ondas', 'Waves') };
  const titles: Record<string, string> = {
    search: tr('Pesquisar local', 'Find a place'),
    layers: tr('Camadas e aparência', 'Layers and appearance'),
    share: tr('Partilhar', 'Share'),
    forecast: tr('Previsão', 'Forecast'),
    alerts: tr('Avisos para Aveiro', 'Aveiro warnings'),
    info: tr('Fontes e cobertura', 'Sources and coverage'),
    ...Object.fromEntries(stations.map((s) => [s.id, s.name])),
  };
  const tool = (title: string, Icon: typeof Search, fn: () => void) => (
    <button type="button" aria-label={title} title={title} onClick={fn}>
      <Icon />
    </button>
  );
  const choose = (v: number | null) => {
    play(false);
    setTime(v == null ? null : Math.max(from, Math.min(end, v)));
    open('');
  };
  const delayed = w.late.map((k) =>
    k in models
      ? models[k as Model]
      : (
          {
            stations: tr('Estações', 'Stations'),
            gauge: tr('Marégrafo', 'Gauge'),
            buoy: tr('Boia', 'Buoy'),
            warnings: tr('Avisos', 'Warnings'),
            tide: tr('Maré', 'Tide'),
            wave: labels.wave,
            current: labels.current,
          } as Record<string, string>
        )[k],
  );
  const error =
    notice ||
    (w.offline
      ? tr('Sem ligação · últimos dados carregados', 'Offline · last loaded data')
      : w.late.length
        ? tr('Dados em atraso ou indisponíveis', 'Delayed or missing data') + ' · ' + delayed.join(', ')
        : '');
  const searchResults = [
    { name: 'Costa Nova', lngLat: HOME },
    ...stations.map((s) => ({ name: s.name, lngLat: s.point, id: s.id })),
    ...places,
  ].filter((p) => tidy(p.name).includes(tidy(query)));
  if (!mounted) return <div className="wx-loading">{tr('A abrir a Ria de Aveiro…', 'Opening the Ria de Aveiro…')}</div>;
  return (
    <div className={'wx ' + theme + (full ? ' wx-full' : '') + (collapsed ? ' wx-closed' : '') + ' wx-sheet-' + sheet}>
      {alert && (
        <button className={'wx-alert ' + alert.level} onClick={() => open('alerts')}>
          <TriangleAlert />
          <b>
            IPMA ·{' '}
            {alert.level === 'red'
              ? tr('Vermelho', 'Red')
              : alert.level === 'orange'
                ? tr('Laranja', 'Orange')
                : tr('Amarelo', 'Yellow')}
          </b>
          <span>
            {warningType(alert.type)} ·{' '}
            {alert.from > now
              ? dateLabel(alert.from, pt) + ' ' + hour(alert.from)
              : tr('até ', 'until ') + hour(alert.to)}
          </span>
          {alerts.length > 1 && <b>+{alerts.length - 1}</b>}
        </button>
      )}
      {error && (
        <button className="wx-error" onClick={() => (notice ? setNotice('') : open('info'))}>
          {error}
          {notice ? <X /> : <Info />}
        </button>
      )}
      <div className="wx-body">
        <div className="wx-stage">
          <div className="wx-map" ref={el} />
          {!hidden.has('stations') && data.buoy && status !== 'lost' && (
            <button className="wx-buoy" onClick={() => open('buoy')}>
              ↑ Leixões · 77 km
            </button>
          )}
          {status === 'lost' && (
            <div className="wx-lost">
              <p>{tr('Mapa indisponível. Consulte os dados no painel.', 'Map unavailable. See the readings panel.')}</p>
              <button className="wx-action" onClick={() => open('forecast')}>
                {titles.forecast}
              </button>
            </div>
          )}
          {status === 'loading' && <div className="wx-loading">{tr('A carregar a carta…', 'Loading chart…')}</div>}
          <div className="wx-tools">
            <div className="wx-bar">
              {tool(titles.search, Search, () => {
                search('');
                open('search');
              })}
              {(
                [
                  ['wind', Wind],
                  ['current', MoveHorizontal],
                  ['wave', Waves],
                ] as const
              ).map(([k, Icon]) => (
                <button key={k} aria-pressed={flow === k} onClick={() => setFlow(flow === k ? 'off' : k)}>
                  <Icon />
                  {labels[k]}
                </button>
              ))}
            </div>
            <div className="wx-model">
              <select
                value={model}
                aria-label={tr('Modelo de vento', 'Wind model')}
                onChange={(e) => {
                  setModel(e.target.value as Model);
                  setFlow('wind');
                }}
              >
                {modelIds.map((m) => (
                  <option key={m} value={m}>
                    {models[m]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="wx-actions wx-bar">
            {tool(titles.layers, Layers, () => open('layers'))}
            {tool(titles.share, Share2, () => open('share'))}
            {tool(tr('Localização GPS', 'GPS location'), LocateFixed, locate)}
            {tool(tr('Campo de regatas', 'Racing area'), House, () => fly())}
            {tool(
              full ? tr('Sair do ecrã inteiro', 'Exit full screen') : tr('Ecrã inteiro', 'Full screen'),
              full ? Minimize : Maximize,
              () => fullscreen(!full),
            )}
            <button className="wx-zoom" aria-label="Zoom +" onClick={() => map?.zoom(1)}>
              <Plus />
            </button>
            <button className="wx-zoom" aria-label="Zoom −" onClick={() => map?.zoom(-1)}>
              <Minus />
            </button>
          </div>
          {collapsed && (
            <div className="wx-reopen wx-bar">
              {tool(tr('Abrir painel', 'Open panel'), PanelRightOpen, () => collapse(false))}
            </div>
          )}
          {status !== 'lost' && status !== 'loading' && (
            <div className="wx-target">
              <i />
              {flow !== 'off' && <span>{reading || (!field && !w.done ? '…' : tr('Sem dados', 'No data'))}</span>}
            </div>
          )}
          {flow !== 'off' && (
            <div className="wx-legend">
              <small>
                {labels[flow]} · {SCALE[flow].unit}
                {flow !== 'wind' ? ' · ' + tr('Só ao largo', 'Offshore only') : ''}
              </small>
              <div style={{ background: rampGradient(theme, flow) }} />
              <div>
                {SCALE[flow].ticks.map((v) => (
                  <span key={v}>{v}</span>
                ))}
              </div>
            </div>
          )}
          <button className="wx-credit" onClick={() => open('info')}>
            <Info />
            {tr('Não serve para navegação', 'Not for navigation')} · © OSM · EMODnet
          </button>
        </div>
        <aside className="wx-panel">
          <button
            className="wx-grip"
            aria-label={tr('Mudar altura do painel', 'Resize panel')}
            onPointerDown={(e) => {
              drag.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              const dy = drag.current - e.clientY;
              if (Math.abs(dy) > 18) {
                expand(Math.max(0, Math.min(2, sheet + Math.sign(dy))));
                drag.current = -1;
              }
            }}
            onClick={() => {
              if (drag.current !== -1) expand((sheet + 1) % 3);
              drag.current = 0;
            }}
          >
            <span />
            {place}
            <ChevronUp />
          </button>
          <div className="wx-panel-head">
            <span>{tr('Condições', 'Conditions')}</span>
            {tool(tr('Recolher painel', 'Collapse panel'), PanelRightClose, () => collapse(true))}
          </div>
          <div className="wx-content" key={sheet}>
            <Summary {...props} open={open} />
          </div>
        </aside>
      </div>
      <div className="wx-time">
        <button
          className="wx-play"
          aria-label={playing ? tr('Pausa', 'Pause') : tr('Reproduzir', 'Play')}
          onClick={() => {
            if (t >= end) setTime(from);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          className="wx-stamp"
          onClick={() => (matchMedia('(max-width:820px)').matches ? expand((sheet + 1) % 3) : open('forecast'))}
        >
          <b>
            {format(wind?.kn)} kn {wind && compass(wind.from, pt)}
          </b>
          <span>
            {dateLabel(t, pt)} · {hour(t)}
          </span>
        </button>
        <button className="wx-now" aria-pressed={time == null} onClick={() => choose(null)}>
          {tr('Agora', 'Now')}
        </button>
        <div className="wx-track">
          <div className="wx-bars">
            {Array.from({ length: 96 }, (_, i) => {
              const a = fields[model]?.sample(...point, from + H * i);
              return <i key={i} style={{ background: a ? windColour(theme, a.kn) : undefined }} />;
            })}
          </div>
          <input
            aria-label={tr('Hora da previsão', 'Forecast time')}
            aria-valuetext={dateLabel(t, pt) + ' ' + hour(t)}
            type="range"
            min={from}
            max={end}
            step={300}
            value={t}
            onChange={(e) => choose(Number(e.target.value))}
          />
          <div className="wx-hours">
            {[-24, 0, 24, 48, 72].map((v) => (
              <button key={v} onClick={() => choose(v ? now + v * H : null)}>
                {v === 0 ? tr('Agora', 'Now') : (v > 0 ? '+' : '') + v + ' h'}
              </button>
            ))}
          </div>
        </div>
        <button className="wx-fc" onClick={() => open('forecast')}>
          <TableProperties />
          {tr('Previsão', 'Forecast')}
        </button>
      </div>
      <dialog
        ref={dialog}
        className={'wx-dialog ' + (modal === 'forecast' ? 'wx-wide' : '')}
        aria-labelledby="wx-title"
        onCancel={() => open('')}
        onClick={(e) => {
          if (e.target === dialog.current) open('');
        }}
      >
        <div className="wx-dialog-head">
          <h2 id="wx-title">{titles[modal]}</h2>
          {tool(tr('Fechar', 'Close'), X, () => open(''))}
        </div>
        <div className="wx-modal-content">
          {modal === 'search' && (
            <>
              <input
                aria-label={titles.search}
                placeholder={tr('Localidade ou estação', 'Place or station')}
                ref={(node) => {
                  if (node) requestAnimationFrame(() => node.focus());
                }}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {!searchResults.length && <p>{tr('Sem resultados', 'No results')}</p>}
              {searchResults.map((p) => (
                <button
                  className="wx-option"
                  key={p.name}
                  onClick={() => {
                    if ('id' in p) {
                      if (p.id !== 'buoy') fly([...p.lngLat] as Point, 13);
                      open(String(p.id));
                    } else fly(p.lngLat as Point, 13);
                  }}
                >
                  {'id' in p ? <Radio /> : <MapPin />}
                  {p.name}
                </button>
              ))}
            </>
          )}
          {modal === 'layers' && (
            <>
              <div className="wx-bar">
                {themes.map((k, i) => (
                  <button key={k} aria-pressed={theme === k} onClick={() => setTheme(k)}>
                    {i === 0 ? <Sun /> : <Moon />}
                    {(pt ? ['Dia', 'Noite', 'Vermelho'] : ['Day', 'Night', 'Red'])[i]}
                  </button>
                ))}
              </div>
              {groups.map((g, i) => (
                <label className="wx-option" key={g}>
                  <input
                    type="checkbox"
                    checked={!hidden.has(g)}
                    onChange={() => {
                      const s = new Set(hidden);
                      if (s.has(g)) s.delete(g);
                      else s.add(g);
                      setHidden(s);
                    }}
                  />
                  {
                    (pt
                      ? ['Carta náutica', 'Estações', 'Maré na Barra', 'Marcas', 'Relevo']
                      : ['Nautical chart', 'Stations', 'Barra tide', 'Marks', 'Terrain'])[i]
                  }
                </label>
              ))}
              <p>
                {tr('Toque no fluxo selecionado para o desligar.', 'Select the active flow again to switch it off.')}
              </p>
            </>
          )}
          {modal === 'forecast' && <Forecast {...props} choose={choose} />}
          {stations.some((s) => s.id === modal) && <Station id={modal} weather={w} pt={pt} />}
          {modal === 'alerts' &&
            alerts.map((a) => (
              <section key={a.type + a.from}>
                <h3>
                  {warningType(a.type)} ·{' '}
                  {a.level === 'red'
                    ? tr('Vermelho', 'Red')
                    : a.level === 'orange'
                      ? tr('Laranja', 'Orange')
                      : tr('Amarelo', 'Yellow')}
                </h3>
                <b>
                  {dateLabel(a.from, pt)} {hour(a.from)} – {dateLabel(a.to, pt)} {hour(a.to)}
                </b>
                <p lang="pt-PT">
                  {!pt && 'IPMA (PT) · '}
                  {a.text}
                </p>
                <a href="https://www.ipma.pt/pt/otempo/prev-sam/?p=AVR" target="_blank" rel="noreferrer">
                  IPMA · Aveiro ↗
                </a>
              </section>
            ))}
          {modal === 'info' && (
            <>
              <p>
                {tr(
                  'Não serve para navegação. Os canais da Ria não têm levantamento batimétrico nesta carta.',
                  'Not for navigation. Lagoon channels are unsurveyed on this chart.',
                )}
              </p>
              <p>
                © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · OpenSeaMap · Protomaps · ODbL ·
                Terrain Tiles · EMODnet Bathymetry CC BY 4.0
              </p>
              <p>
                <a href="https://open-meteo.com/">Open-Meteo</a> · DWD, ECMWF, UKMO, Météo-France, NOAA · CC BY 4.0
              </p>
              <p>
                <a href="https://www.hidrografico.pt/">Instituto Hidrográfico</a> · HYCOM / WW3 · CC BY 4.0 ·{' '}
                {tr('Marégrafo e boia', 'Gauge and buoy')} CC BY-NC 4.0 · <a href="https://api.ipma.pt/">IPMA</a>
              </p>
              <h3>{tr('Últimas recolhas', 'Last retrieval')}</h3>
              {Object.values(w.data).map((p) => (
                <div key={p.id} className="wx-row">
                  {p.id}
                  <b>
                    {dateLabel(p.updated, pt)} · {hour(p.updated)}
                  </b>
                </div>
              ))}
            </>
          )}
          {modal === 'share' && (
            <Suspense fallback="…">
              <Share {...props} map={map} flow={flow} zoom={zoom} live={time == null} hidden={hidden} />
            </Suspense>
          )}
        </div>
      </dialog>
    </div>
  );
}
