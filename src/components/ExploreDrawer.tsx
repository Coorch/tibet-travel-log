import { X } from 'lucide-react';
import type { PhotoItem, TripStop } from '../types/trip';
import { meters, pad } from '../trip';
import { PhotoGallery } from './PhotoGallery';
import { StopDetails } from './StoryJournal';

export function ExploreDrawer({ stop, onClose, onPhoto }: { stop: TripStop; onClose: () => void; onPhoto: (p: PhotoItem) => void }) {
  return <aside className="inspector glass" aria-label="站点详情" key={stop.id}>
    <header><div className="eyebrow">STOP {pad(stop.index)} / {stop.date}</div><button aria-label="关闭站点详情" className="icon-btn" onClick={onClose}><X /></button></header>
    <h2>{stop.title}</h2><StopDetails stop={stop} />
    <div className="inspector-coords">{stop.mode === 'flight' ? '航线' : '陆路'} · 海拔 {meters(stop.altitudeMin)} — {meters(stop.altitudeMax)}<br />{stop.latitude}° N · {stop.longitude}° E</div>
    <div className="section-kicker">站点影像 <span>{pad(stop.photos.length)} FRAMES</span><i /></div>
    <PhotoGallery stop={stop} onPhoto={onPhoto} />
  </aside>;
}
