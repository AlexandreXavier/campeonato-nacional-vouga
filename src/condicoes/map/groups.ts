import type { Map as MapLibreMap } from 'maplibre-gl';
import { CHART_LAYERS, MARK_LAYERS } from './chart';

export type LayerGroup = 'chart' | 'stations' | 'gates' | 'marks' | 'terrain';

export const GROUPS: Record<LayerGroup, { label: string; hint: string; layers: readonly string[] }> = {
  chart: { label: 'Carta', hint: 'Profundidades, linha de segurança e bancos que secam', layers: CHART_LAYERS },
  stations: {
    label: 'Estações',
    hint: 'Vento, maré, corrente e ondas medidos',
    layers: ['glyphs', 'cards', 'hit', 'edge'],
  },
  gates: { label: 'Barra', hint: 'Enchente ou vazante', layers: ['gates'] },
  marks: { label: 'Marcas', hint: 'Faróis, luzes e marinas', layers: MARK_LAYERS },
  terrain: { label: 'Relevo', hint: 'Sombra e curvas de nível em terra', layers: ['terrain-shade', 'terrain-contour'] },
};
export const GROUP_IDS = Object.keys(GROUPS) as LayerGroup[];

/** Safe before the markers are on the map: layers that are not there yet are skipped. */
export function applyGroups(map: MapLibreMap, hidden: ReadonlySet<LayerGroup>): void {
  for (const id of GROUP_IDS)
    for (const layer of GROUPS[id].layers)
      if (map.getLayer(layer)) map.setLayoutProperty(layer, 'visibility', hidden.has(id) ? 'none' : 'visible');
}
