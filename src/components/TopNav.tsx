import { useEffect, useRef } from 'react';
import { BookOpen, Map, MountainSnow, Plane, Triangle } from 'lucide-react';
import { pad, trip, type Mode } from '../trip';

export function Brand({ onClick }: { onClick: () => void }) {
  return <button className="brand" onClick={onClick} aria-label="雪域十日，返回封面">
    <span className="brand-mark"><MountainSnow size={23} strokeWidth={1.45} /></span>
    <span>雪域十日</span><i /><small>TIBET FIELD JOURNAL</small>
  </button>;
}

export function ModeSwitch({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  return <div className="mode-switch" aria-label="浏览模式">
    <button aria-pressed={mode === 'story'} onClick={() => onMode('story')}><BookOpen />叙事游记</button>
    <button aria-pressed={mode === 'explore'} onClick={() => onMode('explore')}><Map />全屏地图</button>
  </div>;
}

interface Props {
  mode: Mode; dayId?: string; filter: string; onMode: (mode: Mode) => void;
  onDay: (id: string) => void; onFilter: (filter: string) => void; onHome: () => void;
}

export function TopNav({ mode, dayId, filter, onMode, onDay, onFilter, onHome }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = strip.current;
    const current = row?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!row || !current) return;
    const rect = current.getBoundingClientRect(), bounds = row.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right) {
      row.scrollLeft += rect.left - bounds.left - (row.clientWidth - current.offsetWidth) / 2;
    }
  }, [mode, dayId, filter]);
  return <nav className="topnav glass" aria-label="游记导航">
    <div className="nav-row"><Brand onClick={onHome} /><ModeSwitch mode={mode} onMode={onMode} /></div>
    <div ref={strip} className="day-strip">
      <span className="strip-label">{mode === 'story' ? '行程索引' : '筛选站点'}</span>
      {mode === 'explore' && <button aria-pressed={filter === 'all'} onClick={() => onFilter('all')}>全部 10 天</button>}
      {trip.days.map(day => <button key={day.id} aria-pressed={mode === 'story' ? day.id === dayId : day.id === filter}
        onClick={() => mode === 'story' ? onDay(day.id) : onFilter(day.id)}>{mode === 'story' ? 'DAY ' : 'D'}{pad(day.dayNumber)}</button>)}
      {mode === 'explore' && <><button aria-pressed={filter === 'flight'} onClick={() => onFilter('flight')}><Plane />往返航班</button>
        <button aria-pressed={filter === 'peak'} onClick={() => onFilter('peak')}><Triangle />5000m+ 极点</button></>}
    </div>
  </nav>;
}
