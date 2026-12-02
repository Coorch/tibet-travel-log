import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Map as LibreMap, Marker as LibreMarker } from 'maplibre-gl';
import { Crosshair, Layers3, LocateFixed, Mountain, Orbit, Plane, Triangle } from 'lucide-react';
import type { TripStop } from '../types/trip';
import { altitude, asset, meters, motion, pad, trip, type CameraTarget, type Mode } from '../trip';
import { trackBasemapHealth } from './basemapHealth';
import { storyCamera } from './storyCamera';
import { basemaps, loadMapLibrary, mapStyle, type Basemap } from './mapStyle';

export type View = CameraTarget | { bounds: TripStop[] } | null;
interface Props {
  mode: Mode; active?: TripStop; stops: TripStop[]; flights: boolean; view: View; inspector: boolean;
  onFlights: () => void; onSelect: (stop: TripStop) => void; onReset: () => void;
}
type Library = typeof import('maplibre-gl');
function dms(n: number, axis: 'lat' | 'lng') {
  const hundredths = Math.round(Math.abs(n) * 360000);
  return `${Math.floor(hundredths / 360000)}°${Math.floor(hundredths / 6000) % 60}′${((hundredths % 6000) / 100).toFixed(2)}″${axis === 'lat' ? n < 0 ? 'S' : 'N' : n < 0 ? 'W' : 'E'}`;
}

function boundsOf(stops: TripStop[]): [[number, number], [number, number]] {
  if (!stops.length) return trip.meta.tibetBounds;
  const xs = stops.map(s => s.longitude), ys = stops.map(s => s.latitude);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}

function fitPadding(container: HTMLElement) {
  return Math.max(0, Math.floor(Math.min(60, container.clientWidth / 6, container.clientHeight / 6)));
}

function StopMarker({ stop, active, map, lib, onSelect }: { stop: TripStop; active: boolean; map: LibreMap; lib: Library; onSelect: Props['onSelect'] }) {
  const [host] = useState(() => document.createElement('button'));
  useEffect(() => {
    host.type = 'button';
    host.setAttribute('aria-label', stop.title + ' · ' + meters(altitude(stop)));
    const marker = new lib.Marker({ element: host }).setLngLat([stop.longitude, stop.latitude]).addTo(map);
    const visibility = new IntersectionObserver(([entry]) => {
      host.tabIndex = entry.isIntersecting ? 0 : -1;
    }, { root: map.getContainer() });
    host.tabIndex = -1;
    visibility.observe(host);
    return () => { visibility.disconnect(); marker.remove(); };
  }, [host, lib, map, stop]);
  useEffect(() => {
    const select = () => onSelect(stop);
    host.addEventListener('click', select);
    return () => host.removeEventListener('click', select);
  }, [host, onSelect, stop]);
  useEffect(() => {
    host.classList.add('stop-marker', stop.mode);
    host.classList.toggle('summit', !!stop.isHighestLandPeak);
    host.classList.toggle('selected', active);
    host.style.zIndex = active ? '4' : '';
  }, [active, host, stop]);
  return createPortal(<>
    {stop.mode === 'flight' ? <Plane size={14} /> : pad(stop.index)}
    {stop.isHighestLandPeak && <span className="marker-peak"><Mountain size={11} />{meters(stop.altitudeMax)}</span>}
    {active && stop.photos[0] && <span className="marker-photo"><img src={asset(stop.photos[0].thumbUrl)} alt="" />{stop.title.split(' · ')[0]}</span>}
    <span className="marker-tip">{stop.title}<small>{meters(altitude(stop))} · {stop.photos.length} 张影像</small></span>
  </>, host);
}

