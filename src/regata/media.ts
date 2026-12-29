import { boat, idOf } from './course';
import { caption, recent, standings, start, timecode, type Race, type Heat } from './race';

export class Ambience {
  ctx = new AudioContext();
  volume = this.ctx.createGain();
  wind = this.ctx.createBiquadFilter();
  water = this.ctx.createBiquadFilter();
  last = -1;
  constructor() {
    const c = this.ctx,
      noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    this.wind.type = 'lowpass';
    this.water.type = 'bandpass';
    src.connect(this.wind).connect(this.volume);
    src.connect(this.water).connect(this.volume);
    this.volume.gain.value = 0.075;
    this.volume.connect(c.destination);
    src.start();
    void c.resume();
  }
  step(t: number, kn: number, speed: number, turn: boolean) {
    const c = this.ctx;
    this.wind.frequency.setTargetAtTime(165 + 13 * kn, c.currentTime, 0.25);
    this.water.frequency.setTargetAtTime(460 + speed * 160 + Math.sin(t * 2) * 80, c.currentTime, 0.2);
    const gun = [0, 60, 240, 300].some((n) => this.last < n && t >= n && t - n < 4);
    if (gun || turn) {
      const o = c.createOscillator(),
        g = c.createGain();
      o.frequency.value = gun ? 520 : 160;
      g.gain.setValueAtTime(gun ? 0.14 : 0.03, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (gun ? 0.85 : 0.19));
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + 1);
    }
    this.last = t;
  }
  close() {
    void this.ctx.close();
  }
}
export function highlights(h: Heat) {
  const moments = h.events.filter(
    (e) =>
      e.kind === 'pass' ||
      e.kind === 'close' ||
      e.kind === 'early' ||
      e.kind === 'priority' ||
      e.kind === 'shift' ||
      (e.kind === 'mark' && h.tracks.find((b) => b.sail === e.sail)?.place === 1),
  );
  const winner = h.tracks.find((b) => b.place === 1)!;
  const picks = [
    start,
    ...moments.filter((e) => e.t > start + 12 && e.t < winner.finish - 15).map((e) => e.t),
    winner.finish,
  ];
  return picks.filter((x, i) => !i || x - picks[i - 1] > 8 || i === picks.length - 1);
}
export type Format = 'photo' | 'table' | 'movie';
export async function exportRace({
  r,
  h,
  t,
  pt,
  kind,
  ratio,
  size,
  seconds,
  paint,
  progress,
  signal,
}: {
  r: Race;
  h: Heat;
  t: number;
  pt: boolean;
  kind: Format;
  ratio: number;
  size: number;
  seconds: number;
  paint: (time: number) => HTMLCanvasElement[];
  progress: (n: number) => void;
  signal: AbortSignal;
}) {
  const c = document.createElement('canvas');
  const w = (c.width = Math.round((size * Math.max(1, ratio)) / 2) * 2),
    hgt = (c.height = Math.round(size / Math.min(1, ratio) / 2) * 2);
  const g = c.getContext('2d')!,
    u = Math.min(w, hgt) / 720,
    name = 'vouga-' + idOf(r.setup);
  const rows = standings(r);
  const board = () => {
    g.fillStyle = '#0c2036';
    g.fillRect(0, 0, w, hgt);
    g.fillStyle = '#76d399';
    g.textAlign = 'left';
    g.font = 'bold ' + 28 * u + 'px Oswald,sans-serif';
    g.fillText(pt ? 'CLASSIFICAÇÃO VIRTUAL' : 'VIRTUAL STANDINGS', 36 * u, 62 * u);
    const step = Math.min(53 * u, (hgt - 185 * u) / rows.length);
    rows.forEach((v, i) => {
      const y = 95 * u + i * step;
      g.fillStyle = i % 2 ? '#152f4c' : '#183653';
      g.fillRect(30 * u, y, w - 60 * u, step - 1);
      g.fillStyle = 'white';
      g.font = '600 ' + Math.min(23 * u, step * 0.6) + 'px Inter,sans-serif';
      g.fillText(i + 1 + '.  ' + boat(v.sail).name + '   ·   ' + v.sail, 44 * u, y + 0.7 * step, w - 220 * u);
      g.textAlign = 'right';
      g.fillText(v.total + ' pts', w - 44 * u, y + 0.7 * step);
      g.textAlign = 'left';
    });
  };
  const draw = (at: number, table: boolean) => {
    if (signal.aborted) throw Error('cancel');
    if (table) board();
    else {
      const layers = paint(at);
      g.fillStyle = '#0f2942';
      g.fillRect(0, 0, w, hgt);
      for (const el of layers) {
        const scale = Math.max(w / el.width, hgt / el.height);
        g.drawImage(
          el,
          (w - el.width * scale) * 0.5,
          (hgt - el.height * scale) * 0.5,
          el.width * scale,
          el.height * scale,
        );
      }
      const e = recent(h, at, 5);
      if (e) {
        g.fillStyle = '#061932cf';
        g.fillRect(0, hgt - 130 * u, w, 46 * u);
        g.fillStyle = 'white';
        g.font = '600 ' + 20 * u + 'px Inter,sans-serif';
        g.fillText(caption(e, pt), 24 * u, hgt - 100 * u, w - 48 * u);
      }
    }
    g.fillStyle = '#08192b';
    g.fillRect(0, hgt - 84 * u, w, 84 * u);
    g.fillStyle = '#77d497';
    g.font = 'bold ' + 24 * u + 'px Oswald,sans-serif';
    g.fillText(
      'NACIONAL 2027   /   CLASSE VOUGA   ·   ' + (pt ? 'REGATA VIRTUAL' : 'VIRTUAL RACE'),
      24 * u,
      hgt - 48 * u,
      w - 48 * u,
    );
    g.fillStyle = 'white';
    g.font = 16 * u + 'px Inter,sans-serif';
    g.fillText(
      'Costa Nova   ·   ' +
        (table ? idOf(r.setup) : (pt ? 'Manga ' : 'Heat ') + (h.index + 1) + '   ·   ' + timecode(at - start)) +
        '   ·   © OpenStreetMap' +
        (r.setup.source !== 'preset' ? ' · Open-Meteo · IH' : ''),
      24 * u,
      hgt - 19 * u,
      w - 48 * u,
    );
  };
  if (kind !== 'movie') {
    draw(t, kind === 'table');
    const blob = await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject())));
    return new File([blob], name + (kind === 'table' ? '-ranking' : '') + '.png', { type: 'image/png' });
  }
  const { Output, BufferTarget, Mp4OutputFormat, CanvasSource, Quality, canEncodeVideo } = await import('mediabunny');
  const fps = 24,
    bitrate = size === 720 ? 4e6 : 7e6;
  if (!(await canEncodeVideo('avc', { width: w, height: hgt, frameRate: fps, bitrate }))) throw Error('avc');
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(c, { codec: 'avc', quality: new Quality({ bitrate }) });
  output.addVideoTrack(video, { frameRate: fps });
  await output.start();
  const moments = highlights(h),
    duration = seconds - 4,
    n = Math.min(moments.length, Math.floor(duration / 4));
  try {
    for (let i = 0; i < seconds * fps; i++) {
      const elapsed = i / fps,
        f = (elapsed / duration) * n,
        j = Math.min(n - 1, Math.floor(f));
      const at = moments[Math.round((j * (moments.length - 1)) / (n - 1))] + ((f - j - 0.48) * duration) / n;
      draw(Math.min(h.end, Math.max(0, at)), elapsed >= duration);
      await video.add(elapsed, 1 / fps);
      if (i % 6 === 0) {
        progress(Math.floor((i / (seconds * fps)) * 100));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    await output.finalize();
    return new File([output.target.buffer!], name + '.mp4', { type: 'video/mp4' });
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  }
}
