/**
 * The nautical chart: depth relief, safety line, contours, soundings and buoys.
 * Ria de Aveiro tiles built from open data by ../tools/aveiro/chart.py; paints and symbol images are the original's.
 * Depths at sea: EMODnet Bathymetry. The Ria has no open survey: its drying banks come from OpenStreetMap and its channels
 * are marked "no survey data". Marks: OpenSeaMap. Two coverages overlap: "wide" below zoom 10, "fine" above it.
 */
import type { LayerSpecification, Map as MapLibreMap, SourceSpecification, StateSpecification } from 'maplibre-gl';
import type { Theme } from '../data/ramp';
import captured from './chart-layers.json';

type Props = Record<string, unknown>;
const PAINT = captured.paint as unknown as Record<Theme, Record<string, Props>>;
const LAYOUT = captured.layout as unknown as Record<Theme, Record<string, Props>>;
const DEPTHS = 'Profundidades: EMODnet Bathymetry (CC BY 4.0); Ria: bancos do OpenStreetMap, sem levantamento';
const MARKS = 'Faróis e marcas: OpenSeaMap, © colaboradores do OpenStreetMap (ODbL)';

/** What the local tiles cover: Torreira to Praia de Mira, the sea to Aveiro. EMODnet is uniform, so both coverages span it. */
const WIDE: [number, number, number, number] = [-9.05, 40.35, -8.45, 40.9];
const FINE = WIDE;

/** Depth at which the safety line and the bright shallows start, in decimetres (20 = 2 m; 50 = 5 m when zoomed out). */
export const CHART_STATE = captured.state as unknown as StateSpecification;

export function chartSources(base: string): Record<string, SourceSpecification> {
  const tiles = (file: string) => [`pmtiles://${base}map/chart/${file}.pmtiles/{z}/{x}/{y}`];
  const relief = (file: string, bounds: typeof WIDE, minzoom: number, maxzoom: number): SourceSpecification => ({
    type: 'raster-dem',
    tiles: tiles(file),
    tileSize: 256,
    bounds,
    minzoom,
    maxzoom,
    // metres = R * 655.36 + G * 2.56 + B * 0.01 - 10000
    encoding: 'custom',
    redFactor: 655.36,
    greenFactor: 2.56,
    blueFactor: 0.01,
    baseShift: 10000,
    attribution: DEPTHS,
  });
  const vector = (
    file: string,
    bounds: typeof WIDE,
    minzoom: number,
    maxzoom: number,
    attribution = DEPTHS,
  ): SourceSpecification => ({ type: 'vector', tiles: tiles(file), bounds, minzoom, maxzoom, attribution });
  return {
    'depth-wide': relief('depth-wide', WIDE, 8, 11),
    'shade-wide': relief('shade-wide', WIDE, 8, 11),
    'depth-fine': relief('depth-fine', FINE, 11, 13),
    'chart-wide': vector('chart', WIDE, 8, 10),
    'chart-fine': vector('chart', FINE, 10, 13),
    'safety-wide': vector('safety-c4', WIDE, 8, 10),
    'safety-fine': vector('safety-f3', FINE, 10, 13),
    nav: vector('nav', WIDE, 8, 14, MARKS),
  };
}

/** `under`: below the land. `edges`: drying lines, piers and walls on top of the coast. `marks`: buoys and lights. */
export const chartLayers = (part: 'under' | 'edges' | 'marks', theme: Theme): LayerSpecification[] =>
  captured[part].map(
    (l) =>
      ({
        ...l,
        paint: PAINT[theme][l.id],
        layout: LAYOUT[theme][l.id] ?? LAYOUT.night[l.id],
      }) as unknown as LayerSpecification,
  );

export const CHART_LAYERS = [...captured.under, ...captured.edges].map((l) => l.id);
export const MARK_LAYERS = captured.marks.map((l) => l.id);

export function applyChartTheme(map: MapLibreMap, theme: Theme): void {
  for (const { id } of [...captured.under, ...captured.edges, ...captured.marks]) {
    if (!map.getLayer(id)) continue;
    const next = PAINT[theme][id] ?? {};
    for (const key of new Set(Object.values(PAINT).flatMap((p) => Object.keys(p[id] ?? {}))))
      map.setPaintProperty(id, key as never, (next[key] ?? null) as never);
    if (LAYOUT.day[id] || LAYOUT.red[id])
      for (const [key, value] of Object.entries(LAYOUT[theme][id] ?? LAYOUT.night[id] ?? {}))
        map.setLayoutProperty(id, key as never, value as never);
  }
}

interface SymbolImage {
  id: string;
  w: number;
  h: number;
  ratio: number;
  sdf: boolean;
  rgba: string;
}
const symbols: Partial<Record<Theme, Promise<SymbolImage[]>>> = {};

/** Every symbol for a theme, by id. A symbol the capture saw only in another theme is borrowed from it. */
async function symbolSet(base: string, theme: Theme): Promise<Map<string, SymbolImage>> {
  // A failed fetch is not kept: the next call (the map retrying, heal.ts) fetches again.
  const load = (t: Theme) =>
    (symbols[t] ??= fetch(`${base}map/chart/symbols-${t}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`symbols-${t}.json: HTTP ${r.status}`);
        return r.json() as Promise<SymbolImage[]>;
      })
      .catch((e: unknown) => {
        delete symbols[t];
        throw e;
      }));
  const sets = await Promise.all([theme, ...(['night', 'day', 'red'] as const).filter((t) => t !== theme)].map(load));
  const chosen = new Map<string, SymbolImage>();
  for (const set of sets) for (const s of set) if (!chosen.has(s.id)) chosen.set(s.id, s);
  return chosen;
}

const decode = ({ w, h, rgba }: SymbolImage) => ({
  width: w,
  height: h,
  data: Uint8ClampedArray.from(atob(rgba), (c) => c.charCodeAt(0)),
});

/** Buoys, lights and hatches; each theme has its own set. Skipped while the WebGL context is lost (the map has no style then). */
export async function loadSymbols(map: MapLibreMap, base: string, theme: Theme): Promise<void> {
  const chosen = await symbolSet(base, theme);
  for (const s of chosen.values()) {
    if (!map.style) return;
    if (map.hasImage(s.id)) map.updateImage(s.id, decode(s));
    else map.addImage(s.id, decode(s), { pixelRatio: s.ratio, sdf: s.sdf });
  }
}

/**
 * Tiles that need a symbol before loadSymbols has added it wait for it here, instead of drawing without it.
 * Without this, whether buoys and hatching show depended on which finished first.
 */
export function resolveSymbols(map: MapLibreMap, base: string, theme: () => Theme): void {
  map.setMissingStyleImageResolver(async (id) => {
    const s = (await symbolSet(base, theme())).get(id);
    if (s && map.style && !map.hasImage(id)) map.addImage(id, decode(s), { pixelRatio: s.ratio, sdf: s.sdf });
  });
}
