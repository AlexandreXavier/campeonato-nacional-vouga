import polar from './parametros.json';
import { boat, color, type P, type Setup, D, rings, lineEnds, offset } from './course';
import { frame, lookup, wind, recent, type Heat, type Moment, type Track } from './race';
export type Row = Moment & { track: Track; trail?: P[] };
export type Picture = {
  s: Setup;
  heat: Heat;
  t: number;
  rows: Row[];
  focus: string;
  cam: number;
  hero: boolean;
  pt: boolean;
  layers: boolean[];
  free: number[];
};
export type Scene = {
  draw: (data: Record<string, unknown>) => void;
  project: (p: P, h?: number) => P | null;
  dispose: () => void;
};
export function chart(m: P[], w: number, h: number) {
  const minX = Math.min(...m.map((p) => p[0])),
    maxX = Math.max(...m.map((p) => p[0])),
    minY = Math.min(...m.map((p) => p[1])),
    maxY = Math.max(...m.map((p) => p[1]));
  const scale = Math.max(0.05, Math.min(w / (maxX - minX + 260), h / (maxY - minY + 230)));
  const cx = (minX + maxX) / 2,
    cy = (minY + maxY) / 2;
  return {
    scale,
    project: ([x, y]: P): P => [w / 2 + (x - cx) * scale, h / 2 - (y - cy) * scale],
    inverse: (x: number, y: number): P => [cx + (x - w / 2) / scale, cy - (y - h / 2) / scale],
  };
}
export function surface(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(2, window.devicePixelRatio);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext('2d')!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h };
}
function line(c: CanvasRenderingContext2D, points: (P | null)[], stroke: string, size = 1, dash: number[] = []) {
  c.beginPath();
  let move = true;
  for (const p of points) {
    if (!p) {
      move = true;
      continue;
    }
    if (move) c.moveTo(...p);
    else c.lineTo(...p);
    move = false;
  }
  c.setLineDash(dash);
  c.lineWidth = size;
  c.strokeStyle = stroke;
  c.stroke();
  c.setLineDash([]);
}
function title(c: CanvasRenderingContext2D, p: P, text: string, bg = '#102b45') {
  c.font = '600 12px Inter, sans-serif';
  c.textAlign = 'center';
  const w = c.measureText(text).width + 14;
  c.fillStyle = bg;
  c.fillRect(p[0] - w / 2, p[1] - 12, w, 22);
  c.fillStyle = '#fff';
  c.fillText(text, p[0], p[1] + 3);
}
export function mapBase(c: CanvasRenderingContext2D, w: number, h: number, chartView: ReturnType<typeof chart>) {
  c.fillStyle = '#e7e5cd';
  c.fillRect(0, 0, w, h);
  c.beginPath();
  for (const ring of rings) {
    ring.forEach((p, i) => {
      const q = chartView.project(p);
      if (!i) c.moveTo(...q);
      else c.lineTo(...q);
    });
    c.closePath();
  }
  c.fillStyle = '#b8dfe9';
  c.fill('evenodd');
  c.strokeStyle = '#67969d';
  c.lineWidth = 2;
  c.stroke();
  const grid = chartView.scale * 100;
  for (let x = (w / 2) % grid; x < w; x += grid)
    line(
      c,
      [
        [x, 0],
        [x, h],
      ],
      '#095c8120',
    );
  for (let y = (h / 2) % grid; y < h; y += grid)
    line(
      c,
      [
        [0, y],
        [w, y],
      ],
      '#095c8120',
    );
  c.fillStyle = '#244e61';
  c.font = '11px Inter,sans-serif';
  c.textAlign = 'left';
  c.fillText('N ↑', 14, 22);
  c.fillText('100 m', 14, h - 29);
  line(
    c,
    [
      [14, h - 24],
      [14 + grid, h - 24],
    ],
    '#244e61',
    2,
  );
  c.fillText('© OpenStreetMap · Costa Nova', 14, h - 7);
}
export function editor(canvas: HTMLCanvasElement, s: Setup, pt: boolean) {
  const { c, w, h } = surface(canvas),
    v = chart(s.marks, w, h);
  mapBase(c, w, h, v);
  const points = s.marks.map(v.project);
  line(c, [...points, points[0]], '#15678b', 2, [7, 5]);
  line(c, lineEnds(s.marks, s.line).map(v.project), '#09643d', 4);
  points.forEach(([x, y], i) => {
    c.beginPath();
    c.arc(x, y, 13, 0, Math.PI * 2);
    c.fillStyle = i ? '#b44513' : '#0d4c38';
    c.fill();
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = 'bold 13px sans-serif';
    c.fillText(i ? String(i) : pt ? 'L' : 'S', x, y + 5);
  });
  return v;
}
export function draw(pic: Picture, canvas: HTMLCanvasElement, scene?: Scene) {
  const { s, t, rows, heat, hero, cam, free, focus, layers, pt } = pic;
  const { c, w, h } = surface(canvas);
  if (!w || !h) return;
  const { kn, dir } = wind(s, t, heat.index);
  const points = [...lineEnds(s.marks, s.line), ...s.marks.slice(1)];
  const area = chart([...points, ...rows.map((r) => r.p)], w, h);
  if (scene) {
    const event = recent(heat, t, 8);
    const automatic = cam === 0 && !hero;
    const cut =
      event?.kind === 'finish'
        ? 6
        : event?.kind === 'mark'
          ? 5
          : event?.kind === 'start'
            ? 1
            : event?.kind === 'close' || event?.kind === 'priority'
              ? 2
              : event?.kind === 'pass'
                ? 3
                : 0;
    const subject = automatic ? event?.sail || rows[0].track.sail : focus;
    scene.draw({
      w,
      h,
      t,
      kn,
      dir,
      focus: subject,
      hero,
      cam: automatic ? cut : cam,
      free,
      points,
      stamp: s.epoch + t - 300 + heat.index * 1800,
      rows: rows.map((r) => ({
        ...boat(r.track.sail),
        color: color(r.track.sail),
        p: r.p,
        heading: r.heading,
        kn: r.kn,
        heel: lookup(kn, dir - r.heading, polar.adorno),
      })),
    });
  } else mapBase(c, w, h, area);
  const project = (p: P, height = 0) => (scene ? scene.project(p, height) : area.project(p));
  if (hero && scene) return;
  if (layers[0]) {
    line(
      c,
      points.slice(0, 2).map((p) => project(p, 0.25)),
      '#fa5423',
      3,
    );
    if (!scene)
      line(
        c,
        [s.marks[0], ...heat.targets].map((p) => project(p)),
        '#123b6690',
        2,
        [6, 6],
      );
  }
  if (!scene)
    points.forEach((p, i) => {
      const [x, y] = area.project(p);
      c.fillStyle = i < 2 ? '#f24628' : '#f2a016';
      c.beginPath();
      c.arc(x, y, 6, 0, 7);
      c.fill();
      if (i > 1) title(c, [x, y - 20], String(i - 1));
    });
  const selected = rows.find((r) => r.track.sail === focus) ?? rows[0];
  if (layers[1]) {
    const p = heat.targets[selected.leg];
    for (const d of [-45, 45]) line(c, [project(p), project(offset(p, dir + 180 + d, 420))], '#037152', 1.8, [7, 4]);
  }
  if (layers[2] && rows[0].remaining > 0) {
    const p = rows[0].p;
    line(c, [project(offset(p, dir + 90, 155), 0.28), project(offset(p, dir - 90, 155), 0.28)], '#56d587', 2, [10, 6]);
  }
  const labels: P[] = [];
  rows.forEach((r, i) => {
    const col = color(r.track.sail),
      p = project(r.p, 0.45);
    if (layers[3]) {
      const trail: (P | null)[] = r.trail?.map((p) => project(p, 0.15)) ?? [];
      if (!r.trail) for (let a = Math.max(0, t - 60); a < t; a += 3) trail.push(project(frame(r.track, a).p, 0.15));
      line(c, [...trail, p], col + 'bf', 2);
    }
    if (!p) return;
    if (!scene) {
      c.save();
      c.translate(...p);
      c.rotate(r.heading * D);
      c.fillStyle = col;
      c.strokeStyle = '#fff';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -11);
      c.lineTo(5, 7);
      c.lineTo(-5, 7);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    if (!layers[4] && !layers[5] && !layers[6]) return;
    const q = project(r.p, 9);
    if (!q || q[0] < 0 || q[0] > w || q[1] < 0 || q[1] > h) return;
    const text = [
      layers[4] ? boat(r.track.sail).name : '',
      layers[5] ? r.kn.toFixed(1) + ' kn' : '',
      layers[6] && i ? '+' + Math.round(r.remaining - rows[0].remaining) + ' m' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    if (!text) return;
    const pos: P = [Math.min(w - 76, Math.max(76, q[0])), Math.max(18, q[1] - 23)];
    if (layers[8] && pos[0] < (w <= 760 ? 220 : 325)) {
      const height =
        w <= 760 ? Math.min(h * 0.25, 147, 30 + rows.length * 28) : Math.min(h * 0.5, 35 + rows.length * 33);
      if (pos[1] < height + 30) return;
    }
    for (let j = 0; j < 5 && labels.some((l) => Math.abs(l[0] - pos[0]) < 144 && Math.abs(l[1] - pos[1]) < 24); j++)
      pos[1] += 25;
    if (pos[1] > h - 14 || labels.some((l) => Math.abs(l[0] - pos[0]) < 144 && Math.abs(l[1] - pos[1]) < 24)) return;
    labels.push(pos);
    line(c, [q, pos], col, 1.4);
    title(c, pos, text, r === selected ? '#09553d' : '#102b45ed');
  });
  if (layers[7]) {
    const p: P = [w - 66, h - 66];
    c.save();
    c.translate(...p);
    c.rotate(dir * D);
    c.fillStyle = '#092944';
    c.beginPath();
    c.moveTo(0, 17);
    c.lineTo(-7, -8);
    c.lineTo(0, -4);
    c.lineTo(7, -8);
    c.closePath();
    c.fill();
    c.restore();
    title(c, [p[0], p[1] + 34], Math.round(dir) + '° · ' + kn.toFixed(1) + ' kn');
  }
}
