export type TravelMode = 'road' | 'flight';

export interface PhotoItem {
  id: string;
  filename: string;
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
  capturedAt: string;
  timeLabel: string;
  latitude: number;
  longitude: number;
  altitude: number | null;
  gpsEstimated: boolean;
  isPanorama: boolean;
  camera: string;
  caption?: string;
}

export interface TripStop {
  id: string;
  index: number;
  dayId: string;
  date: string;
  mode: TravelMode;
  title: string;
  region: string;
  timeRange: string;
  latitude: number;
  longitude: number;
  altitudeMin: number | null;
  altitudeMax: number | null;
  altitudeAvg: number | null;
  isHighestLandPeak?: boolean;
  isLowestLandPoint?: boolean;
  recommendedZoom: number;
  note: string;
  photos: PhotoItem[];
}

export interface TripDay {
  id: string;
  dayNumber: number;
  date: string;
  dateLabel: string;
  weekday: string;
  title: string;
  subtitle: string;
  mode: 'road' | 'flight' | 'mixed';
  photoCount: number;
  altitudeMin: number | null;
  altitudeMax: number | null;
  stopIds: string[];
}

export interface TripDataset {
  meta: {
    title: string;
    subtitle: string;
    englishTag: string;
    dateRange: string;
    heroPhotoUrl: string;
    totalDays: number;
    totalPhotos: number;
    totalStops: number;
    landAltitudeMin: number;
    landAltitudeMax: number;
    flightAltitudeMax: number;
    landDistanceKm: number;
    flightDistanceKm: number;
    tibetBounds: [[number, number], [number, number]];
  };
  days: TripDay[];
  stops: TripStop[];
  routes: {
    landCoordinates: [number, number][];
    outboundFlightCoordinates: [number, number][];
    returnFlightCoordinates: [number, number][];
  };
}
