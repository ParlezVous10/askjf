import type { Restaurant } from '@/types/restaurant';

export const WALKING_METERS_PER_MINUTE = 80;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  // Mean Earth radius in meters.
  const R = 6371000;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function estimateWalkMinutes(distanceMeters: number): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return 0;
  return Math.max(1, Math.round(distanceMeters / WALKING_METERS_PER_MINUTE));
}

function safeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function pickBestPlace(places: Restaurant[]): Restaurant | null {
  if (places.length === 0) return null;

  // Score: rating dominates, then more reviews.
  // Keep deterministic ordering as a final tiebreak.
  const sorted = [...places].sort((a, b) => {
    const ar = safeNumber(a.rating, -1);
    const br = safeNumber(b.rating, -1);
    if (br !== ar) return br - ar;

    const ac = safeNumber(a.userRatingCount, -1);
    const bc = safeNumber(b.userRatingCount, -1);
    if (bc !== ac) return bc - ac;

    return a.displayName.text.localeCompare(b.displayName.text);
  });

  return sorted[0] ?? null;
}
