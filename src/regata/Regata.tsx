'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  SlidersHorizontal,
  History,
  ChevronRight,
  Pause,
  SkipForward,
  SkipBack,
  Map as MapIcon,
  Video,
  Volume2,
  VolumeX,
  Settings2,
  X,
  Flag,
  Share2,
  Trophy,
  ChartNoAxesCombined,
  Monitor,
  Anchor,
  ArrowLeft,
  Wind,
  List,
} from 'lucide-react';
import { useLang } from '../i18n';
import { models, dateLabel, hour, type Model } from '../condicoes/data/model';
import { initial, boat, bearing, color, decode, encode, idOf, profiles, offset, weather, type Setup } from './course';
import { order, start, caption, recent, wind, timecode, type Heat, type Race } from './race';
import { draw, type Scene, type Picture, type Row } from './visual';
import { Ambience } from './media';
import { Analysis, ExportPanel, Results } from './Panels';
import Configure from './Configure';
import { Helm } from './Helm';

const localKey = 'vouga:regata:v1';
function stored() {
  try {
    const a = JSON.parse(localStorage.getItem(localKey) ?? '[]');
    return Array.isArray(a) ? (a.filter((x) => typeof x === 'string').slice(0, 10) as string[]) : [];
  } catch {
    return [];
  }
}
function numberIn(value: string | null, max: number) {
  return Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));
}
const cameras = [
  ['Automático', 'Auto'],
  ['Helicóptero', 'Helicopter'],
  ['Drone', 'Drone'],
  ['Perseguição', 'Chase'],
  ['A bordo', 'On board'],
  ['Boia', 'Mark'],
  ['Chegada', 'Finish'],
  ['Livre', 'Free'],
];
const overlays = [
  ['Largada e chegada', 'Start and finish'],
  ['Laylines', 'Laylines'],
  ['Vantagem', 'Advantage'],
  ['Rastros', 'Trails'],
  ['Nomes', 'Names'],
  ['Velocidade', 'Speed'],
  ['Distância', 'Gap'],
  ['Vento', 'Wind'],
  ['Classificação', 'Standings'],
];
const steps = [0.25, 0.5, 1, 2, 5, 10, 30, 60];
function intro(s: Setup): Heat {
  const tracks = s.boats.map((sail, i) => ({
    sail,
    place: i + 1,
    splits: [],
    penalty: 0,
    finish: 99999,
    profile: i % 5,
    path: [
      {
        t: 0,
        p: offset([0, 0], 120 + i * 39, i * 7),
        heading: 282,
        remaining: i * 5,
        kn: 5,
        distance: 0,
        turns: 0,
        leg: 0,
      },
    ],
  }));
  return { tracks, targets: s.marks.slice(1), index: 0, events: [], end: 99999 };
}
function Dialog({ close, title, children }: { close: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="rg-dialog"
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <header>
          <h2>{title}</h2>
          <button aria-label="×" onClick={close}>
            <X size={21} />
          </button>
        </header>
        <div className="rg-body">{children}</div>
      </div>
    </dialog>
  );
}

