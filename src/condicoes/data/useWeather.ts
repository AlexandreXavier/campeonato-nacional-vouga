import { useEffect, useMemo, useState } from 'react';
import { Field } from './field';
import {
  type Grid,
  type Feed,
  type Packets,
  type Point,
  feeds,
  modelIds,
  models,
  nowSeconds,
  stateOf,
  cadence,
} from './model';

export function weatherAt(grid: Grid | undefined, point: Point, t: number) {
  if (!grid?.weather) return [];
  const m = grid.meta,
    x = Math.round((point[0] - m.lonMin) / m.dlon),
    y = Math.round((m.latMax - point[1]) / m.dlat);
  const f = Math.round((t - m.start) / m.stepSeconds);
  if (x < 0 || x >= m.cols || y < 0 || y >= m.rows || f < 0 || f >= m.frames) return [];
  return grid.weather.map((channel) => channel[(f * m.rows + y) * m.cols + x]);
}
export function useWeather() {
  const [now, setNow] = useState(nowSeconds);
  const [packets, set] = useState<Packets>({});
  const [offline, setOffline] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState<Feed[]>([]);
  useEffect(() => {
    let disposed = false;
    const controller = new AbortController(),
      busy = new Set<Feed>(),
      due = new Map<Feed, number>();
    const retry = new Map<Feed, number>();
    const rechecks = new Map<Feed, ReturnType<typeof setTimeout>>();
    const load = async (id: Feed, force: boolean) => {
      if (disposed || (retry.get(id) ?? 0) > nowSeconds()) return;
      if (busy.has(id) || (!force && (due.get(id) ?? 0) > nowSeconds())) return;
      busy.add(id);
      try {
        const r = await fetch('/api/condicoes/' + id, {
          signal: controller.signal,
        });
        if (!r.ok) {
          const delay = Number(r.headers.get('retry-after'));
          if (delay > 0) retry.set(id, nowSeconds() + delay);
          throw Error();
        }
        const p = await r.json();
        if (p.id !== id || !p.updated || !p.data) throw Error();
        if (disposed) return;
        due.set(id, Math.max(nowSeconds() + 65, p.updated + cadence(id)));
        // A first visit after inactivity can trigger a background revalidation.
        // Check once more, then fall back to normal polling if the source is down.
        if (nowSeconds() - p.updated >= cadence(id)) {
          if (!rechecks.has(id)) {
            rechecks.set(
              id,
              setTimeout(() => {
                if (!disposed && navigator.onLine) void load(id, true);
              }, 5000),
            );
          }
        } else {
          clearTimeout(rechecks.get(id));
          rechecks.delete(id);
        }
        set((prev) => (prev[id]?.updated === p.updated ? prev : { ...prev, [id]: p }));
        setFailed((prev) => (prev.includes(id) ? prev.filter((k) => k !== id) : prev));
      } catch {
        due.set(id, nowSeconds() + 120);
        if (!disposed) setFailed((prev) => (prev.includes(id) ? prev : [...prev, id]));
      } finally {
        busy.delete(id);
      }
    };
    // On a cold cache the five regional forecasts all target the same upstream API.
    // Fetch them serially. The IPMA and IH feeds do not have to wait for wind.
    let loadingWind = false;
    const wind = async (force: boolean) => {
      if (loadingWind) return;
      loadingWind = true;
      try {
        for (const id of modelIds) {
          if (disposed || !navigator.onLine) break;
          if (!force && (due.get(id) ?? 0) > nowSeconds()) continue;
          await load(id, force);
          if (id !== modelIds.at(-1)) await new Promise((resolve) => setTimeout(resolve, 750));
        }
      } finally {
        loadingWind = false;
      }
    };
    let initial = true;
    const refresh = (force = false) => {
      setNow(nowSeconds());
      setOffline(!navigator.onLine);
      if (navigator.onLine) {
        const request = Promise.all([
          wind(force),
          ...feeds.filter((id) => !(id in models)).map((id) => load(id, force)),
        ]);
        if (initial) {
          initial = false;
          void request.then(() => {
            if (!disposed) setDone(true);
          });
        }
      }
    };
    const resume = () => refresh(true);
    const tick = setInterval(() => refresh(), 30000);
    const start = setTimeout(resume, 0);
    addEventListener('online', resume);
    addEventListener('offline', resume);
    addEventListener('pageshow', resume);
    return () => {
      disposed = true;
      clearTimeout(start);
      clearInterval(tick);
      rechecks.forEach((timer) => clearTimeout(timer));
      controller.abort();
      removeEventListener('online', resume);
      removeEventListener('offline', resume);
      removeEventListener('pageshow', resume);
    };
  }, []);
  const expired = feeds.filter((id) => packets[id] && stateOf(id, now - packets[id]!.updated) === 'expired').join(',');
  const data = useMemo(
    () => Object.fromEntries(Object.entries(packets).filter(([id]) => !expired.split(',').includes(id))) as Packets,
    [packets, expired],
  );
  const fields = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(data).flatMap(([k, p]) => {
          if (!('meta' in p.data)) return [];
          const { meta, bytes } = p.data as Grid;
          return [
            [
              k,
              new Field(
                meta,
                Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)),
              ),
            ],
          ];
        }),
      ) as Partial<Record<Feed, Field>>,
    [data],
  );
  const late = feeds.filter(
    (id) => failed.includes(id) || (packets[id] && stateOf(id, now - packets[id]!.updated) !== 'ok'),
  );
  return { now, data, fields, offline, done, late };
}
