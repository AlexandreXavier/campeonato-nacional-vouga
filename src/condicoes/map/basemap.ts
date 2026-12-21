/** Local vector basemap, nautical chart (chart.ts) and land relief, painted with the values captured per theme (layers.json). */
import * as maplibregl from 'maplibre-gl';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
const workerUrl = '/condicoes/map-worker.mjs';
import mlcontour from 'maplibre-contour';
import { Protocol } from 'pmtiles';
import type { Theme } from '../data/ramp';
import { applyChartTheme, CHART_STATE, chartLayers, chartSources } from './chart';
import captured from './layers.json';

const BASE = new URL('/condicoes/', location.href).href;
/** West and east edges the first view shows (the Barra to Gafanha, Costa Nova in the middle); the zoom follows from the window width. */
const VIEW = { west: -8.8, east: -8.69, lat: 40.626 } as const;
/** What the local tiles cover. */
const BOUNDS: [number, number, number, number] = [-9.05, 40.35, -8.45, 40.9];

type PaintSet = Record<string, Record<string, unknown>>;
const PAINT = captured.paint as unknown as Record<Theme, PaintSet>;
const BACKGROUND = captured.background as unknown as Record<Theme, unknown>;

maplibregl.setWorkerUrl(workerUrl);
const pmtiles = new Protocol();
/**
 * pmtiles keeps the promise of each archive's header and directories, a rejected one too: after one read failed (the
 * server or the network away for a moment) every later tile of that archive failed, and the map stayed blank until the
 * page was reloaded. A failure drops the archive, so the next request opens it afresh. Aborted requests (the view
 * moved on) are not failures.
 */
type ProtocolAction = Parameters<typeof maplibregl.addProtocol>[1];
maplibregl.addProtocol('pmtiles', (async (params: Parameters<ProtocolAction>[0], abortController: AbortController) => {
  try {
    return await pmtiles.tilev4(params, abortController);
  } catch (e) {
    const archive = /^pmtiles:\/\/(.+?)(?:\/\d+\/\d+\/\d+)?$/.exec(params.url)?.[1];
    if (archive && !abortController.signal.aborted) pmtiles.tiles.delete(archive);
    throw e;
  }
}) as ProtocolAction);
const contours = new mlcontour.DemSource({
  url: `${BASE}map/dem-land/{z}/{x}/{y}.png`,
  encoding: 'terrarium',
  minzoom: 7,
  maxzoom: 12,
});
contours.setupMaplibre(maplibregl);

/** The chart goes on the water; the land is drawn over both, so it masks them. Buoys sit under the place names. */
const CHART_AFTER = { under: 'water-ocean', edges: 'coast', marks: 'boundary' } as const;

function style(theme: Theme): StyleSpecification {
  const layers: LayerSpecification[] = [
    { id: 'background', type: 'background', paint: { 'background-color': BACKGROUND[theme] as string } },
  ];
  for (const l of captured.layers) {
    if (l.id === '@flow') continue;
    layers.push({ ...l, paint: PAINT[theme][l.id] } as unknown as LayerSpecification);
    for (const part of ['under', 'edges', 'marks'] as const)
      if (l.id === CHART_AFTER[part]) layers.push(...chartLayers(part, theme));
  }
  return {
    version: 8,
    glyphs: `${BASE}map/glyphs/{fontstack}/{range}.pbf`,
    state: CHART_STATE,
    sources: {
      basemap: { type: 'vector', url: `pmtiles://${BASE}map/aveiro.pmtiles` },
      ...chartSources(BASE),
      'dem-land': {
        type: 'raster-dem',
        tiles: [`${BASE}map/dem-land/{z}/{x}/{y}.png`],
        encoding: 'terrarium',
        tileSize: 256,
        minzoom: 7,
        maxzoom: 12,
        bounds: BOUNDS,
      },
      contours: {
        type: 'vector',
        tiles: [
          contours.contourProtocolUrl({
            thresholds: { 8: 200, 11: 100, 12: 50, 13: 20 },
            contourLayer: 'contour',
            elevationKey: 'elevation',
          }),
        ],
        minzoom: 8,
        maxzoom: 13,
        bounds: BOUNDS,
      },
    },
    layers,
  };
}

/** The strands draw directly under this layer, so land masks them. */
export const FIRST_LAND_LAYER = captured.layers[captured.layers.findIndex((l) => l.id === '@flow') + 1]!.id;

const homeZoom = (width: number) => Math.log2((Math.min(width, 940) * 360) / (VIEW.east - VIEW.west) / 512);

export const homeView = (width: number) => ({
  center: [(VIEW.west + VIEW.east) / 2, VIEW.lat] as [number, number],
  zoom: homeZoom(width),
});

export function createMap(container: HTMLElement, theme: Theme): maplibregl.Map {
  return new maplibregl.Map({
    container,
    style: style(theme),
    ...homeView(container.clientWidth),
    minZoom: 8,
    maxZoom: 16,
    maxBounds: [BOUNDS[0] - 0.4, BOUNDS[1] - 0.3, BOUNDS[2] + 0.4, BOUNDS[3] + 0.3],
    attributionControl: false,
    fadeDuration: 0,
    canvasContextAttributes: { preserveDrawingBuffer: true },
    // Only Latin glyphs are bundled; names fall back to their Latin characters.
    transformRequest: (url, type) => ({ url: type === 'Glyphs' ? url.replace(/\d+-\d+\.pbf$/, '0-255.pbf') : url }),
  });
}

export function applyTheme(map: maplibregl.Map, theme: Theme): void {
  map.setPaintProperty('background', 'background-color', BACKGROUND[theme] as string);
  applyChartTheme(map, theme);
  for (const { id } of captured.layers) {
    if (!map.getLayer(id) || id === '@flow') continue;
    const next = PAINT[theme][id] ?? {};
    const keys = new Set(Object.values(PAINT).flatMap((p) => Object.keys(p[id] ?? {})));
    for (const key of keys) map.setPaintProperty(id, key as never, (next[key] ?? null) as never);
  }
}
