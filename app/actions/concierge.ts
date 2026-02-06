'use server';

import type { Itinerary, ItineraryStop, ItineraryStopKind } from '@/types/itinerary';
import type { Restaurant } from '@/types/restaurant';
import { searchRestaurantsWithOptions } from '@/app/actions/google-places';
import { estimateWalkMinutes, haversineDistanceMeters, pickBestPlace } from '@/lib/concierge-logic';

type GenerateItineraryResult =
  | { success: true; data: Itinerary; warning?: string }
  | { success: false; error: string };

type Location = { latitude: number; longitude: number };

function locationBiasCircle(center: Location, radiusMeters: number) {
  return {
    circle: {
      center,
      radius: radiusMeters,
    },
  };
}

async function searchNear(
  query: string,
  center: Location,
  excludedPlaceIds: string[],
  radiusMeters: number
): Promise<Restaurant[]> {
  const res = await searchRestaurantsWithOptions(query, {
    locationBias: locationBiasCircle(center, radiusMeters),
    maxResultCount: 12,
    excludedPlaceIds,
  });

  if (!res.success) return [];
  return res.data;
}

function buildStop(
  kind: ItineraryStopKind,
  query: string,
  place: Restaurant,
  radiusUsedMeters?: number,
  prev?: Restaurant
): ItineraryStop {
  const stop: ItineraryStop = { kind, query, place, radiusUsedMeters };

  if (prev) {
    const distance = haversineDistanceMeters(prev.location, place.location);
    stop.distanceMetersFromPrev = distance;
    stop.walkMinutesFromPrev = estimateWalkMinutes(distance);
  }

  return stop;
}

export async function generateItinerary(originalQuery: string): Promise<GenerateItineraryResult> {
  const trimmed = originalQuery.trim();
  if (!trimmed) return { success: false, error: 'Enter a search query first.' };

  // Step 1: pick the best “Dinner” result from the main query.
  const dinnerRes = await searchRestaurantsWithOptions(trimmed, { maxResultCount: 18 });
  if (!dinnerRes.success || dinnerRes.data.length === 0) {
    return { success: false, error: 'No starting spot found. Try a different query.' };
  }

  const dinner = pickBestPlace(dinnerRes.data) ?? dinnerRes.data[0];
  if (!dinner) {
    return { success: false, error: 'No starting spot found. Try a different query.' };
  }

  const stops: ItineraryStop[] = [buildStop('Dinner', trimmed, dinner)];
  const excluded: string[] = [dinner.id];

  // Step 2: dessert within 500m, else 1000m.
  const dessertQuery = 'dessert';
  let dessertCandidates = await searchNear(dessertQuery, dinner.location, excluded, 500);
  let dessertRadius = 500;
  if (dessertCandidates.length === 0) {
    dessertCandidates = await searchNear(dessertQuery, dinner.location, excluded, 1000);
    dessertRadius = 1000;
  }

  const dessert = pickBestPlace(dessertCandidates);
  if (!dessert) {
    const itinerary: Itinerary = {
      version: 1,
      createdAt: new Date().toISOString(),
      originalQuery: trimmed,
      stops,
    };
    return { success: true, data: itinerary, warning: 'Could not find a nearby dessert stop.' };
  }

  stops.push(buildStop('Dessert', dessertQuery, dessert, dessertRadius, dinner));
  excluded.push(dessert.id);

  // Step 3: drinks within 500m, else 1000m (anchored on dessert).
  const drinksQuery = 'cocktail bar';
  let drinksCandidates = await searchNear(drinksQuery, dessert.location, excluded, 500);
  let drinksRadius = 500;
  if (drinksCandidates.length === 0) {
    drinksCandidates = await searchNear(drinksQuery, dessert.location, excluded, 1000);
    drinksRadius = 1000;
  }

  const drinks = pickBestPlace(drinksCandidates);
  if (!drinks) {
    const itinerary: Itinerary = {
      version: 1,
      createdAt: new Date().toISOString(),
      originalQuery: trimmed,
      stops,
    };
    return { success: true, data: itinerary, warning: 'Could not find a nearby drinks stop.' };
  }

  stops.push(buildStop('Drinks', drinksQuery, drinks, drinksRadius, dessert));

  const itinerary: Itinerary = {
    version: 1,
    createdAt: new Date().toISOString(),
    originalQuery: trimmed,
    stops,
  };

  return { success: true, data: itinerary };
}