// An offline coordinate diagram also keeps selection usable on devices without WebGL.
function RouteDiagram({ stops, active, flights, view, onSelect }: Pick<Props, 'stops' | 'active' | 'flights' | 'view' | 'onSelect'>) {
  const selected = view && 'stop' in view ? view.stop : undefined;
  const photo = view && 'photo' in view ? view.photo : undefined;
  const [[west, south], [east, north]] = photo
    ? [[photo.longitude, photo.latitude], [photo.longitude, photo.latitude]]
    : boundsOf(view && 'bounds' in view ? view.bounds : selected ? [selected] : []);
  const spanX = Math.max(0.09, east - west), spanY = Math.max(0.055, north - south);
  const scale = Math.min(700 / spanX, 370 / (spanY * 1.15));
  const point = ([lng, lat]: number[]) => [400 + (lng - (east + west) / 2) * scale, 240 - (lat - (north + south) / 2) * scale * 1.15];
  const pin = view && 'photo' in view && view.photo ? point([view.photo.longitude, view.photo.latitude]) : null;
  return <svg className="route-diagram" viewBox="0 0 800 480" aria-label="站点坐标简图">
    <defs><pattern id="graticule" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#243443" strokeWidth=".8" /></pattern></defs>
    <rect width="800" height="480" fill="url(#graticule)" />
    {[trip.routes.landCoordinates, ...(flights ? [trip.routes.outboundFlightCoordinates, trip.routes.returnFlightCoordinates] : [])].map((route, i) =>
      <polyline key={i} points={route.map(c => point(c).join(',')).join(' ')} stroke={i ? '#e4b86a' : '#8be0f8'} strokeDasharray={i ? '4 4' : undefined} fill="none" strokeWidth="2" />)}
    {stops.map(s => { const [x, y] = point([s.longitude, s.latitude]);
      if (x < 0 || x > 800 || y < 0 || y > 480) return null;
      return <g key={s.id} role="button" tabIndex={0} aria-label={s.title} onClick={() => onSelect(s)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(s); } }} transform={`translate(${x},${y})`}>
      <title>{s.title} · {meters(altitude(s))} · {s.photos.length} 张</title><circle r={active === s ? 13 : 10} fill="#102737" stroke={s.mode === 'flight' || s.isHighestLandPeak ? '#e4b86a' : '#67c6e3'} /><text dy="3.6" textAnchor="middle">{pad(s.index)}</text>
    </g>; })}
    {pin && <circle cx={pin[0]} cy={pin[1]} r="6" fill="#edf3fa" stroke="#67c6e3" />}
  </svg>;
}

