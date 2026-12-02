import { Expand, GalleryHorizontalEnd } from 'lucide-react';
import { asset, meters } from '../trip';
import type { PhotoItem, TripStop } from '../types/trip';

function rowsFor(photos: PhotoItem[]) {
  const rows: PhotoItem[][] = [];
  let normal: PhotoItem[] = [];
  const flush = () => {
    while (normal.length) rows.push(normal.splice(0, normal.length === 3 ? 3 : 2));
  };
  for (const photo of photos) {
    if (photo.isPanorama || photo.aspectRatio > 1.9) {
      flush();
      rows.push([photo]);
    } else normal.push(photo);
  }
  flush();
  return rows;
}

export function PhotoGallery({ stop, onPhoto }: { stop: TripStop; onPhoto: (p: PhotoItem) => void }) {
  return <div className="photo-gallery">{rowsFor(stop.photos).map(row => <div className="photo-row" key={row[0].id}
    style={{ aspectRatio: row.reduce((sum, p) => sum + p.aspectRatio, 0),
      maxWidth: row.length === 1 ? row[0].aspectRatio * 450 : undefined }}>
    {row.map(p => <button className="thumb" key={p.id} onClick={() => onPhoto(p)} style={{ flexGrow: p.aspectRatio }}
      aria-label={`查看${stop.title}，${p.capturedAt} 的照片`}>
      <img src={asset(p.thumbUrl)} alt={p.caption || stop.title + ' · ' + p.timeLabel} loading="lazy" decoding="async" />
      {p.isPanorama && <span className="panorama"><GalleryHorizontalEnd size={12} /> PANORAMA</span>}
      {p.gpsEstimated && <span className="estimated-chip">航线推算定位</span>}
      <span className="thumb-caption">{p.timeLabel} · {meters(p.altitude)}<Expand size={13} /></span>
    </button>)}
  </div>)}</div>;
}