export default function Regata({ helmMode = false }: { helmMode?: boolean }) {
  const pt = useLang().lang === 'pt',
    tr = (a: string, b: string) => (pt ? a : b);
  const [demo] = useState(() => {
    const setup = initial();
    return { setup, heats: [intro(setup)] };
  });
  const [incomingWind, setIncomingWind] = useState(false);
  const [config, set] = useState(initial),
    [race, load] = useState<Race>(),
    [previous, remember] = useState<Race>();
  const [heat, setHeat] = useState(0),
    [t, time] = useState(0),
    [playing, play] = useState(false),
    [rate, speed] = useState(10),
    [cam, camera] = useState(0),
    [focus, follow] = useState('');
  const [flat, map] = useState(false),
    [gl, glState] = useState<'loading' | 'ready' | 'lost'>('loading'),
    [busy, wait] = useState(false);
  const [panel, show] = useState(''),
    [msg, note] = useState(''),
    [library, list] = useState<string[]>([]),
    [sync, synced] = useState('');
  const [tv, project] = useState(false),
    [subtitles, captions] = useState(true),
    [voice, speak] = useState(false),
    [sound, listen] = useState(false);
  const [layers, change] = useState([true, false, false, true, true, false, false, true, true]);
  const stage = useRef<HTMLDivElement>(null),
    base = useRef<HTMLCanvasElement>(null),
    ink = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | undefined>(undefined),
    run = useRef<Worker | null>(null),
    fetching = useRef<AbortController | null>(null);
  const free = useRef([2, 22, 0.35]),
    audio = useRef<Ambience | null>(null),
    helm = useRef<Helm | null>(null);
  const r = race ?? demo,
    h = r.heats[heat] ?? r.heats[0],
    s = r.setup,
    hero = !race;
  const rows = hero ? [] : order(h, t);
  const selected = focus || s.boats[0];
  const data = rows.find((x) => x.track.sail === selected);
  const current = wind(s, t, h.index);
  const instant = recent(h, t, Math.max(6, rate * 2));
  const lang = pt ? 0 : 1;
  const useMap = flat || gl !== 'ready';
  const titles: Record<string, string> = {
    configure: tr('Configurar Regata', 'Configure race'),
    library: tr('Rever Regata', 'Replay race'),
    results: tr('Classificação virtual', 'Virtual standings'),
    analysis: tr('Análise tática', 'Tactical analysis'),
    export: tr('Partilhar Regata', 'Share race'),
    settings: tr('Transmissão', 'Broadcast'),
    events: tr('Momentos da manga', 'Heat events'),
    boats: tr('Frota', 'Fleet'),
  };
  function open(key: string) {
    if (!key && busy) {
      run.current?.terminate();
      fetching.current?.abort();
      wait(false);
    }
    if (key !== 'configure') setIncomingWind(false);
    show(key);
    note('');
    if (key && !helm.current) play(false);
  }
  function seek(n: number) {
    time(Math.max(0, Math.min(n, h.end)));
  }
  function stepHeat(index: number) {
    setHeat(index);
    time(0);
    play(true);
  }
  const save = useCallback(
    (cfg: Setup) => {
      const code = encode(cfg);
      try {
        localStorage.setItem(localKey, JSON.stringify([code, ...stored().filter((x) => x !== code)].slice(0, 10)));
      } catch {
        note(pt ? 'Sem espaço para guardar. Copia a ligação.' : 'Storage full. Copy the link.');
      }
      fetch('/api/regata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(code),
      })
        .then((res) => {
          if (!res.ok && res.status !== 401) synced('error');
        })
        .catch(() => synced('error'));
    },
    [pt],
  );
  async function begin(input: Setup, mode: 'new' | 'replay' | 'train' | 'helm' = 'new', opts?: URLSearchParams) {
    fetching.current?.abort();
    run.current?.terminate();
    const ac = new AbortController();
    fetching.current = ac;
    wait(true);
    note('');
    play(false);
    try {
      let cfg = input;
      if (mode === 'new') {
        const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
        cfg = { ...input, seed, change: undefined };
        if (cfg.source !== 'preset') cfg = await weather(cfg, ac.signal);
      }
      if (ac.signal.aborted) return;
      const worker = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' });
      run.current = worker;
      const fail = () => {
        worker.terminate();
        wait(false);
        note(
          tr(
            'Não foi possível concluir o percurso. Encurta as pernas ou afasta as balizas das margens.',
            'Course could not be completed. Shorten legs or move marks away from the banks.',
          ),
        );
      };
      worker.onerror = fail;
      worker.onmessage = (e) => {
        if (ac.signal.aborted) return;
        if (!e.data.race) return fail();
        const next: Race = e.data.race;
        worker.terminate();
        wait(false);
        run.current = null;
        const idx = numberIn(opts?.get('h') ?? null, next.heats.length - 1);
        const manual = mode === 'helm';
        const active = next.heats[idx].tracks.find((x) => x.sail === opts?.get('boat')) ?? next.heats[idx].tracks[0];
        helm.current = manual ? new Helm(cfg, next.heats[idx], active) : null;
        remember(mode === 'train' ? race : undefined);
        load(next);
        setHeat(idx);
        set(cfg);
        time(manual ? start : numberIn(opts?.get('t') ?? null, next.heats[idx].end));
        follow(mode === 'train' ? cfg.change![0] : active.sail);
        camera(manual ? 3 : numberIn(opts?.get('c') ?? null, 7));
        speed(manual ? 1 : 10);
        play(mode !== 'replay');
        show('');
        setIncomingWind(false);
        note('');
        if (mode === 'new' || mode === 'train') save(cfg);
        if (mode !== 'helm') history.replaceState(null, '', '/regata#r=' + encode(cfg));
      };
      worker.postMessage(cfg);
    } catch {
      if (!ac.signal.aborted) {
        wait(false);
        note(
          tr(
            'Vento indisponível para esta hora. Escolhe outro modelo, uma hora válida ou um cenário simulado.',
            'Wind unavailable. Try another model, time or simulated scenario.',
          ),
        );
      }
    }
  }
  useEffect(() => {
    const q = new URLSearchParams(location.search),
      hash = new URLSearchParams(location.hash.slice(1)),
      code = hash.get('r');
    const now = Math.floor(Date.now() / 1000),
      model = q.get('model');
    const init = { ...initial(), epoch: now };
    set(init);
    if (code) {
      const shared = decode(code);
      if (shared) void begin(shared, helmMode ? 'helm' : 'replay', hash);
      else if (helmMode) location.replace('/regata');
      else note(pt ? 'Ligação inválida.' : 'Invalid link.');
    } else if (helmMode) {
      location.replace('/regata');
    } else if (model && Object.hasOwn(models, model)) {
      setIncomingWind(true);
      set({
        ...init,
        model: model as Model,
        source: 'forecast',
        epoch: Math.max(now - 86400, Math.min(now + 259200, Number(q.get('at')) || now)),
      });
      show('configure');
    }
    return () => {
      run.current?.terminate();
      fetching.current?.abort();
      audio.current?.close();
      window.speechSynthesis?.cancel();
    };
    // A shared replay is read only when entering the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const ac = new AbortController(),
      el = base.current!;
    const lost = () => {
      glState('lost');
      map(true);
    };
    el.addEventListener('webglcontextlost', lost);
    const url = '/regata-3d/scene.js';
    if (!el.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true })) lost();
    else
      import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)
        .then((module) => module.create(el, ac.signal))
        .then((obj) => {
          if (!obj) return;
          if (ac.signal.aborted) {
            obj.dispose();
            return;
          }
          scene.current = obj;
          glState('ready');
        })
        .catch(() => {
          if (!ac.signal.aborted) lost();
        });
    return () => {
      ac.abort();
      el.removeEventListener('webglcontextlost', lost);
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, []);
  const paint = useCallback(
    (at: number) => {
      const a = base.current!,
        b = ink.current!,
        renderer = useMap ? undefined : scene.current;
      if (hero && !renderer) {
        b.getContext('2d')?.clearRect(0, 0, b.width, b.height);
        return [];
      }
      const ranking: Row[] = hero
        ? h.tracks.map((track, i) => ({ ...track.path[0], p: offset(track.path[0].p, 282, (at % 120) * 1.5), track }))
        : order(h, at);
      if (helm.current) {
        const me = helm.current.step(at);
        ranking.splice(
          ranking.findIndex((x) => x.track === me.track),
          1,
          me,
        );
      }
      const pic: Picture = {
        s,
        heat: h,
        t: at,
        rows: ranking,
        cam,
        focus: selected,
        hero,
        pt,
        layers: helm.current ? layers.map((v, i) => ([2, 6, 8].includes(i) ? false : v)) : layers,
        free: free.current,
      };
      draw(pic, b, renderer);
      return renderer ? [a, b] : [b];
    },
    [h, s, cam, selected, hero, pt, layers, useMap],
  );
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
  }, [paint]);
  useEffect(() => {
    let id = 0,
      last = 0,
      display = 0,
      elapsed = 0,
      prior = 0;
    const tick = (now: number) => {
      id = requestAnimationFrame(tick);
      if (document.hidden || panel) {
        last = 0;
        return;
      }
      if (!hero && !playing && now - last < 150) return;
      if (hero && matchMedia('(prefers-reduced-motion: reduce)').matches && last) return;
      if (now - last < (hero ? 40 : 30)) return;
      const dt = last ? Math.min(0.2, (now - last) / 1000) : 0;
      last = now;
      if (hero) elapsed += dt;
      else if (playing && !panel) elapsed += dt * rate;
      const at = hero ? elapsed : helm.current ? prior + elapsed : Math.min(h.end, prior + elapsed);
      try {
        latest.current(at);
      } catch {
        if (!useMap) {
          glState('lost');
          map(true);
        }
      }
      if (!hero && playing && !panel && now - display >= 95) {
        display = now;
        time(at);
        if ((!helm.current && at >= h.end) || helm.current?.finished) {
          if (tv) {
            setHeat((h.index + 1) % r.heats.length);
            time(0);
            elapsed = 0;
            prior = 0;
          } else play(false);
        }
      }
    };
    prior = t;
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // The clock owns time while running. Seeks stop playback before setting the new time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hero, playing, playing ? null : t, rate, h, panel, tv, r, useMap]);
  useEffect(() => {
    if (panel !== 'library') return;
    list(stored());
    const ac = new AbortController();
    fetch('/api/regata', { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) {
          synced(res.status === 401 ? 'guest' : 'error');
          return;
        }
        const remote: string[] = await res.json();
        list([...new Set([...stored(), ...remote])]);
        synced('ok');
      })
      .catch(() => {
        if (!ac.signal.aborted) synced('error');
      });
    return () => ac.abort();
  }, [panel]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (panel || /INPUT|SELECT|BUTTON|TEXTAREA/.test((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'Escape') {
        project(false);
        return;
      }
      if (hero) return;
      if (e.code === 'Space') {
        e.preventDefault();
        play((v) => !v);
      }
      if (helm.current) {
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          helm.current.rudder = e.key === 'ArrowRight' ? 1 : -1;
        }
      } else if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault();
        play(false);
        seek(t + (e.key === 'ArrowRight' ? 10 : -10));
      }
    };
    const release = () => {
      if (helm.current) helm.current.rudder = 0;
    };
    const full = () => {
      if (!document.fullscreenElement) project(false);
    };
    window.addEventListener('keydown', listener);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', release);
    document.addEventListener('fullscreenchange', full);
    return () => {
      window.removeEventListener('keydown', listener);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', release);
      document.removeEventListener('fullscreenchange', full);
    };
  });
  const lastTurn = useRef(0);
  useEffect(() => {
    if (playing && data && audio.current) {
      audio.current.step(t, current.kn, helm.current?.kn ?? data.kn, !helm.current && lastTurn.current !== data.turns);
      lastTurn.current = data.turns;
    }
  }, [playing, t, current.kn, data]);
  useEffect(() => {
    if (audio.current) void (playing ? audio.current.ctx.resume() : audio.current.ctx.suspend());
  }, [playing, sound]);
  useEffect(() => {
    if (helmMode || !voice || !instant || !playing || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(caption(instant, pt));
    u.lang = pt ? 'pt-PT' : 'en-GB';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return () => window.speechSynthesis.cancel();
  }, [voice, instant, playing, pt, helmMode]);
  function button(label: string, Icon: typeof Play, click: () => void, pressed?: boolean) {
    return (
      <button title={label} aria-label={label} aria-pressed={pressed} onClick={click}>
        <Icon size={19} />
      </button>
    );
  }
  function jump(n: number) {
    play(false);
    seek(n);
  }
  function toggleAudio() {
    if (audio.current) {
      audio.current.close();
      audio.current = null;
      listen(false);
    } else {
      audio.current = new Ambience();
      listen(true);
    }
  }
  function leave() {
    play(false);
    project(false);
    helm.current = null;
    load(undefined);
    remember(undefined);
    setHeat(0);
    map(false);
    camera(0);
    time(0);
    note('');
    history.replaceState(null, '', '/regata');
  }
  function television() {
    camera(0);
    project(true);
    play(true);
    void stage.current?.requestFullscreen?.().catch(() => {});
  }
  const raceQuery = '#r=' + encode(s) + '&h=' + h.index + '&boat=' + encodeURIComponent(selected);
  return (
    <div className="rg-page">
      <div ref={stage} className={'rg-stage' + (tv ? ' rg-tv' : '') + (hero ? ' rg-hero' : '')}>
        <div
          className="rg-view"
          onPointerDown={(e) => {
            if (cam === 7) e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (cam === 7 && e.currentTarget.hasPointerCapture(e.pointerId)) {
              free.current[0] -= e.movementX * 0.01;
              free.current[2] = Math.min(1.48, Math.max(0.06, free.current[2] + e.movementY * 0.006));
            }
          }}
          onWheel={(e) => {
            if (cam === 7) free.current[1] = Math.min(600, Math.max(7, free.current[1] + e.deltaY * 0.09));
          }}
        >
          <canvas ref={base} style={{ visibility: useMap ? 'hidden' : 'visible' }} />
          <canvas ref={ink} aria-label={tr('Percurso virtual na Costa Nova', 'Virtual course in Costa Nova')} />
        </div>
        {hero ? (
          <div className="rg-intro">
            <span className="rg-kicker">
              <span />
              Costa Nova · Ria de Aveiro
            </span>
            <h1>
              {tr('Regata', 'Virtual')}
              <br />
              <em>{tr('Virtual', 'Race')}</em>
            </h1>
            <p>
              {tr(
                'Acompanha a frota da Classe Vouga na Ria de Aveiro. Escolhe os barcos, o percurso e o vento.',
                'Follow the Vouga fleet on the Aveiro lagoon. Choose the boats, course and wind.',
              )}
            </p>
            <div className="rg-actions">
              <button className="rg-primary" disabled={busy} onClick={() => begin(config)}>
                <Play size={19} fill="currentColor" />
                {busy ? tr('A preparar…', 'Preparing…') : tr('Simular Regata', 'Simulate race')}
              </button>
              <button onClick={() => open('configure')}>
                <SlidersHorizontal size={17} />
                {tr('Configurar Regata', 'Configure race')}
              </button>
              <button onClick={() => open('library')}>
                <History size={18} />
                {tr('Rever Regata', 'Replay race')}
              </button>
            </div>
            <small>
              {gl === 'lost'
                ? tr('Modo 2D · 3D indisponível', '2D mode · 3D unavailable')
                : tr('Simulação · Classe Vouga', 'Simulation · Vouga Class')}{' '}
              · © OpenStreetMap
            </small>
          </div>
        ) : (
          <>
            <div className="rg-hud">
              <div className="rg-toolbar">
                {!tv &&
                  button(tr('Início', 'Home'), ArrowLeft, () =>
                    helmMode ? location.assign('/regata' + raceQuery) : leave(),
                  )}
                <strong>{tr('Regata virtual', 'Virtual race')}</strong>
                {!helmMode && (
                  <select
                    className="rg-heat"
                    title={tr('Manga', 'Heat')}
                    aria-label={tr('Manga', 'Heat')}
                    value={h.index}
                    onChange={(e) => stepHeat(+e.target.value)}
                  >
                    {r.heats.map((_, i) => (
                      <option key={i} value={i}>
                        {i + 1}/{s.heats}
                      </option>
                    ))}
                  </select>
                )}
                <b className="rg-elapsed">{timecode(t - start)}</b>
                <span className="rg-spacer" />
                <span className="rg-metrics">
                  {current.kn.toFixed(1)} kn · {Math.round(current.dir)}°
                </span>
                {!tv && (
                  <>
                    {button(
                      useMap ? tr('Ver em 3D', 'Show 3D') : tr('Mapa 2D', '2D map'),
                      useMap ? Video : MapIcon,
                      () =>
                        gl === 'ready'
                          ? map(!flat)
                          : note(tr('3D indisponível. O mapa continua ativo.', '3D unavailable. Map remains active.')),
                    )}
                    {!useMap && (
                      <select aria-label={tr('Câmara', 'Camera')} value={cam} onChange={(e) => camera(+e.target.value)}>
                        {cameras.map((c, i) => (
                          <option value={i} key={i}>
                            {c[lang]}
                          </option>
                        ))}
                      </select>
                    )}
                    {button(tr('Som ambiente', 'Ambient sound'), sound ? Volume2 : VolumeX, toggleAudio, sound)}
                    {!helmMode && button(tr('Modo TV', 'TV mode'), Monitor, television)}
                    {helmMode
                      ? button(playing ? tr('Pausa', 'Pause') : tr('Reproduzir', 'Play'), playing ? Pause : Play, () =>
                          play(!playing),
                        )
                      : button(titles.settings, Settings2, () => open('settings'))}
                  </>
                )}
                {tv &&
                  button(tr('Sair', 'Exit'), X, () => {
                    project(false);
                    if (document.fullscreenElement) void document.exitFullscreen();
                  })}
              </div>
              {layers[8] && !helmMode && (
                <div className="rg-board">
                  <div>
                    {tr('Posição', 'Position')}
                    <span>{tr('Diferença', 'Gap')}</span>
                  </div>
                  {rows.map((b, i) => (
                    <button
                      key={b.track.sail}
                      aria-pressed={selected === b.track.sail}
                      onClick={() => {
                        follow(b.track.sail);
                        if (!useMap) camera(3);
                      }}
                    >
                      <b>{i + 1}</b>
                      <i style={{ background: color(b.track.sail) }} />
                      <span>{boat(b.track.sail).name}</span>
                      <small>
                        {b.remaining === 0
                          ? '⚑'
                          : i
                            ? '+' + Math.round(b.remaining - rows[0].remaining) + ' m'
                            : b.kn.toFixed(1) + ' kn'}
                      </small>
                    </button>
                  ))}
                </div>
              )}
              <div className="rg-source">
                {useMap ? '2D · ' : ''}
                {s.source === 'preset' ? tr('Vento simulado', 'Simulated wind') : models[s.model]} · {hour(s.epoch)} ·{' '}
                {tr('Corrente simulada', 'Simulated current')} · © OpenStreetMap
              </div>
              {!helmMode && subtitles && (
                <div className="rg-caption" aria-live="polite">
                  {t >= h.end
                    ? tr('Fim da manga', 'Heat finished')
                    : instant
                      ? caption(instant, pt)
                      : t < start
                        ? tr('Pré-largada', 'Pre-start')
                        : boat(selected).name + ' · ' + data?.kn.toFixed(1) + ' kn'}
                </div>
              )}
              {helmMode && helm.current && (
                <div className="rg-helm" aria-label={boat(selected).name}>
                  {[-1, 1].map((turn) => (
                    <button
                      key={turn}
                      aria-label={turn < 0 ? tr('Bombordo', 'Port') : tr('Estibordo', 'Starboard')}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        helm.current!.rudder = turn;
                      }}
                      onLostPointerCapture={() => {
                        if (helm.current) helm.current.rudder = 0;
                      }}
                    >
                      {turn < 0 ? '↶' : '↷'}
                    </button>
                  ))}
                  <b>
                    {helm.current.finished
                      ? tr('Chegada!', 'Finished!')
                      : helm.current.grounded
                        ? tr('Margem! Vira o leme.', 'Bank! Turn the helm.')
                        : Math.round(helm.current.heading) +
                          '° · ' +
                          helm.current.kn.toFixed(1) +
                          ' kn → ' +
                          Math.round(bearing(helm.current.position, h.targets[helm.current.leg])) +
                          '°'}
                  </b>
                  <a href={'/regata' + raceQuery}>{tr('Ver regata', 'Watch race')}</a>
                </div>
              )}
            </div>
            {!tv && !helmMode && (
              <div className="rg-deck">
                <input
                  aria-label={tr('Tempo da manga', 'Heat time')}
                  type="range"
                  min="0"
                  max={h.end}
                  value={t}
                  step=".25"
                  onChange={(e) => jump(+e.target.value)}
                />
                <div>
                  {button(tr('Recuar 10 segundos', 'Back 10 seconds'), SkipBack, () => jump(t - 10))}
                  {button(playing ? tr('Pausa', 'Pause') : tr('Reproduzir', 'Play'), playing ? Pause : Play, () => {
                    if (t >= h.end) time(0);
                    play(!playing);
                  })}
                  {button(tr('Avançar 10 segundos', 'Forward 10 seconds'), SkipForward, () => jump(t + 10))}
                  <select value={rate} aria-label={tr('Velocidade', 'Speed')} onChange={(e) => speed(+e.target.value)}>
                    {steps.map((n) => (
                      <option key={n} value={n}>
                        {n}×
                      </option>
                    ))}
                  </select>
                  {t < start && (
                    <button
                      aria-label={tr('Largada', 'Start')}
                      onClick={() => {
                        jump(start);
                      }}
                    >
                      <Flag size={16} />
                      {tr('Largada', 'Start')}
                    </button>
                  )}
                  <span className="rg-spacer" />
                  {button(titles.events, List, () => open('events'))}
                  {button(titles.results, Trophy, () => open('results'))}
                  {button(titles.analysis, ChartNoAxesCombined, () => open('analysis'))}
                  {button(titles.export, Share2, () => open('export'))}
                </div>
              </div>
            )}
          </>
        )}
        {msg && !panel && (
          <button role="status" className="rg-msg" onClick={() => note('')}>
            {msg} ×
          </button>
        )}
        {panel && (
          <Dialog title={titles[panel]} close={() => open('')}>
            {msg && (
              <p role="alert" className="rg-warn">
                {msg}
              </p>
            )}
            {panel === 'configure' && (
              <Configure windFirst={incomingWind} pt={pt} s={config} set={set} busy={busy} run={() => begin(config)} />
            )}
            {panel === 'library' && (
              <>
                <p>
                  {tr(
                    'As últimas dez regatas ficam neste dispositivo.',
                    'Your ten most recent races stay on this device.',
                  )}{' '}
                  {sync === 'ok'
                    ? tr('Biblioteca pessoal sincronizada.', 'Personal library synced.')
                    : sync === 'error'
                      ? tr('Sincronização indisponível.', 'Sync unavailable.')
                      : tr('Inicia sessão para sincronizar a biblioteca.', 'Sign in to sync your library.')}
                </p>
                {!library.length && <p>{tr('Ainda não há regatas guardadas.', 'No saved races yet.')}</p>}
                {library.map((code) => {
                  const cfg = decode(code);
                  return cfg ? (
                    <button className="rg-item" disabled={busy} key={code} onClick={() => begin(cfg, 'replay')}>
                      <History size={17} />
                      <span>
                        {dateLabel(cfg.epoch, pt)} · {hour(cfg.epoch)} · {cfg.boats.length} Vougas
                        <small>
                          {idOf(cfg)} · {cfg.wind} kn · {cfg.heats} {tr('mangas', 'heats')}
                        </small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  ) : null;
                })}
              </>
            )}
            {panel === 'results' && <Results pt={pt} r={r} h={h} />}
            {panel === 'analysis' && (
              <Analysis
                pt={pt}
                r={r}
                h={h}
                t={t}
                focus={selected}
                previous={previous}
                train={(cfg) => begin(cfg, 'train')}
              />
            )}
            {panel === 'export' && <ExportPanel pt={pt} r={r} h={h} t={t} paint={paint} camera={cam} />}
            {panel === 'events' && (
              <>
                {h.events.map((e, i) => (
                  <button
                    className="rg-item"
                    key={i}
                    onClick={() => {
                      jump(e.t - 3);
                      speed(0.5);
                      open('');
                      play(true);
                    }}
                  >
                    <b>{timecode(e.t - start)}</b>
                    <span>{caption(e, pt)}</span>
                    <Play size={14} />
                  </button>
                ))}
              </>
            )}
            {panel === 'settings' && (
              <>
                <div className="rg-inline">
                  <button onClick={() => open('configure')}>
                    <SlidersHorizontal size={17} />
                    {titles.configure}
                  </button>
                  <a
                    href={
                      '/condicoes#lat=40.6181&lon=-8.7438&model=' +
                      s.model +
                      '&at=' +
                      new Date(s.epoch * 1000).toISOString()
                    }
                  >
                    <Wind size={17} />
                    {tr('Condições', 'Conditions')}
                  </a>
                  <a href={'/jogo?treino=1' + raceQuery}>
                    <Anchor size={17} />
                    {tr('Ao leme no Jogo', 'Take the helm')}
                  </a>
                </div>
                <h3>{tr('Barco em foco', 'Selected boat')}</h3>
                <select aria-label={titles.boats} value={selected} onChange={(e) => follow(e.target.value)}>
                  {s.boats.map((id) => (
                    <option key={id} value={id}>
                      {boat(id).name} · {id}
                    </option>
                  ))}
                </select>
                <div className="rg-identity">
                  <i style={{ background: color(selected) }} />
                  <span>
                    {boat(selected).builder} · {boat(selected).year ?? '—'} · {profiles[data?.track.profile ?? 0][lang]}
                    <br />
                    <small>
                      {tr('Casco e convés ilustrativos', 'Illustrative hull and deck')} ·{' '}
                      {Number(boat(selected).year) < 1970
                        ? tr('Madeira', 'Wood')
                        : tr('Acabamento liso', 'Smooth finish')}
                    </small>
                  </span>
                  <i style={{ background: '#efdfc0' }} />
                </div>
                <label className="rg-check">
                  <input type="checkbox" checked={subtitles} onChange={(e) => captions(e.target.checked)} />
                  {tr('Legendas', 'Captions')}
                </label>
                <label className="rg-check">
                  <input
                    type="checkbox"
                    disabled={!window.speechSynthesis}
                    checked={voice}
                    onChange={(e) => speak(e.target.checked)}
                  />
                  {tr('Comentador virtual', 'Virtual commentator')}
                </label>
                <h3>{tr('Grafismos', 'Graphics')}</h3>
                <div className="rg-grid">
                  {overlays.map((x, i) => (
                    <label className="rg-check" key={i}>
                      <input
                        type="checkbox"
                        checked={layers[i]}
                        onChange={(e) => change(layers.map((v, k) => (k === i ? e.target.checked : v)))}
                      />
                      {x[lang]}
                    </label>
                  ))}
                </div>
                <p>
                  {dateLabel(s.epoch, pt)} · {hour(s.epoch)} · {s.wind} kn · {s.dir}° ·{' '}
                  {tr('Corrente simulada', 'Simulated current')} {s.current} kn{' '}
                  {s.tide != null ? ' · Barra ' + s.tide.toFixed(2) + ' m ZH' : ''}
                </p>
                <p>
                  {tr(
                    'Velocidades estimadas e regras simplificadas. Não serve para navegação.',
                    'Estimated speeds and simplified rules. Not for navigation.',
                  )}{' '}
                  © OpenStreetMap {s.source !== 'preset' ? ' · Open-Meteo · IH' : ''}
                </p>
              </>
            )}
          </Dialog>
        )}
      </div>
    </div>
  );
}
