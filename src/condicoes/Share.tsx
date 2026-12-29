import { useEffect, useRef, useState } from 'react';
import { Link2, Image as ImageIcon, Film } from 'lucide-react';
import type { Controller } from './map/controller';
import type { LayerGroup } from './map/groups';
import { H, hour, dateLabel, models, compass } from './data/model';
import { format, type ReadingProps } from './Readings';
import { flowColour, SCALE, type FlowKind } from './data/ramp';

export default function Share({
  pt,
  point,
  t,
  place,
  model,
  flow,
  zoom,
  map,
  live,
  weather,
  theme,
  hidden,
}: ReadingProps & { map?: Controller; flow: FlowKind | 'off'; zoom: number; live: boolean; hidden: Set<LayerGroup> }) {
  const tr = (a: string, b: string) => (pt ? a : b);
  const [ratio, select] = useState('9:16'),
    [size, resize] = useState(720),
    [progress, set] = useState<number | null>(null),
    [message, note] = useState(''),
    [file, result] = useState<File>();
  const abort = useRef(false),
    preview = useRef<HTMLCanvasElement>(null);
  const src = map?.canvas(),
    screen = src ? src.width / src.height : 1;
  const [a, b] = ratio.split(':').map(Number),
    aspect = a / b || screen;
  const width = 2 * Math.round((size * Math.max(aspect, 1)) / 2),
    height = 2 * Math.round(size / Math.min(aspect, 1) / 2);
  const hours = Math.min(12, (weather.now + 72 * H - t) / H);
  const video = hours >= 3 && typeof VideoEncoder !== 'undefined';
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  useEffect(() => {
    abort.current = false;
    return () => {
      abort.current = true;
    };
  }, []);
  function draw(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, time: number) {
    const w = ctx.canvas.width,
      h = ctx.canvas.height,
      unit = Math.min(w, h) / 720;
    const sw = Math.min(img.width, img.height * aspect),
      sh = sw / aspect;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
    const wind = weather.fields[model]?.sample(...point, time),
      wave = weather.fields.wave?.wave(...point, time),
      current = weather.fields.current?.current(...point, time);
    const label =
      flow === 'off'
        ? ''
        : flow === 'wind'
          ? wind && format(wind.kn, 1) + ' kn ' + compass(wind.from, pt)
          : flow === 'wave'
            ? wave && format(wave.m, 1) + ' m · ' + format(wave.s) + ' s'
            : current && format(current.kn, 1) + ' kn → ' + compass(current.to, pt);
    ctx.save();
    ctx.translate(0, h - 158 * unit);
    ctx.scale(unit, unit);
    const span = w / unit;
    ctx.fillStyle = theme === 'red' ? '#210000' : '#0a233f';
    ctx.fillRect(0, 0, span, 158);
    ctx.fillStyle = theme === 'red' ? '#ff8b82' : '#82d790';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('NACIONAL 2027   /   CLASSE VOUGA   ·   ' + dateLabel(time, pt) + ' ' + hour(time), 18, 29, span - 36);
    ctx.fillStyle = theme === 'red' ? '#ff8982' : 'white';
    ctx.font = 'bold 27px sans-serif';
    const source = flow === 'wind' ? models[model] : flow === 'current' ? 'HYCOM' : flow === 'wave' ? 'WW3' : '';
    ctx.fillText([place, source, label ?? tr('Sem dados', 'No data')].filter(Boolean).join(' · '), 18, 66, span - 36);
    ctx.font = '15px sans-serif';
    if (flow !== 'off') {
      const scale = SCALE[flow];
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = flowColour(flow, theme, (scale.max * i) / 200);
        ctx.fillRect(18 + i * 1.6, 80, 2, 9);
      }
      ctx.fillStyle = '#fff';
      ctx.fillText('0 – ' + scale.max + ' ' + scale.unit, 350, 90);
      const nm =
        ((sw / img.width) * map!.canvas().clientWidth * 40075016.7 * Math.cos((point[1] * Math.PI) / 180)) /
        (512 * 2 ** zoom * 1852);
      const scaleNm = 10 ** Math.floor(Math.log10(nm * 0.24));
      const len = (scaleNm * span) / nm;
      ctx.fillRect(span - 20 - len, 85, len, 2);
      ctx.fillText(scaleNm.toLocaleString(pt ? 'pt-PT' : 'en-GB') + ' NM', span - 98 - len, 90);
    }
    ctx.fillText(
      '© OSM · Protomaps · Terrain Tiles' +
        (hidden.has('chart') ? '' : ' · EMODnet') +
        (hidden.has('marks') ? '' : ' · OpenSeaMap') +
        ' · ' +
        (flow === 'wind' ? 'Open-Meteo' : 'IH'),
      18,
      118,
      span - 36,
    );
    ctx.fillText(
      tr('Não serve para navegação', 'Not for navigation') +
        ' · ' +
        point[1].toFixed(4) +
        '° N ' +
        (-point[0]).toFixed(4) +
        '° W',
      18,
      143,
    );
    ctx.restore();
  }
  useEffect(() => {
    if (src && preview.current) {
      const c = preview.current;
      c.width = width;
      c.height = height;
      draw(c.getContext('2d')!, src, t);
    }
  }, [src, width, height, t]);
  async function link() {
    const q = new URLSearchParams({
      lat: point[1].toFixed(5),
      lon: point[0].toFixed(5),
      zoom: zoom.toFixed(2),
      flow,
      model,
    });
    if (!live) q.set('at', new Date(t * 1000).toISOString());
    const address = location.origin + '/condicoes#' + q;
    try {
      await navigator.clipboard.writeText(address);
      note(tr('Ligação copiada', 'Link copied'));
    } catch {
      note(address);
    }
  }
  async function make(movie: boolean) {
    if (!map) return;
    abort.current = false;
    set(0);
    note('');
    result(undefined);
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    const frame = async (stamp: number) => {
      if (abort.current) throw Error();
      draw(ctx, await map.frame(stamp), stamp);
    };
    try {
      map.capture(movie ? 'moving' : 'still');
      if (!movie) {
        await frame(t);
        const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no())));
        if (!abort.current) result(new File([blob], 'vouga.png', { type: 'image/png' }));
      } else {
        const { Output, BufferTarget, Mp4OutputFormat, CanvasSource, Quality, canEncodeVideo } =
          await import('mediabunny');
        const fps = 30,
          bitrate = Math.round(4e6 * (size / 720) ** 1.7);
        if (!(await canEncodeVideo('avc', { width, height, frameRate: fps, bitrate }))) {
          note(tr('H.264 indisponível neste tamanho.', 'H.264 unavailable at this size.'));
          return;
        }
        const output = new Output({
          format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
          target: new BufferTarget(),
        });
        const source = new CanvasSource(c, { codec: 'avc', quality: new Quality({ bitrate }) });
        output.addVideoTrack(source, { frameRate: fps });
        await output.start();
        try {
          const n = Math.round(hours * fps);
          for (let i = 0; i < n; i++) {
            await frame(t + (hours * H * i) / (n - 1));
            await source.add(i / fps, 1 / fps);
            set(Math.round(((i + 1) / n) * 100));
          }
          await output.finalize();
          result(new File([output.target.buffer!], 'vouga.mp4', { type: 'video/mp4' }));
        } catch (e) {
          await output.cancel().catch(() => {});
          throw e;
        }
      }
    } catch {
      if (!abort.current) note(tr('Não foi possível exportar. Tente novamente.', 'Export failed. Try again.'));
    } finally {
      map.capture(null);
      await map.frame(t).catch(() => {});
      set(null);
    }
  }
  return (
    <>
      <a className="wx-option" href={`/regata?model=${model}&at=${Math.round(t)}`}>
        {tr('Simular Regata com este vento', 'Simulate a race with this wind')} →
      </a>
      <button className="wx-option" onClick={link}>
        <Link2 />
        {tr('Copiar ligação desta vista', 'Copy view link')}
      </button>
      {src && (
        <>
          <canvas className="wx-preview" ref={preview} />
          <div className="wx-row">
            <select
              disabled={progress != null}
              aria-label={tr('Formato', 'Format')}
              value={ratio}
              onChange={(e) => {
                select(e.target.value);
                result(undefined);
              }}
            >
              {['9:16', '4:5', '1:1', '16:9', 'screen'].map((k) => (
                <option key={k} value={k}>
                  {k === 'screen' ? tr('Ecrã', 'Screen') : k}
                </option>
              ))}
            </select>
            <select
              disabled={progress != null}
              aria-label={tr('Tamanho', 'Size')}
              value={size}
              onChange={(e) => {
                resize(Number(e.target.value));
                result(undefined);
              }}
            >
              {[540, 720, 1080].map((n) => (
                <option key={n} value={n}>
                  {n} px
                </option>
              ))}
            </select>
          </div>
          {progress == null ? (
            <>
              <button className="wx-option" onClick={() => make(false)}>
                <ImageIcon />
                PNG · {width} × {height}
              </button>
              <button className="wx-option" disabled={!video} onClick={() => make(true)}>
                <Film />
                MP4 · {hours.toFixed(1)} h
              </button>
            </>
          ) : (
            <button
              className="wx-action"
              onClick={() => {
                abort.current = true;
              }}
            >
              {tr('Cancelar', 'Cancel')} · {progress}%
            </button>
          )}
          {!video && (
            <p>
              {hours < 3
                ? tr('Restam menos de três horas.', 'Less than three hours left.')
                : tr('Este navegador não suporta vídeo H.264.', 'H.264 video is unavailable.')}
            </p>
          )}
          {file && url && (
            <>
              <a className="wx-action" href={url} download={file.name}>
                {tr('Descarregar', 'Download')} {file.name}
              </a>
              {navigator.canShare?.({ files: [file] }) && (
                <button className="wx-option" onClick={() => navigator.share({ files: [file] }).catch(() => {})}>
                  {tr('Partilhar ficheiro', 'Share file')}
                </button>
              )}
            </>
          )}
        </>
      )}
      <p role="status">{message}</p>
    </>
  );
}
