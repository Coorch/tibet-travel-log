import { useLayoutEffect, useRef } from 'react';
import { Camera, Clock3, Mountain, Plane, MapPin } from 'lucide-react';
import type { PhotoItem, TripStop } from '../types/trip';
import { altitude, meters, motion, pad, stopsById, trip } from '../trip';
import { PhotoGallery } from './PhotoGallery';

export type JournalJump = { id: string; day?: boolean };
export function StopDetails({ stop }: { stop: TripStop }) {
  const Icon = stop.mode === 'flight' ? Plane : Mountain;
  return <>
    <div className="stop-meta"><span><Clock3 />{stop.timeRange}</span>
      <span className={stop.mode === 'flight' || stop.isHighestLandPeak ? 'gold' : 'ice'}><Icon />{stop.isHighestLandPeak ? '极点 ' : stop.mode === 'flight' ? '航线 ' : ''}{meters(altitude(stop))}</span></div>
    <p className="region"><MapPin />{stop.region}</p><p className="stop-note">{stop.note}</p>
  </>;
}

interface Props {
  activeId?: string; jump: JournalJump | null;
  onRead: (stop: TripStop) => void; onPhoto: (photo: PhotoItem) => void;
}
export function StoryJournal({ activeId, jump, onRead, onPhoto }: Props) {
  const journal = useRef<HTMLElement>(null);
  const locked = useRef(false);
  const settledY = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = journal.current!;
    const workspace = el.closest<HTMLElement>('.workspace')!;
    const nav = workspace.querySelector<HTMLElement>('.topnav')!;
    const panel = workspace.querySelector<HTMLElement>('.map-panel')!;
    const mobile = window.matchMedia('(max-width: 1023px)');
    const articles = Array.from(el.querySelectorAll<HTMLElement>('[data-stop]'));
    let observer: IntersectionObserver;
    const reading = () => !locked.current && settledY.current !== window.scrollY;
    const configure = () => {
      observer?.disconnect();
      const navHeight = nav.getBoundingClientRect().height;
      const top = navHeight + (mobile.matches ? panel.getBoundingClientRect().height : 0);
      workspace.style.setProperty('--nav-h', navHeight + 'px');
      el.style.setProperty('--reading-offset', (top + 12) + 'px');
      const band = Math.min(innerHeight - 2, Math.round(top + (innerHeight - top) * 0.32));
      observer = new IntersectionObserver(() => {
        if (!reading()) return;
        const chosen = articles.find(article => {
          const rect = article.getBoundingClientRect();
          return rect.top <= band + 2 && rect.bottom >= band - 2;
        });
        const stop = stopsById.get(chosen?.dataset.stop ?? '');
        if (stop) onRead(stop);
      }, { rootMargin: `-${band - 2}px 0px -${Math.max(0, innerHeight - band - 2)}px 0px` });
      articles.forEach(article => observer.observe(article));
    };
    configure();
    const sizes = new ResizeObserver(configure);
    sizes.observe(nav);
    sizes.observe(panel);
    const endObserver = new IntersectionObserver(([entry]) => {
      const last = trip.stops.at(-1);
      if (entry.isIntersecting && entry.intersectionRatio >= 1 && reading() && last) onRead(last);
    }, { threshold: 1 });
    endObserver.observe(el.querySelector('footer')!);
    window.addEventListener('resize', configure);
    return () => {
      observer.disconnect();
      endObserver.disconnect();
      sizes.disconnect();
      window.removeEventListener('resize', configure);
      workspace.style.removeProperty('--nav-h');
    };
  }, [onRead]);

  useLayoutEffect(() => {
    if (!jump) return;
    const node = document.getElementById(jump.day ? jump.id : 'journal-' + jump.id);
    if (!node) return;
    locked.current = true;
    let frame = 0;
    const startY = window.scrollY;
    const finish = () => {
      settledY.current = window.scrollY;
      cleanup();
    };
    const interrupt = (event: WheelEvent | TouchEvent) => {
      if (event.defaultPrevented) return;
      if ('deltaY' in event && (!event.deltaY || event.ctrlKey)) return;
      if ('touches' in event && event.touches.length !== 1) return;
      window.scrollTo({ top: window.scrollY, behavior: 'instant' });
      settledY.current = null;
      cleanup();
    };
    const checkPosition = () => {
      const margin = parseFloat(getComputedStyle(node).scrollMarginTop);
      const target = Math.max(0, Math.min(window.scrollY + node.getBoundingClientRect().top - margin,
        document.documentElement.scrollHeight - document.documentElement.clientHeight));
      if (Math.abs(window.scrollY - target) <= 1) finish();
      else frame = requestAnimationFrame(checkPosition);
    };
    const timer = window.setTimeout(finish, 2200);
    function cleanup() {
      locked.current = false;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener('scrollend', onScrollEnd);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchmove', interrupt);
    }
    function onScrollEnd() {
      // A superseded smooth scroll can dispatch its final event during the new jump.
      const endY = window.scrollY;
      if (endY === startY) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.scrollY === endY) finish();
        else checkPosition();
      });
    }
    document.addEventListener('scrollend', onScrollEnd);
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchmove', interrupt, { passive: true });
    node.scrollIntoView({ behavior: motion() ? 'smooth' : 'instant', block: 'start' });
    frame = requestAnimationFrame(checkPosition);
    return cleanup;
  }, [jump]);

  return <main className="journal" ref={journal} aria-label="十日游记">
    {trip.days.map(day => <section key={day.id} id={day.id} className="journal-day">
      <header className="day-head">
        <div className="section-kicker"><span className="rule" /> 旅行手记 <span>FIELD NOTES</span></div>
        <div className="day-date"><b>DAY {pad(day.dayNumber)}</b><span>{day.date.replaceAll('-', '.')}<br />{day.weekday}</span></div>
        <h2>{day.title}</h2><p>{day.subtitle}</p>
        <div className="day-tags"><span><Camera />{day.photoCount} 张影像</span><span><Mountain />{day.altitudeMin === day.altitudeMax ? meters(day.altitudeMin) : meters(day.altitudeMin).replace(' m', '') + ' — ' + meters(day.altitudeMax)}</span></div>
      </header>
      {day.stopIds.map(id => {
        const stop = stopsById.get(id)!;
        return <article key={id} id={'journal-' + id} data-stop={id} className={'stop-card' + (id === activeId ? ' current' : '')}>
          <div className="stop-no">STOP {pad(stop.index)}</div><h3>{stop.title}</h3>
          <StopDetails stop={stop} /><PhotoGallery stop={stop} onPhoto={onPhoto} />
        </article>;
      })}
    </section>)}
    <footer className="journal-footer"><Mountain size={20} />雪域十日 <small>© 2026 · TIBET FIELD JOURNAL</small></footer>
  </main>;
}