export function TibetMap({ mode, active, stops, flights, view, inspector, onSelect, onFlights, onReset }: Props) {
  const canvas = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<{ map: LibreMap; lib: Library; camera: ReturnType<typeof storyCamera> }>();
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [base, setBase] = useState<Basemap>('dark');
  const [failedSources, setFailedSources] = useState<Basemap[]>([]);
  const [extendedHud, setExtendedHud] = useState(false);
  const [menu, setMenu] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dropdown = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  const startEngine = nearby || mode === 'explore';
  const photo = view && 'photo' in view ? view.photo : undefined;
  const position = photo ?? active;
  const inspectorRef = useRef(inspector);
  inspectorRef.current = inspector;

  useEffect(() => {
    if (startEngine) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNearby(true);
    }, { rootMargin: '100px' });
    observer.observe(canvas.current!);
    return () => observer.disconnect();
  }, [startEngine]);

  useEffect(() => {
    if (!startEngine) return;
    // Keep the same map when returning from Explore to Story.
    setNearby(true);
    const container = canvas.current!;
    let disposed = false;
    let map: LibreMap | undefined;
    let cleanup: (() => void) | undefined;
    let requested = false;
    const resize = new ResizeObserver(initialize);
    function initialize() {
      if (!container.clientHeight || !container.clientWidth) return;
      if (requested) return;
      requested = true;
      loadMapLibrary().then(lib => {
        if (disposed) return;
        if (!container.clientHeight || !container.clientWidth) { requested = false; return; }
        const instance = new lib.Map({
          container, style: mapStyle(), bounds: trip.meta.tibetBounds, fitBoundsOptions: { padding: fitPadding(container) },
          cooperativeGestures: true, attributionControl: { compact: false },
          canvasContextAttributes: { antialias: true }, renderWorldCopies: false,
        });
        map = instance;
        resize.disconnect();
        instance.on('style.load', () => setReady(true));
        const stopTracking = trackBasemapHealth(instance, setFailedSources);
        const camera = storyCamera(instance);
        cleanup = () => { stopTracking(); camera.dispose(); };
        instance.addControl(new lib.NavigationControl({ showCompass: true, visualizePitch: true }), 'bottom-right');
        instance.addControl(new lib.ScaleControl({ unit: 'metric', maxWidth: 85 }), 'bottom-left');
        setEngine({ map: instance, lib, camera });
      }).catch(() => { if (!disposed) setUnavailable(true); });
    }
    resize.observe(container);
    initialize();
    return () => { disposed = true; resize.disconnect(); cleanup?.(); map?.remove(); };
  }, [startEngine]);

  useEffect(() => {
    if (!engine) return;
    if (mode === 'story') engine.map.cooperativeGestures.enable();
    else engine.map.cooperativeGestures.disable();
  }, [engine, mode]);

  useEffect(() => {
    if (!menu) return;
    const outside = (e: MouseEvent) => {
      if (!dropdown.current?.contains(e.target as Node)) setMenu(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenu(false); trigger.current?.focus(); }
    };
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);

  useEffect(() => {
    if (!engine || !ready) return;
    for (const key of Object.keys(basemaps)) engine.map.setLayoutProperty(key, 'visibility', key === base ? 'visible' : 'none');
    engine.map.setLayoutProperty('air', 'visibility', flights ? 'visible' : 'none');
  }, [base, flights, engine, ready]);

  useEffect(() => {
    if (!engine || !view) return;
    const { map, lib, camera } = engine;
    const duration = motion() ? 850 : 0;
    let pin: LibreMarker | undefined;
    let waitForSize: ResizeObserver | undefined;
    const apply = () => {
      const container = map.getContainer();
      if (!container.clientWidth || !container.clientHeight) return;
      waitForSize?.disconnect();
      // Layout can change in the same commit (mode, drawer or fold), before
      // MapLibre's container resize notification.
      const surface = map.getCanvas();
      if (surface.clientWidth !== container.clientWidth || surface.clientHeight !== container.clientHeight) map.resize();
      if ('bounds' in view) {
        map.fitBounds(boundsOf(view.bounds), { padding: fitPadding(container), maxZoom: 12.5, pitch: 0, bearing: 0, duration });
        return;
      }
      const p = view.photo ?? view.stop;
      const center: [number, number] = [p.longitude, p.latitude];
      const fly = () => {
        const sideDrawer = inspectorRef.current && innerWidth >= 1024;
        map.flyTo({ center, offset: [sideDrawer ? -Math.min(175, innerWidth * 0.14) : 0, 0],
          zoom: view.photo ? Math.max(13, view.stop.recommendedZoom) : view.stop.recommendedZoom,
          pitch: view.stop.mode === 'road' ? 32 : 0, duration });
      };
      if (view.manual) fly();
      else camera.follow(fly);
      if (view.photo) {
        const el = document.createElement('span');
        el.className = 'photo-pin';
        el.setAttribute('role', 'img');
        el.ariaLabel = '照片拍摄位置';
        pin = new lib.Marker({ element: el }).setLngLat(center).addTo(map);
      }
    };
    const container = map.getContainer();
    if (container.clientWidth && container.clientHeight) apply();
    else {
      waitForSize = new ResizeObserver(apply);
      waitForSize.observe(container);
    }
    return () => { waitForSize?.disconnect(); camera.cancel(); pin?.remove(); };
  }, [engine, view]);

  return <div className="map-scene">
    <div ref={canvas} className="map-canvas" aria-label="西藏旅行交互地图" />
    {unavailable && <RouteDiagram {...{ stops, active, flights, view, onSelect }} />}
    {engine && stops.map(stop => <StopMarker key={stop.id} {...engine} stop={stop} active={active === stop} onSelect={onSelect} />)}
    <div className={'map-hud glass' + (extendedHud ? ' hud-expanded' : '')}><div className="hud-tag"><span className="live-dot" />{photo ? '照片坐标' : active ? '驻足坐标' : '西藏全景'} <small>WGS 84</small>{active && <button className="hud-expand" aria-label="坐标详情" aria-expanded={extendedHud} onClick={() => setExtendedHud(!extendedHud)}>{extendedHud ? '−' : '+'}</button>}</div>
      <strong>{active ? active.title.split(' · ')[0] : '藏东南与山南'}</strong>
      {active && position ? <><div className="decimal">{position.latitude.toFixed(4)}° N · {position.longitude.toFixed(4)}° E</div>
        <div className="hud-dms">{dms(position.latitude, 'lat')} {dms(position.longitude, 'lng')}</div>
        <div className="hud-region">{active.region}</div><div className="hud-meta">{photo?.capturedAt ?? active.date} · {active.mode === 'flight' ? '航线' : '陆路'} · {meters(photo ? photo.altitude : altitude(active))}{photo?.gpsEstimated && ' · ~航线推算'}</div></>
        : <div className="decimal">{trip.meta.landAltitudeMin.toLocaleString('en-US')} — {meters(trip.meta.landAltitudeMax)}</div>}
    </div>
    <div className="map-tools">
      <div className="base-picker" ref={dropdown}><button ref={trigger} className="glass" disabled={unavailable} onClick={() => setMenu(!menu)} aria-expanded={menu}><Layers3 />{basemaps[base]}</button>
      {menu && <div className="base-menu glass">{(Object.keys(basemaps) as Basemap[]).map(k => <button key={k} aria-pressed={base === k} onClick={() => { setBase(k); setMenu(false); trigger.current?.focus(); }}>{basemaps[k]}</button>)}</div>}</div>
      <button className="glass" onClick={onFlights} aria-pressed={flights}><Orbit />{flights ? '含往返航线' : '仅西藏环线'}</button>
      <button className="glass" onClick={onReset}><Crosshair />西藏全景</button>
    </div>
    {(unavailable || failedSources.includes(base)) && <div role="status" className="map-status glass"><LocateFixed size={13} />{unavailable ? 'WebGL 不可用 · 站点坐标简图' : '部分底图未载入'}{!unavailable && <>
      <button onClick={() => engine?.map.refreshTiles(base)}>重试</button>
      <button onClick={() => setBase(base === 'satellite' ? 'dark' : 'satellite')}>切换底图</button></>}</div>}
    <div className="map-legend glass"><span><i />陆地拍摄点连线</span>{flights && <span><i />航线示意</span>}<span><Triangle size={11} />最高点</span></div>
  </div>;
}
