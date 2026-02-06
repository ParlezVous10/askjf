import type { Restaurant } from '@/types/restaurant';

export type ItineraryStopKind = 'Dinner' | 'Dessert' | 'Drinks';

export interface ItineraryStop {
  kind: ItineraryStopKind;
  query: string;
  place: Restaurant;
  radiusUsedMeters?: number;
  distanceMetersFromPrev?: number;
  walkMinutesFromPrev?: number;
}

export interface Itinerary {
  version: 1;
  createdAt: string; // ISO string
  originalQuery: string;
  stops: ItineraryStop[];
}
