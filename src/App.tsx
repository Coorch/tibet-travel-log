import { useCallback, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';
import { HeroHeader } from './components/HeroHeader';
import { TopNav } from './components/TopNav';
import { TibetMap, type View } from './components/TibetMap';
import { ElevationDock } from './components/ElevationDock';
import { StoryJournal, type JournalJump } from './components/StoryJournal';
import { ExploreDrawer } from './components/ExploreDrawer';
import { PhotoLightbox } from './components/PhotoLightbox';
import { frameIndex, frames, motion, stopsById, trip, type Mode } from './trip';
import type { PhotoItem, TripStop } from './types/trip';

function matches(s: TripStop, filter: string) {
  if (filter === 'flight') return s.mode === 'flight';
  if (filter === 'peak') return s.mode === 'road' && (s.altitudeMax ?? 0) >= 5000;
  return filter === 'all' || s.dayId === filter;
}

export default function App() {
  const [mode, setMode] = useState<Mode>('story');
  const [active, setActive] = useState<TripStop>();
  const [filter, setFilter] = useState('all');
  const [flights, setFlights] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [mapOpen, setMapOpen] = useState(true);
  const [view, setView] = useState<View>(null);
  const [jump, setJump] = useState<JournalJump | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const lastRead = useRef('');
  const visible = useMemo(() => trip.stops.filter(s => (flights || s.mode === 'road') && (mode === 'story' || matches(s, filter))), [flights, filter, mode]);
  const onRead = useCallback((stop: TripStop) => {
    if (lastRead.current === stop.id) return;
    lastRead.current = stop.id;
    setActive(stop);
    setView({ stop, manual: false });
  }, []);

  function select(stop: TripStop, day = false) {
    if (stop.mode === 'flight') setFlights(true);
    if (!matches(stop, filter)) setFilter('all');
    lastRead.current = stop.id;
    setActive(stop);
    setView({ stop, manual: true });
    if (mode === 'explore') setDrawer(true);
    else setJump({ id: day ? stop.dayId : stop.id, day });
  }
  function changeMode(next: Mode) {
    setMode(next); setDrawer(false); setFilter('all');
    if (next === 'explore') {
      setJump(null);
      if (active) {
        setDrawer(true);
        if (active.mode === 'flight') setFlights(true);
        setView({ stop: active, manual: true });
      } else setView({ bounds: [] });
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (mode === 'explore' && active) {
      lastRead.current = active.id;
      setView({ stop: active, manual: true });
      setJump({ id: active.id });
    } else {
      lastRead.current = '';
      setJump(null);
      requestAnimationFrame(() => workspace.current?.scrollIntoView({ behavior: motion() ? 'smooth' : 'instant' }));
    }
  }
  function changeFilter(value: string) {
    if (value === 'flight' || (value.startsWith('day-') && trip.stops.some(s => s.dayId === value && s.mode === 'flight'))) setFlights(true);
    setFilter(value); setDrawer(false); setActive(undefined);
    setView({ bounds: value === 'all' ? [] : trip.stops.filter(s => matches(s, value)) });
  }
  function reset() {
    setFilter('all'); setDrawer(false); setActive(undefined); lastRead.current = ''; setView({ bounds: [] });
  }
  function toggleFlights() {
    setFlights(!flights);
    if (flights && (active?.mode === 'flight' || (filter !== 'all' && !visible.some(s => s.mode === 'road')))) reset();
  }
  function home() {
    setMode('story'); setJump(null); reset();
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: motion() ? 'smooth' : 'instant' }));
  }
  function locate() {
    if (index === null) return;
    const { photo, stop } = frames[index];
    setIndex(null); setMode('explore'); setFilter('all'); setDrawer(false);
    if (stop.mode === 'flight') setFlights(true);
    setActive(stop); setView({ stop, photo, manual: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  const onPhoto = (photo: PhotoItem) => setIndex(frameIndex.get(photo.id) ?? null);
  return <>
    {mode === 'story' && <HeroHeader onMode={changeMode} />}
    <div ref={workspace} className={`workspace ${mode} ${mode === 'story' && !mapOpen ? 'folded' : ''}`}>
      <TopNav mode={mode} dayId={active?.dayId ?? trip.days[0]?.id} filter={filter} onMode={changeMode} onHome={home}
        onFilter={changeFilter} onDay={id => { const day = trip.days.find(d => d.id === id); const s = stopsById.get(day?.stopIds[0] ?? ''); if (s) select(s, true); }} />
      <div className="workspace-body">
        <section className="map-panel" aria-label="地图与海拔">
          {mode === 'story' && <button className="mobile-map-toggle" aria-expanded={mapOpen} onClick={() => setMapOpen(!mapOpen)}><MapIcon size={14} />行程地图 {mapOpen ? '收起' : '展开'} {mapOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>}
          <div className="map-interior">
            <TibetMap mode={mode} active={active} stops={visible} flights={flights} view={view} inspector={mode === 'explore' && drawer} onFlights={toggleFlights} onReset={reset} onSelect={select} />
            <ElevationDock inspector={mode === 'explore' && drawer} activeId={active?.id} onSelect={select} />
            {mode === 'explore' && drawer && active && <ExploreDrawer stop={active} onPhoto={onPhoto} onClose={() => setDrawer(false)} />}
          </div>
        </section>
        {mode === 'story' && <StoryJournal activeId={active?.id} jump={jump} onRead={onRead} onPhoto={onPhoto} />}
      </div>
    </div>
    {index !== null && <PhotoLightbox index={index} onIndex={setIndex} onClose={() => setIndex(null)} onLocate={locate} />}
  </>;
}
