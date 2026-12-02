import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, LocateFixed, X } from 'lucide-react';
import { asset, frames, meters, pad } from '../trip';

import type { PhotoItem } from '../types/trip';

function LightboxImage({ photo, fallbackAlt }: { photo: PhotoItem; fallbackAlt: string }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  return <>
    {status !== 'loaded' && <div role="status">{status === 'loading' ? '正在读取高清影像…' : <>
      高清照片加载失败 <button className="secondary-btn" onClick={() => {
        setStatus('loading');
        setAttempt(n => n + 1);
      }}>重试</button>
    </>}</div>}
    <img key={attempt} src={asset(photo.fullUrl)} alt={photo.caption || fallbackAlt}
      onLoad={() => setStatus('loaded')} onError={() => setStatus('error')}
      style={{ visibility: status === 'loaded' ? 'visible' : 'hidden' }} />
  </>;
}

interface Props { index: number; onIndex: (n: number) => void; onClose: () => void; onLocate: () => void }
export function PhotoLightbox({ index, onIndex, onClose, onLocate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { photo, stop } = frames[index];
  const prev = (index - 1 + frames.length) % frames.length;
  const next = (index + 1) % frames.length;
  useEffect(() => {
    const node = dialog.current!;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => { node.close(); document.body.style.overflow = overflow; };
  }, []);
  useEffect(() => {
    for (const i of [prev, next]) new Image().src = asset(frames[i].photo.fullUrl);
  }, [prev, next]);

  return <dialog className="lightbox" ref={dialog} aria-label="影像灯箱" onCancel={onClose} onKeyDown={e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); onIndex(e.key === 'ArrowLeft' ? prev : next); }
  }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <header><span className="eyebrow"><Camera size={16} /> 影像档案</span><span className="frame-counter">{pad(index + 1)} / {frames.length}</span>
      <button className="icon-btn" aria-label="关闭灯箱" autoFocus onClick={onClose}><X /></button></header>
    <div className="lightbox-stage" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <button className="photo-arrow prev" aria-label="上一张照片" onClick={() => onIndex(prev)}><ArrowLeft /></button>
      <LightboxImage key={photo.id} photo={photo} fallbackAlt={stop.title} />
      <button className="photo-arrow next" aria-label="下一张照片" onClick={() => onIndex(next)}><ArrowRight /></button>
    </div>
    <footer><div><div className="eyebrow">STOP {pad(stop.index)} · {stop.region}</div><h2>{stop.title}</h2>
      {photo.caption && <p>{photo.caption}</p>}
      <div className="photo-facts"><span>{photo.capturedAt}</span><span>{meters(photo.altitude)}</span><span>{photo.latitude}° N, {photo.longitude}° E {photo.gpsEstimated && '· ~航线推算'}</span><span>{photo.camera}</span><span>{photo.width} × {photo.height} px</span></div>
    </div><button className="primary-btn" onClick={onLocate}><LocateFixed />在地图上定位</button></footer>
  </dialog>;
}
