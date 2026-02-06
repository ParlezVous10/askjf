import type {
  GooglePlace,
  GooglePriceLevel,
  PriceLevelNumber,
  VibeTag,
} from '@/types/restaurant';

function priceLevelToNumber(level?: GooglePriceLevel): PriceLevelNumber | null {
  if (!level) return null;
  switch (level) {
    case 'PRICE_LEVEL_FREE':
      return 0;
    case 'PRICE_LEVEL_INEXPENSIVE':
      return 1;
    case 'PRICE_LEVEL_MODERATE':
      return 2;
    case 'PRICE_LEVEL_EXPENSIVE':
      return 3;
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return 4;
    case 'PRICE_LEVEL_UNSPECIFIED':
    default:
      return null;
  }
}

/**
 * Vibe Logic Engine
 * Strict rules (Phase 1):
 * - priceLevel >= 3 -> Fancy
 * - types includes bar|night_club -> High Energy
 * - rating > 4.4 AND userRatingCount < 60 -> Hidden Gem
 */
export function getVibes(place: GooglePlace): VibeTag[] {
  const vibeTags: VibeTag[] = [];

  const priceNumber = priceLevelToNumber(place.priceLevel);
  if (priceNumber !== null && priceNumber >= 3) {
    vibeTags.push('Fancy');
  }

  const types = place.types ?? [];
  const hasHighEnergyType = types.includes('bar') || types.includes('night_club');
  if (hasHighEnergyType) {
    vibeTags.push('High Energy');
  }

  const rating = place.rating;
  const userRatingCount = place.userRatingCount;
  if (
    typeof rating === 'number' &&
    typeof userRatingCount === 'number' &&
    rating > 4.4 &&
    userRatingCount < 60
  ) {
    vibeTags.push('Hidden Gem');
  }

  return vibeTags;
}
