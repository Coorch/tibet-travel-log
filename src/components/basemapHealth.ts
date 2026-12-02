import type { Map as LibreMap, MapSourceDataEvent, Tile } from 'maplibre-gl';
import { basemapMaxZoom, basemaps, type Basemap } from './mapStyle';

export function trackBasemapHealth(map: LibreMap, report: (failed: Basemap[]) => void) {
  const watched = new Map<Basemap, Set<Tile>>();
  let previous = '';
  let frame = 0;
  function inspect() {
    frame = 0;
    const failed: Basemap[] = [];
    for (const [base, tiles] of watched) {
      // A raster 404 can resolve silently via a parent tile. Inspect the
      // requested tile at idle as well as on explicit error/recovery events.
      const errors = new Set<string>();
      for (const tile of tiles) {
        if (tile.aborted || !tile.uses) tiles.delete(tile);
        else if (tile.state === 'errored') errors.add(tile.tileID.key);
      }
      if (errors.size && map.coveringTiles({ tileSize: 256, maxzoom: basemapMaxZoom[base], roundZoom: true })
        .some(tile => errors.has(tile.key))) failed.push(base);
    }
    if (failed.join() !== previous) {
      previous = failed.join();
      report(failed);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(inspect);
  }
  function watch({ sourceId, tile }: Pick<MapSourceDataEvent, 'sourceId' | 'tile'>) {
    if (!Object.hasOwn(basemaps, sourceId) || !tile) return;
    const base = sourceId as Basemap;
    if (!watched.has(base)) watched.set(base, new Set());
    watched.get(base)!.add(tile);
    schedule();
  }
  const subscriptions = [
    map.on('sourcedataloading', watch), map.on('sourcedata', watch),
    map.on('error', event => {
      if ('sourceId' in event && typeof event.sourceId === 'string' && 'tile' in event) {
        watch({ sourceId: event.sourceId, tile: event.tile });
      }
    }),
    map.on('moveend', schedule), map.on('idle', schedule),
  ];
  return () => {
    cancelAnimationFrame(frame);
    subscriptions.forEach(subscription => subscription.unsubscribe());
  };
}
