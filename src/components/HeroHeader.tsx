import { ArrowDown, ArrowUpRight, CalendarDays, Camera, FlagTriangleRight, LocateFixed, MapPin, Mountain, MoveDownRight, Plane, Route } from 'lucide-react';
import { asset, frames, number, trip, type Mode } from '../trip';
import { Brand, ModeSwitch } from './TopNav';

const meta = trip.meta;
const cover = frames.find(f => f.photo.fullUrl === meta.heroPhotoUrl);
const stats = [
  { Icon: CalendarDays, label: '旅程天数', value: meta.totalDays, unit: '天' },
  { Icon: Camera, label: '沿途影像', value: meta.totalPhotos, unit: '张' },
  { Icon: MapPin, label: '地理驻足点', value: meta.totalStops, unit: '站' },
  { Icon: Mountain, label: '陆地最高', value: meta.landAltitudeMax, unit: 'm', peak: true },
  { Icon: MoveDownRight, label: '陆地最低', value: meta.landAltitudeMin, unit: 'm' },
  { Icon: Plane, label: '最高航拍', value: meta.flightAltitudeMax, unit: 'm' },
  { Icon: Route, label: '陆地轨迹累计', value: meta.landDistanceKm, unit: 'km', approx: true },
];

export function HeroHeader({ onMode }: { onMode: (mode: Mode) => void }) {
  return <header className="hero">
    <div className="hero-bar"><Brand onClick={() => window.scrollTo({ top: 0 })} /><ModeSwitch mode="story" onMode={onMode} /></div>
    <div className="cover">
      <img className="cover-img" src={asset(meta.heroPhotoUrl)} fetchPriority="high" alt="傍晚的南迦巴瓦群峰，最后一束金光照亮雪脊" />
      <div className="cover-shade" />
      <div className="cover-inner">
        <div className="cover-copy">
          <p className="eyebrow"><span className="rule" />{meta.englishTag}</p>
          <h1>{meta.title}</h1>
          <p className="cover-en" lang="en">Ten Days in Tibet</p>
          <p className="cover-sub">从万米云端到藏东南与山南的五千米荒原</p>
          <div className="hero-actions">
            <button className="primary-btn" onClick={() => onMode('story')}>开始沿着地图阅读 <ArrowDown /></button>
            <button className="secondary-btn" onClick={() => onMode('explore')}>全屏探索地图 <ArrowUpRight /></button>
          </div>
        </div>
        {cover && <div className="cover-caption"><LocateFixed size={17} /><div><strong>南迦巴瓦 · 日照金山</strong><small>{cover.photo.latitude.toFixed(4)}° N / {cover.photo.longitude.toFixed(4)}° E</small></div></div>}
      </div>
    </div>
    <div className="telemetry">
      <div className="section-kicker"><FlagTriangleRight size={14} /> 行程遥测 <span>EXPEDITION TELEMETRY</span><i /></div>
      <div className="metrics">{stats.map(({ Icon, label, value, unit, peak, approx }) => <div className={'metric' + (peak ? ' peak-metric' : '')} key={label}>
        <span className="metric-label"><Icon size={14} />{label}</span><div>{approx && <small>≈ </small>}{number(value)} <small>{unit}</small></div>
      </div>)}</div>
    </div>
  </header>;
}
