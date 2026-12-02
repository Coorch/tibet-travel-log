import type { StyleSpecification } from 'maplibre-gl';
import browserBundle from 'maplibre-gl/dist/maplibre-gl.js?url';
import { trip } from '../trip';

export const basemaps = { dark: '雪域暗夜', satellite: '卫星影像', terrain: '高原地形' } as const;
export type Basemap = keyof typeof basemaps;
export const basemapMaxZoom = { dark: 18, satellite: 19, terrain: 18 };
const esriTopoAttr = 'Tiles © Esri — Esri, DeLorme, NAVTEQ, TomTom, USGS, NASA';
const esriImgAttr = 'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community';
const raster = (tiles: string[], attribution: string, maxzoom: number) => ({ type: 'raster' as const, tiles, attribution, maxzoom, tileSize: 256 });
const line = (coordinates: [number, number][]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates } });

export function mapStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      dark: raster(['https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'], esriTopoAttr, basemapMaxZoom.dark),
      satellite: raster(['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], esriImgAttr, basemapMaxZoom.satellite),
      terrain: raster(['https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'], esriTopoAttr, basemapMaxZoom.terrain),
      road: { type: 'geojson', data: line(trip.routes.landCoordinates) },
      flight: { type: 'geojson', data: { type: 'FeatureCollection', features: [line(trip.routes.outboundFlightCoordinates), line(trip.routes.returnFlightCoordinates)] } },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': '#0b1320' } },
      ...Object.keys(basemaps).map(id => ({ id, type: 'raster' as const, source: id,
        layout: { visibility: id === 'dark' ? 'visible' as const : 'none' as const },
        paint: id === 'dark' ? { 'raster-saturation': -0.82, 'raster-brightness-min': 0.56, 'raster-brightness-max': 0.08, 'raster-contrast': 0.16 }
          : id === 'terrain' ? { 'raster-brightness-max': 0.78, 'raster-saturation': -0.22 } : {} })),
      { id: 'glow', type: 'line', source: 'road', paint: { 'line-color': '#67C6E3', 'line-opacity': 0.22, 'line-width': 7 } },
      { id: 'track', type: 'line', source: 'road', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#8BE0F8', 'line-opacity': 0.92, 'line-width': 2.5 } },
      { id: 'air', type: 'line', source: 'flight', paint: { 'line-color': '#E4B86A', 'line-width': 2, 'line-dasharray': [4, 4], 'line-opacity': 0.85 } },
    ],
  };
}

type MapLibrary = typeof import('maplibre-gl');
let libraryRequest: Promise<MapLibrary> | undefined;

// The official standalone bundle includes its matching worker. Serve it locally
// as a deferred asset so Vite need not recompile the prebuilt GIS engine.
export function loadMapLibrary() {
  if (!libraryRequest) {
    libraryRequest = new Promise<MapLibrary>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = browserBundle;
      script.onload = () => resolve((window as Window & { maplibregl: MapLibrary }).maplibregl);
      script.onerror = () => { libraryRequest = undefined; reject(new Error('地图引擎加载失败')); };
      document.head.append(script);
    });
  }
  return libraryRequest;
}
