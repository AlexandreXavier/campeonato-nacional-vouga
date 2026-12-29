import { useEffect, useRef, useState } from 'react';
import { Flag, Users, Wind, RotateCcw } from 'lucide-react';
import { fleet } from '../content/site';
import { models, dateLabel, hour, type Model } from '../condicoes/data/model';
import { course, courses, color, presets, ranges, validCourse, dist, lerp, type Setup, type P } from './course';
import { editor, chart } from './visual';
type Props = { windFirst: boolean; pt: boolean; s: Setup; set: (s: Setup) => void; run: () => void; busy: boolean };
export default function Configure({ windFirst, pt, s, set, run, busy }: Props) {
  const tr = (a: string, b: string) => (pt ? a : b);
  const [tab, go] = useState(windFirst ? 2 : 0),
    [length, resize] = useState(s.length ?? 480);
  const canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef<{ index: number; view: ReturnType<typeof chart> } | null>(null);
  const patch = (data: Partial<Setup>) => set({ ...s, ...data });
  const reset = (type = s.type, dir = s.dir, l = length) =>
    patch({ type, dir, length: l, marks: course(type, dir, l) });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const paint = () => editor(el, s, pt);
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [s, pt, tab]);
  const safe = validCourse(s.marks, s.line);
  const stamp = Math.round(Date.now() / 60000) * 60;
  const steps = [tr('Percurso', 'Course'), tr('Frota', 'Fleet'), tr('Condições', 'Conditions')];
  return (
    <>
      <div className="rg-tabs">
        {[Flag, Users, Wind].map((Icon, i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => go(i)}>
            <Icon size={16} />
            {steps[i]}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <div className="rg-form">
            <label>
              {tr('Percurso', 'Course')}
              <select value={s.type} onChange={(e) => reset(+e.target.value)}>
                {courses.map((x, i) => (
                  <option value={i} key={i}>
                    {x[pt ? 0 : 1]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr('Mangas', 'Heats')}
              <select value={s.heats} onChange={(e) => patch({ heats: +e.target.value })}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              {tr('Voltas', 'Laps')}
              <select value={s.laps} onChange={(e) => patch({ laps: +e.target.value })}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          {s.heats >= 4 && (
            <label className="rg-check">
              <input type="checkbox" checked={s.discard} onChange={(e) => patch({ discard: e.target.checked })} />
              {tr('Descartar a pior manga', 'Discard the worst heat')}
            </label>
          )}
          <canvas
            className="rg-editor"
            ref={canvas}
            aria-label={tr('Mapa do percurso', 'Course map')}
            onPointerDown={(e) => {
              const el = e.currentTarget,
                box = el.getBoundingClientRect(),
                view = chart(s.marks, box.width, box.height);
              const index = s.marks.findIndex(
                (p) => dist(view.project(p), [e.clientX - box.left, e.clientY - box.top]) < 24,
              );
              if (index !== -1) {
                drag.current = { index, view };
                el.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const box = e.currentTarget.getBoundingClientRect(),
                { view, index } = drag.current;
              const p = view.inverse(e.clientX - box.left, e.clientY - box.top).map((n) => Math.round(n)) as P;
              patch({ type: 4, marks: s.marks.map((v, i) => (i === index ? p : v)) });
            }}
            onLostPointerCapture={() => (drag.current = null)}
          />
          <p className={safe ? '' : 'rg-warn'}>
            {safe
              ? tr(
                  'Arrasta as balizas. A linha verde marca a largada e a chegada.',
                  'Drag marks. The green line marks both start and finish.',
                )
              : tr(
                  'Percurso inválido. Afasta as marcas da margem e dos bancos.',
                  'Invalid course. Keep marks away from the banks and shoals.',
                )}
          </p>
          <div className="rg-inline">
            <button onClick={() => reset()}>
              <RotateCcw size={15} />
              {tr('Alinhar pelo vento', 'Align to wind')}
            </button>
            <button
              disabled={s.marks.length >= 9}
              onClick={() => {
                const m = [...s.marks];
                m.splice(2, 0, lerp(m[1], m[2], 0.5));
                patch({ type: 4, marks: m });
              }}
            >
              + {tr('Baliza', 'Mark')}
            </button>
            <button
              disabled={s.marks.length <= 3}
              onClick={() => patch({ type: 4, marks: s.marks.filter((_, i) => i !== 2) })}
            >
              − {tr('Baliza', 'Mark')}
            </button>
          </div>
          <div className="rg-form">
            <label>
              {tr('Linha', 'Line')} · {s.line} m
              <input
                type="range"
                min="40"
                max="240"
                step="10"
                value={s.line}
                onChange={(e) => patch({ line: +e.target.value })}
              />
            </label>
            <label>
              {tr('Primeira perna', 'First leg')} · {Math.round(dist(s.marks[0], s.marks[1]))} m
              <input
                type="range"
                min="170"
                max="720"
                step="10"
                value={length}
                onChange={(e) => {
                  resize(+e.target.value);
                  reset(s.type, s.dir, +e.target.value);
                }}
              />
            </label>
          </div>
          <details>
            <summary>{tr('Coordenadas das balizas', 'Mark coordinates')}</summary>
            <p>{tr('Metros a leste e a norte do centro do campo.', 'Metres east and north of the course centre.')}</p>
            {s.marks.map((p, i) => (
              <div key={i} className="rg-inline">
                <b>{i || tr('Linha', 'Line')}</b>
                {p.map((v, k) => (
                  <label key={k}>
                    {k ? 'N' : 'E'}{' '}
                    <input
                      type="number"
                      min={-1200}
                      max={1200}
                      value={Math.round(v)}
                      onChange={(e) => {
                        const m = structuredClone(s.marks);
                        m[i][k] = Math.max(-1200, Math.min(1200, +e.target.value));
                        patch({ marks: m, type: 4 });
                      }}
                    />
                  </label>
                ))}
              </div>
            ))}
          </details>
        </>
      )}
      {tab === 1 && (
        <>
          <div className="rg-inline">
            <b>
              {s.boats.length} / {fleet.length} {tr('Vougas', 'boats')}
            </b>
            <button onClick={() => patch({ boats: fleet.map((b) => b.sail) })}>{tr('Todos', 'All')}</button>
            <button onClick={() => patch({ boats: [] })}>{tr('Limpar', 'Clear')}</button>
          </div>
          <p>
            {tr(
              'Escolhe pelo menos dois barcos. Cores e acabamentos ilustrativos.',
              'Select at least two boats. Colours and finishes are illustrative.',
            )}
          </p>
          {fleet.map((b) => (
            <label key={b.sail} className="rg-check">
              <input
                type="checkbox"
                checked={s.boats.includes(b.sail)}
                onChange={(e) =>
                  patch({ boats: e.target.checked ? [...s.boats, b.sail] : s.boats.filter((id) => id !== b.sail) })
                }
              />
              <i style={{ background: color(b.sail) }} />
              <strong>{b.name}</strong> {b.sail}
              <small>
                {b.builder} {b.year}
              </small>
            </label>
          ))}
        </>
      )}
      {tab === 2 && (
        <>
          <div className="rg-form">
            <label>
              {tr('Origem do vento', 'Wind source')}
              <select
                value={s.source}
                onChange={(e) =>
                  patch({ source: e.target.value as Setup['source'], epoch: stamp, tide: undefined, gust: undefined })
                }
              >
                <option value="preset">{tr('Cenário simulado', 'Simulated scenario')}</option>
                <option value="now">{tr('Condições atuais', 'Current conditions')}</option>
                <option value="forecast">{tr('Escolher hora', 'Choose time')}</option>
              </select>
            </label>
            {s.source === 'preset' ? (
              <label>
                {tr('Cenário', 'Scenario')}
                <select
                  value={s.preset}
                  onChange={(e) => {
                    const preset = +e.target.value;
                    const [lo, hi] = ranges[preset];
                    const dir = preset === 0 || preset === 3 ? 329 : s.dir;
                    patch({
                      preset,
                      wind: preset === 5 ? s.wind : Math.round((lo + hi) / 2),
                      dir,
                      marks: s.type === 4 ? s.marks : course(s.type, dir, length),
                    });
                  }}
                >
                  {presets.map((x, i) => (
                    <option value={i} key={i}>
                      {x[pt ? 0 : 1]}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                {tr('Modelo de vento', 'Wind model')}
                <select value={s.model} onChange={(e) => patch({ model: e.target.value as Model })}>
                  {Object.entries(models).map(([v, n]) => (
                    <option value={v} key={v}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {s.source === 'preset' && (
            <>
              <label>
                {tr('Vento', 'Wind')} · {s.wind} kn
                <input
                  type="range"
                  min={ranges[s.preset][0]}
                  max={ranges[s.preset][1]}
                  value={s.wind}
                  onChange={(e) => patch({ wind: +e.target.value })}
                />
              </label>
              <label>
                {tr('Direção', 'Direction')} · {s.dir}°
                <input
                  type="range"
                  min={0}
                  max={359}
                  value={s.dir}
                  onChange={(e) => {
                    const dir = +e.target.value;
                    patch({ dir, marks: s.type === 4 ? s.marks : course(s.type, dir, length) });
                  }}
                />
              </label>
              <label>
                {tr('Corrente simulada', 'Simulated current')} · {s.current} kn
                <input
                  type="range"
                  min="-1.5"
                  max="1.5"
                  step=".05"
                  value={s.current}
                  onChange={(e) => patch({ current: +e.target.value })}
                />
              </label>
            </>
          )}
          {s.source !== 'now' && (
            <label>
              {tr('Hora em Portugal', 'Portugal time')} · {dateLabel(s.epoch, pt)} · {hour(s.epoch)}
              <input
                type="range"
                min={stamp - 86400}
                max={stamp + 259200}
                step={900}
                value={s.epoch}
                onChange={(e) => patch({ epoch: +e.target.value })}
              />
              <span className="rg-between">
                <span>−24 h</span>
                <span>+72 h</span>
              </span>
            </label>
          )}
          <p>
            {tr(
              'A corrente na Ria é simulada. A maré da Barra, quando disponível, serve de referência. Os percursos predefinidos alinham-se pelo vento inicial.',
              'Current in the lagoon is simulated. Barra tide provides context when available. Preset courses align with the initial wind.',
            )}
          </p>
        </>
      )}
      <div className="rg-submit">
        <small>
          {s.boats.length} Vougas · {s.heats} {s.heats === 1 ? tr('manga', 'heat') : tr('mangas', 'heats')}
        </small>
        <button
          className="rg-primary"
          aria-label={tr('Simular Regata', 'Simulate race')}
          disabled={busy || !safe || s.boats.length < 2}
          onClick={run}
        >
          {busy ? tr('A preparar…', 'Preparing…') : tr('Simular Regata', 'Simulate race')} →
        </button>
      </div>
    </>
  );
}
