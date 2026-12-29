import { useEffect, useRef, useState } from 'react';
import { Copy, Film, Download, Image, Table2 } from 'lucide-react';
import { boat, color, delta, encode, idOf, profiles, type Setup } from './course';
import { standings, frame, timecode, wind, type Race, type Heat } from './race';
import { exportRace, type Format } from './media';
import { chart, mapBase, surface } from './visual';

type Props = { pt: boolean; r: Race; h: Heat; t: number };
export function Analysis({
  pt,
  r,
  h,
  t,
  focus,
  train,
  previous,
}: { focus: string; train: (s: Setup) => void; previous?: Race } & Props) {
  const tr = (a: string, b: string) => (pt ? a : b);
  const [ids, pick] = useState([focus, r.setup.boats.find((k) => k !== focus)!]),
    [profile, choose] = useState(((h.tracks.find((x) => x.sail === focus)?.profile ?? 0) + 1) % 5);
  const tracks = ids.map((id) => h.tracks.find((x) => x.sail === id)!);
  const comparison = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = comparison.current!;
    const paint = () => {
      const { c, w, h: height } = surface(canvas);
      const view = chart(
        [...r.setup.marks, ...tracks.flatMap((track) => track.path.filter((_, i) => i % 12 === 0).map((f) => f.p))],
        w,
        height,
      );
      mapBase(c, w, height, view);
      for (const mark of r.setup.marks) {
        c.beginPath();
        c.arc(...view.project(mark), 4, 0, Math.PI * 2);
        c.fillStyle = '#ff7917';
        c.fill();
      }
      for (const track of tracks) {
        const col = color(track.sail);
        const here = view.project(frame(track, t).p);
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(...view.project(track.path[0].p));
        for (const f of track.path) {
          if (f.t > t) break;
          c.lineTo(...view.project(f.p));
        }
        c.lineTo(...here);
        c.stroke();
        c.beginPath();
        c.arc(...here, 4, 0, Math.PI * 2);
        c.fillStyle = col;
        c.fill();
        c.strokeStyle = 'white';
        c.lineWidth = 1;
        c.stroke();
      }
    };
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    paint();
    return () => observer.disconnect();
  }, [tracks, r, t]);
  return (
    <>
      <p>{tr('Compara os barcos selecionados neste instante.', 'Compare the selected boats at this instant.')}</p>
      <div className="rg-inline">
        {h.tracks.map((b) => (
          <button
            key={b.sail}
            aria-pressed={ids.includes(b.sail)}
            onClick={() => pick(ids.includes(b.sail) ? ids.filter((k) => k !== b.sail) : [...ids, b.sail])}
          >
            <i className="rg-analysis-key" style={{ background: color(b.sail) }} /> {boat(b.sail).name}
          </button>
        ))}
      </div>
      <canvas
        className="rg-analysis-map"
        ref={comparison}
        aria-label={tr('Trajetórias dos Vougas selecionados', 'Tracks of selected boats')}
      />
      <div className="rg-scroll">
        <table>
          <thead>
            <tr>
              <th>Vouga</th>
              <th>kn</th>
              <th>{tr('Ângulo', 'Angle')}</th>
              <th>m</th>
              <th>{tr('Viragens', 'Turns')}</th>
              <th>{tr('Penalizações', 'Penalties')}</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((b) => {
              const f = frame(b, t);
              return (
                <tr key={b.sail}>
                  <th>{boat(b.sail).name}</th>
                  <td>{f.kn.toFixed(1)}</td>
                  <td>{Math.round(Math.abs(delta(wind(r.setup, t, h.index, f.p).dir - f.heading)))}°</td>
                  <td>{Math.round(f.distance)}</td>
                  <td>{f.turns}</td>
                  <td>{b.penalty} s</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h3>
          {tr('Tempo por perna · diferença para o primeiro selecionado', 'Leg times · gap to first selected boat')}
        </h3>
        <table>
          <tbody>
            {tracks.map((b) => (
              <tr key={b.sail}>
                <th>{boat(b.sail).name}</th>
                {b.splits.map((end, i) => {
                  const base = tracks[0].splits,
                    dt = end - (b.splits[i - 1] ?? 300),
                    diff = dt - base[i] + (base[i - 1] ?? 300);
                  return (
                    <td key={i}>
                      {timecode(dt)}
                      <br />
                      {diff > 0 ? '+' : ''}
                      {diff.toFixed(0)} s
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>
        {tr('Treino tático', 'Tactical training')} · {boat(focus).name}
      </h3>
      <p>
        {tr(
          'Muda apenas o perfil deste barco e conserva o original.',
          'Change just this boat’s profile and preserve the original.',
        )}
      </p>
      <div className="rg-inline">
        <select value={profile} onChange={(e) => choose(+e.target.value)}>
          {profiles.map((p, i) => (
            <option value={i} key={i}>
              {p[pt ? 0 : 1]}
            </option>
          ))}
        </select>
        <button className="rg-primary" onClick={() => train({ ...r.setup, change: [focus, profile] })}>
          {tr('Treinar', 'Train')} →
        </button>
      </div>
      {previous && (
        <p>
          {tr('Original / treino', 'Original / training')} ·{' '}
          {timecode(previous.heats[h.index].tracks.find((b) => b.sail === focus)!.finish - 300)} /{' '}
          {timecode(h.tracks.find((b) => b.sail === focus)!.finish - 300)}
        </p>
      )}
    </>
  );
}
export function Results({ pt, r, h }: { pt: boolean; r: Race; h: Heat }) {
  const [all, set] = useState(true);
  return (
    <>
      <div className="rg-inline">
        <button aria-pressed={all} onClick={() => set(true)}>
          {pt ? 'Geral' : 'Overall'}
        </button>
        <button aria-pressed={!all} onClick={() => set(false)}>
          {pt ? 'Manga' : 'Heat'} {h.index + 1}
        </button>
      </div>
      <div className="rg-scroll">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Vouga</th>
              {all ? r.heats.map((_, i) => <th key={i}>M{i + 1}</th>) : <th>{pt ? 'Tempo' : 'Time'}</th>}
              <th>Pts</th>
            </tr>
          </thead>
          <tbody>
            {all
              ? standings(r).map((b, i) => (
                  <tr key={b.sail}>
                    <td>{i + 1}</td>
                    <th>
                      <i style={{ background: color(b.sail) }} />
                      {boat(b.sail).name}
                    </th>
                    {b.scores.map((n, k) => (
                      <td key={k}>{k === b.drop ? <s>{n}</s> : n}</td>
                    ))}
                    <th>{b.total}</th>
                  </tr>
                ))
              : [...h.tracks]
                  .sort((a, b) => a.place - b.place)
                  .map((b) => (
                    <tr key={b.sail}>
                      <td>{b.place}</td>
                      <th>{boat(b.sail).name}</th>
                      <td>{timecode(b.finish - 300)}</td>
                      <td>{b.place}</td>
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>
      <p>
        {pt
          ? 'Classificação virtual. Ganha a menor soma de pontos. Em caso de empate contam os melhores lugares e depois as últimas mangas.'
          : 'Virtual standings. Lowest total wins. Ties use best scores, then the most recent heats.'}
      </p>
    </>
  );
}
export function ExportPanel({
  pt,
  r,
  h,
  t,
  paint,
  camera,
}: { paint: (at: number) => HTMLCanvasElement[]; camera: number } & Props) {
  const tr = (a: string, b: string) => (pt ? a : b);
  const [msg, note] = useState(''),
    [ratio, shape] = useState(16 / 9),
    [size, resize] = useState(720),
    [seconds, duration] = useState(30),
    [file, save] = useState<File>(),
    [href, link] = useState(''),
    [busy, progress] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const url = new URL('/regata', location.origin);
  url.hash = new URLSearchParams({
    r: encode(r.setup),
    h: String(h.index),
    t: String(Math.floor(t)),
    c: String(camera),
  }).toString();
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    link(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  async function make(kind: Format) {
    const controller = new AbortController();
    abort.current = controller;
    progress(0);
    note('');
    save(undefined);
    try {
      save(await exportRace({ r, h, t, pt, kind, ratio, size, seconds, paint, progress, signal: controller.signal }));
    } catch (e) {
      if (!controller.signal.aborted)
        note(
          e instanceof Error && e.message === 'avc'
            ? tr('H.264 indisponível neste tamanho.', 'H.264 unavailable at this size.')
            : tr('Falha na exportação. Tenta uma resolução menor.', 'Export failed. Try a smaller size.'),
        );
    } finally {
      progress(null);
    }
  }
  return (
    <>
      <p>
        {tr(
          'Quem tiver a ligação pode rever esta simulação, sem iniciar sessão.',
          'Anyone with the link can replay this simulation without signing in.',
        )}
      </p>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url.href);
            note(tr('Ligação copiada', 'Link copied'));
          } catch {
            note(url.href);
          }
        }}
      >
        <Copy size={17} />
        {tr('Copiar ligação', 'Copy link')} · {idOf(r.setup)}
      </button>
      <div className="rg-form">
        <label>
          {tr('Formato', 'Format')}
          <select value={ratio} onChange={(e) => shape(+e.target.value)}>
            <option value={16 / 9}>16:9</option>
            <option value={9 / 16}>9:16</option>
            <option value={1}>1:1</option>
          </select>
        </label>
        <label>
          {tr('Resolução', 'Resolution')}
          <select value={size} onChange={(e) => resize(+e.target.value)}>
            <option value={720}>720p</option>
            <option value={1080}>1080p</option>
          </select>
        </label>
        <label>
          {tr('Resumo', 'Highlights')}
          <select value={seconds} onChange={(e) => duration(+e.target.value)}>
            <option value={30}>30 s</option>
            <option value={60}>1 min</option>
            <option value={180}>3 min</option>
          </select>
        </label>
      </div>
      {busy == null ? (
        <div className="rg-inline">
          <button onClick={() => make('photo')}>
            <Image size={16} />
            PNG
          </button>
          <button onClick={() => make('table')}>
            <Table2 size={16} />
            {tr('Geral', 'Overall')} PNG
          </button>
          <button onClick={() => make('movie')} disabled={typeof VideoEncoder === 'undefined'}>
            <Film size={16} />
            MP4
          </button>
        </div>
      ) : (
        <button onClick={() => abort.current?.abort()}>
          {tr('Cancelar', 'Cancel')} · {busy}%
        </button>
      )}
      <p>
        {typeof VideoEncoder === 'undefined'
          ? tr('Este navegador não permite codificar MP4.', 'This browser cannot encode MP4.')
          : tr(
              'O resumo em vídeo da manga é gerado neste dispositivo, sem som.',
              'This device renders a silent highlights video of this heat.',
            )}
      </p>
      <p role="status">{msg}</p>
      {file && href && (
        <a className="rg-primary" download={file.name} href={href}>
          <Download size={18} />
          {tr('Descarregar', 'Download')} {file.name}
        </a>
      )}
    </>
  );
}
