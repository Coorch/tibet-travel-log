import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Activity, ChevronDown, ChevronUp, Plane } from 'lucide-react';
import { altitude, meters, trip } from '../trip';
import type { TripStop } from '../types/trip';

const road = trip.stops.filter(s => s.mode === 'road' && altitude(s) !== null);
const flights = trip.stops.filter(s => s.mode === 'flight' && s.photos.some(p => !p.gpsEstimated && (p.altitude ?? 0) > 5300));

export function ElevationDock({ activeId, onSelect, inspector }: { inspector: boolean; activeId?: string; onSelect: (s: TripStop) => void }) {
  const [compact, setCompact] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [regularOpen, setRegularOpen] = useState(true);
  const open = compact ? expanded : regularOpen;
  useEffect(() => {
    const short = matchMedia('(max-height: 580px)');
    const update = () => {
      setCompact(short.matches || inspector);
      setExpanded(false);
    };
    update();
    short.addEventListener('change', update);
    return () => short.removeEventListener('change', update);
  }, [inspector]);
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(540);
  const [height, setHeight] = useState(94);
  const pointer = useRef<number | null>(null);
  const plot = useRef<SVGSVGElement>(null);
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(160, entry.contentRect.width)));
    observer.observe(dock.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!plot.current) return;
    const observer = new ResizeObserver(([entry]) => setHeight(Math.max(52, entry.contentRect.height)));
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, [open]);
  const y = (value: number) => 9 + (5300 - value) / 3300 * (height - 24);
  const points = road.map((s, i) => ({ x: 40 + i / Math.max(1, road.length - 1) * (width - 53), y: y(altitude(s)!), s }));
  const path = points.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
  function pointAt(event: PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix || !points.length) return null;
    const x = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).x;
    return points.reduce((nearest, p, i) =>
      Math.abs(x - p.x) < Math.abs(x - points[nearest].x) ? i : nearest, 0);
  }
  const hot = hover === null ? null : points[hover];
  return <section className="elevation glass" ref={dock} aria-label="陆地海拔剖面">
    <header><button className="chart-toggle" aria-expanded={open} onClick={() => compact ? setExpanded(!open) : setRegularOpen(!open)}><Activity size={16} />海拔剖面 {open ? <ChevronDown size={13} /> : <ChevronUp size={13} />}</button>
      <div className="flight-badges">{flights.map((s, i) => <button key={s.id} onClick={() => onSelect(s)}><Plane size={11} />{i === 0 ? '去程' : '返程'} {meters(Math.max(...s.photos.filter(p => !p.gpsEstimated).map(p => p.altitude ?? 0)))}</button>)}</div></header>
    {open && <div className="plot"><svg ref={plot} width="100%" height="94" viewBox={`0 0 ${width} ${height}`} aria-label="陆地站点海拔曲线，范围 2,000 至 5,300 米" onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      setHover(pointAt(e));
    }} onPointerMove={e => {
      if (e.isPrimary) setHover(pointAt(e));
    }} onPointerUp={e => {
      if (e.pointerId !== pointer.current) return;
      const selected = pointAt(e);
      pointer.current = null;
      setHover(null);
      if (selected !== null) onSelect(points[selected].s);
    }} onLostPointerCapture={() => { pointer.current = null; setHover(null); }}
    onPointerLeave={() => { if (pointer.current === null) setHover(null); }}>
      <defs><linearGradient id="elev-fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#67C6E3" stopOpacity=".36" /><stop offset="1" stopColor="#2E7FA3" stopOpacity=".02" /></linearGradient></defs>
      {[3000, 4000, 5000].map(n => <g key={n}><line x1="38" x2={width - 10} y1={y(n)} y2={y(n)} stroke="#344259" strokeDasharray="2 4" /><text x="0" y={y(n) + 3}>{n.toLocaleString('en-US')}</text></g>)}
      {points.length > 0 && <path d={path + ` L${points.at(-1)!.x} ${height - 10} L40 ${height - 10} Z`} fill="url(#elev-fill)" />}
      <path d={path} fill="none" stroke="#67C6E3" strokeWidth="5" opacity=".13" /><path d={path} fill="none" stroke="#8BE0F8" strokeWidth="1.65" />
      {points.map(({ x, y: py, s }, i) => {
        const left = i === 0 ? 0 : (points[i - 1].x + x) / 2;
        const right = i === points.length - 1 ? width : (x + points[i + 1].x) / 2;
        return <g key={s.id}>
        {(s.isHighestLandPeak || s.isLowestLandPoint) && <text className={s.isHighestLandPeak ? 'peak-label' : 'valley-label'} x={x} y={py + (s.isHighestLandPeak ? -5 : 14)} textAnchor="middle">{meters(altitude(s))}</text>}
        {activeId === s.id && <circle cx={x} cy={py} r="7" fill="#67C6E3" opacity=".28" />}
        <circle cx={x} cy={py} r={activeId === s.id ? 3.8 : 1.85} fill={s.isHighestLandPeak ? '#E4B86A' : '#b6edfc'} />
        <rect x={left} y="0" width={right - left} height={height} fill="transparent"
          role="button" tabIndex={0} aria-label={s.title + '，' + meters(altitude(s))}
          onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={e => { if (e.detail === 0) onSelect(s); }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(s); } }} />
      </g>; })}
      {hot && <g pointerEvents="none"><line x1={hot.x} x2={hot.x} y1="3" y2={height - 11} stroke="#67C6E3" /><circle cx={hot.x} cy={hot.y} r="3.5" fill="#edf3fa" /></g>}
    </svg>{hot && <div className="plot-tip glass" style={{ left: `clamp(0px, ${hot.x - 85}px, calc(100% - 180px))` }}><b>{hot.s.title}</b><small>{hot.s.date} · {meters(altitude(hot.s))}</small></div>}</div>}
  </section>;
}
