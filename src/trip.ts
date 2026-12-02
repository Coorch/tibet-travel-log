import data from './data/trip-data.json';
import type { PhotoItem, TripDataset, TripStop } from './types/trip';

export const trip = data as TripDataset;
export const stopsById = new Map(trip.stops.map(stop => [stop.id, stop]));
export const frames = trip.stops.flatMap(stop => stop.photos.map(photo => ({ stop, photo })));
export const frameIndex = new Map(frames.map(({ photo }, i) => [photo.id, i]));
export const asset = (url: string) => import.meta.env.BASE_URL + url.replace(/^\.\//, '');
export const number = (n: number) => n.toLocaleString('en-US');
export const meters = (n: number | null) => n === null ? '—' : number(n) + ' m';
export const pad = (n: number) => String(n).padStart(2, '0');
export const altitude = (s: TripStop) => s.isHighestLandPeak ? s.altitudeMax : s.isLowestLandPoint ? s.altitudeMin : s.altitudeAvg;
export const motion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Mode = 'story' | 'explore';
export type CameraTarget = { stop: TripStop; photo?: PhotoItem; manual: boolean };
