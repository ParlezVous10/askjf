'use server';

import type { GooglePlace, Restaurant } from '@/types/restaurant';
import { getVibes } from '@/lib/vibe-utils';

const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const SEARCH_TEXT_URL = 'https://places.googleapis.com/v1/places:searchText';
const PLACES_BASE_URL = 'https://places.googleapis.com/v1';

// Required (exact) Field Mask for searchText.
const SEARCH_TEXT_FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.priceLevel,places.types,places.editorialSummary,places.photos,places.regularOpeningHours,places.paymentOptions,places.parkingOptions,places.allowsDogs,places.accessibilityOptions';

type LocationBiasCircle = {
  circle: {
    center: { latitude: number; longitude: number };
    radius: number;
  };
};

export interface SearchRestaurantsOptions {
  locationBias?: LocationBiasCircle;
  maxResultCount?: number;
  excludedPlaceIds?: string[];
}

type SearchRestaurantsResult =
  | { success: true; data: Restaurant[] }
  | { success: false; data: Restaurant[]; error: string };

function assertConfiguredApiKey(): string {
  if (!API_KEY) {
    throw new Error('GOOGLE_PLACES_API_KEY is missing');
  }
  return API_KEY;
}

function toPlaceResourceName(placeIdOrName: string): string {
  // The API may return either "places/{id}" or a raw place id.
  return placeIdOrName.startsWith('places/')
    ? placeIdOrName
    : `places/${placeIdOrName}`;
}

async function fetchJson<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    // These calls should be fresh for interactive search.
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Google API error ${res.status}: ${body || res.statusText}`);
  }
  return (await res.json()) as T;
}

async function getUserRatingCount(placeResourceName: string, apiKey: string): Promise<number | undefined> {
  // Needed for the Hidden Gem rule, but NOT included in the strict searchText field mask.
  // We only request this single field to keep costs minimal.
  type DetailsResponse = { userRatingCount?: number };
  const url = `${PLACES_BASE_URL}/${placeResourceName}`;

  const json = await fetchJson<DetailsResponse>(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'userRatingCount',
    },
  });

  return json.userRatingCount;
}

async function getPhotoUri(photoName: string, apiKey: string): Promise<string | undefined> {
  // Returns a key-safe CDN URL (photoUri) without exposing API key to the client.
  // Using skipHttpRedirect=true to get a JSON payload containing photoUri.
  type PhotoMediaResponse = { photoUri?: string };
  const url = `${PLACES_BASE_URL}/${photoName}/media?maxWidthPx=640&maxHeightPx=480&skipHttpRedirect=true`;
  const json = await fetchJson<PhotoMediaResponse>(url, {
    method: 'GET',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'photoUri',
    },
  });

  return json.photoUri;
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, mapper: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function worker(): Promise<void> {
    // Note: noUncheckedIndexedAccess makes items[index] potentially undefined.
    // We guard before calling the mapper.
    while (true) {
      if (index >= items.length) return;
      const current = items[index];
      index += 1;
      if (current === undefined) return;
      results.push(await mapper(current));
    }
  }

  const workers = Array.from({ length: Math.max(1, limit) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function searchRestaurantsImpl(query: string, options?: SearchRestaurantsOptions): Promise<SearchRestaurantsResult> {
  try {
    const apiKey = assertConfiguredApiKey();
    const trimmed = query.trim();
    if (!trimmed) return { success: true, data: [] };

    type SearchTextResponse = { places?: GooglePlace[] };

    const bodyBase: Record<string, unknown> = {
      textQuery: trimmed,
    };
    if (options?.locationBias) bodyBase.locationBias = options.locationBias;
    if (typeof options?.maxResultCount === 'number') bodyBase.maxResultCount = options.maxResultCount;

    let json: SearchTextResponse;
    try {
      json = await fetchJson<SearchTextResponse>(SEARCH_TEXT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': SEARCH_TEXT_FIELD_MASK,
        },
        body: JSON.stringify(bodyBase),
      });
    } catch (err) {
      // If the API rejects newer optional fields (rare / rollout differences),
      // fall back to the legacy mask so search still works.
      const legacyMask =
        'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.priceLevel,places.types,places.editorialSummary,places.photos,places.regularOpeningHours';
      console.warn('searchText failed with extended field mask; retrying with legacy mask');
      json = await fetchJson<SearchTextResponse>(SEARCH_TEXT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': legacyMask,
        },
        body: JSON.stringify(bodyBase),
      });
    }

    const excluded = new Set(options?.excludedPlaceIds ?? []);

    const places = (json.places ?? []).filter((p) => !excluded.has(p.id));
    if (places.length === 0) {
      return { success: true, data: [] };
    }

    // Enrich results without leaking API keys:
    // - Fetch photoUri (if photos exist)
    // - Fetch userRatingCount (only when rating suggests it might be a Hidden Gem)
    const enriched = await mapWithConcurrency(places, 6, async (place) => {
      const placeResourceName = toPlaceResourceName(place.id);

      const needsCount = typeof place.rating === 'number' && place.rating > 4.4;
      const [userRatingCount, photoUrl] = await Promise.all([
        needsCount ? getUserRatingCount(placeResourceName, apiKey).catch(() => undefined) : Promise.resolve(undefined),
        place.photos && place.photos[0]?.name
          ? getPhotoUri(place.photos[0].name, apiKey).catch(() => undefined)
          : Promise.resolve(undefined),
      ]);

      const withCount: GooglePlace = {
        ...place,
        userRatingCount: userRatingCount ?? place.userRatingCount,
      };

      const restaurant: Restaurant = {
        ...withCount,
        vibeTags: getVibes(withCount),
        photoUrl,
      };

      return restaurant;
    });

    // Preserve original ordering (mapWithConcurrency pushes as it finishes)
    // by re-mapping by id.
    const byId = new Map(enriched.map((r) => [r.id, r] as const));
    const ordered = places.map((p) => byId.get(p.id)).filter((x): x is Restaurant => Boolean(x));

    return { success: true, data: ordered };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('searchRestaurants failed:', message);
    return { success: false, data: [], error: 'No spots found—try a different vibe' };
  }
}

export async function searchRestaurants(query: string): Promise<SearchRestaurantsResult> {
  return searchRestaurantsImpl(query);
}

export async function searchRestaurantsWithOptions(
  query: string,
  options?: SearchRestaurantsOptions
): Promise<SearchRestaurantsResult> {
  return searchRestaurantsImpl(query, options);
}
