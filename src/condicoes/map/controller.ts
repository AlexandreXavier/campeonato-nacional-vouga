import { Marker, ScaleControl } from 'maplibre-gl';
import { createMap, applyTheme, FIRST_LAND_LAYER, homeView } from './basemap';
import { keepTilesFresh } from './heal';
import { resolveSymbols, loadSymbols } from './chart';
import { applyGroups, type LayerGroup } from './groups';
import { FlowLayer, isSoftwareGl } from './flow';
import type { Field } from '../data/field';
import type { Theme } from '../data/ramp';
import { HOME, type Point } from '../data/model';

export interface Pin {
  point: Point;
  label: string;
  action?: () => void;
  kind: string;
}
export function attach(
  el: HTMLElement,
  initial: { point: Point; zoom?: number; theme: Theme },
  move: (point: Point, zoom: number) => void,
  status: (s: 'ready' | 'lost' | 'static') => void,
) {
  let theme = initial.theme;
  const map = createMap(el, theme);
  const camera = homeView(el.clientWidth);
  map.jumpTo({ center: initial.point, zoom: initial.zoom ?? camera.zoom });
  const base = '/condicoes/';
  const symbols = () => void loadSymbols(map, base, theme).catch(() => {});
  resolveSymbols(map, base, () => theme);
  keepTilesFresh(map, symbols);
  map.addControl(new ScaleControl({ maxWidth: 85, unit: 'metric' }), 'bottom-right');
  let flow: FlowLayer | undefined,
    loaded = false;
  const gl = map.getCanvas().getContext('webgl2');
  const canAnimate = !!gl?.getExtension('EXT_color_buffer_float');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || isSoftwareGl();
  const markers: Marker[] = [];
  let visibleGroups: ReadonlySet<LayerGroup> | undefined;
  let pending: Parameters<typeof update> | undefined;
  function update(next: Theme, hidden: ReadonlySet<LayerGroup>, field: Field | undefined, time: number) {
    pending = [next, hidden, field, time];
    if (!loaded) return;
    if (theme !== next) {
      theme = next;
      applyTheme(map, theme);
      symbols();
      flow?.setTheme(theme);
    }
    if (visibleGroups !== hidden) {
      applyGroups(map, hidden);
      visibleGroups = hidden;
    }
    if (!field?.covers(time) || !canAnimate) {
      if (map.getLayer('flow')) map.removeLayer('flow');
      flow = undefined;
      return;
    }
    if (!flow) {
      flow = new FlowLayer(field, theme, time, { areaPerStrand: el.clientWidth < 700 ? 68 : 90, headPx: 0.36 }, still);
      map.addLayer(flow, FIRST_LAND_LAYER);
    } else {
      flow.setField(field);
      flow.setTime(time);
    }
  }
  function pins(items: Pin[]) {
    markers.splice(0).forEach((m) => m.remove());
    for (const item of items) {
      const b = document.createElement(item.action ? 'button' : 'span');
      b.textContent = item.label;
      b.className = 'wx-pin ' + item.kind;
      if (item.action) b.addEventListener('click', item.action);
      markers.push(
        new Marker({ element: b, offset: item.kind === 'tide' ? [0, 15] : [0, -13] }).setLngLat(item.point).addTo(map),
      );
    }
  }
  const moved = () => {
    const { lng, lat } = map.getCenter();
    move([lng, lat], map.getZoom());
  };
  map.on('moveend', moved);
  const ready = () => {
    if (loaded) return;
    loaded = true;
    visibleGroups = undefined;
    symbols();
    if (pending) update(...pending);
    moved();
    status(canAnimate ? 'ready' : 'static');
  };
  map.once('load', ready);

  map.on('webglcontextlost', () => {
    loaded = false;
    flow?.detach();
    flow = undefined;
    status('lost');
  });
  map.on('webglcontextrestored', () => {
    // MapLibre restores the style asynchronously and omits custom layers.
    if (map.isStyleLoaded()) ready();
    else map.once('style.load', ready);
  });
  const observer = new ResizeObserver(() => map.resize());
  observer.observe(el);
  return {
    update,
    pins,
    fly: (point: Point = HOME, zoom?: number) =>
      map.easeTo({ center: point, zoom: zoom ?? homeView(el.clientWidth).zoom, duration: 450 }),
    zoom: (by: number) => map.zoomTo(map.getZoom() + by),
    canvas: () => map.getCanvas(),
    frame: (time: number) =>
      new Promise<HTMLCanvasElement>((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('Map timeout')), 4000);
        flow?.setTime(time);
        flow?.step();
        map.once('render', () => {
          clearTimeout(timer);
          resolve(map.getCanvas());
        });
        map.triggerRepaint();
      }),
    capture: (mode: 'moving' | 'still' | null) => flow?.capture(mode),
    remove: () => {
      observer.disconnect();
      pins([]);
      map.remove();
    },
  };
}
export type Controller = ReturnType<typeof attach>;
