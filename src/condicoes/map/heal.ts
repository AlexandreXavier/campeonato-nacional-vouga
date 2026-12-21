/**
 * Getting the map back by itself after the network, the server or the GPU went away for a while: a phone losing signal
 * on the water, a laptop that slept. MapLibre leaves a tile that failed blank until its source reloads, and does not
 * reload it on its own; and a WebGL context the browser does not give back leaves the whole map blank.
 */
import type { Map as MapLibreMap } from 'maplibre-gl';

/** First retry after a failure; it doubles while failures keep coming, up to the last value. */
const RETRY_MS = [4000, 60000] as const;

type ReloadableSource = { url?: string; loaded?: () => boolean; setUrl?: (url: string) => unknown };
type TileId = { x: number; y: number; z: number };

/**
 * Sources whose tiles failed are reloaded: on a backoff, as soon as the browser is back online, when the page is shown
 * again and after a lost WebGL context came back. `after` runs with each retry (the app re-adds what it draws itself).
 */
export function keepTilesFresh(map: MapLibreMap, after: () => void): void {
  /** Per source, the tiles that failed (by z/x/y); a source with no tile listed failed as a whole (its TileJSON). */
  const failed = new Map<string, Map<string, TileId>>();
  let delay: number = RETRY_MS[0];
  let timer = 0;

  const retry = (): void => {
    clearTimeout(timer);
    timer = 0;
    if (!failed.size || !map.style) return;
    for (const [id, tiles] of failed) {
      const src = map.getSource(id) as ReloadableSource | undefined;
      if (!src) continue;
      // A source that never got its TileJSON has no tiles to refresh: load it again.
      if (src.url && src.setUrl && src.loaded && !src.loaded()) src.setUrl(src.url);
      // Name the tiles: refreshTiles(id) alone marks a failed vector tile as loading and then waits for a load that is
      // not running (MapLibre 6.22), so it never comes back; named tiles are loaded afresh.
      else if (tiles.size) map.refreshTiles(id, [...tiles.values()]);
    }
    failed.clear();
    after();
  };
  const schedule = (): void => {
    if (timer) return;
    timer = window.setTimeout(() => {
      retry();
      delay = Math.min(delay * 2, RETRY_MS[1]);
    }, delay);
  };

  map.on('error', (e) => {
    // A listener stops MapLibre printing the error itself: keep printing it.
    console.error(e.error);
    const { sourceId: id, tile } = e as { sourceId?: string; tile?: { tileID?: { canonical?: TileId } } };
    if (!id) return;
    const tiles = failed.get(id) ?? new Map<string, TileId>();
    failed.set(id, tiles);
    const c = tile?.tileID?.canonical;
    if (c) tiles.set(`${c.z}/${c.x}/${c.y}`, { x: c.x, y: c.y, z: c.z });
    schedule();
  });
  map.on('data', (e) => {
    if (e.dataType === 'source' && 'tile' in e && e.tile) delay = RETRY_MS[0];
  });
  addEventListener('online', retry);
  const visible = () => {
    if (document.visibilityState === 'visible') retry();
  };
  document.addEventListener('visibilitychange', visible);
  map.once('remove', () => {
    clearTimeout(timer);
    removeEventListener('online', retry);
    document.removeEventListener('visibilitychange', visible);
  });
  map.on('webglcontextrestored', () => {
    // MapLibre fetches the tiles again after a lost context; those that fail (the network still away) come through
    // the 'error' listener, and a retry is already due for anything that failed before.
    if (failed.size) schedule();
  });
}
