import React from 'react';
import type { Restaurant, VibeTag } from '@/types/restaurant';
import { Star, MapPin, Bookmark, CreditCard, Nfc, Banknote, CircleParking, Dog, Accessibility } from 'lucide-react';
import { mapAmenities, type AmenityItem } from '@/lib/amenities';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onClick?: () => void;
  saved?: boolean;
  onToggleSave?: () => void;
  highlightHiddenGem?: boolean;
}

const vibeStyles: Record<VibeTag, string> = {
  Fancy: 'bg-purple-100 text-purple-800 border-2 border-purple-800',
  'High Energy': 'bg-red-100 text-red-800 border-2 border-red-800',
  'Hidden Gem': 'bg-green-100 text-green-800 border-2 border-green-800',
};

function formatPriceLevel(priceLevel?: Restaurant['priceLevel']): string {
  switch (priceLevel) {
    case 'PRICE_LEVEL_FREE':
      return 'FREE';
    case 'PRICE_LEVEL_INEXPENSIVE':
      return '$';
    case 'PRICE_LEVEL_MODERATE':
      return '$$';
    case 'PRICE_LEVEL_EXPENSIVE':
      return '$$$';
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return '$$$$';
    case 'PRICE_LEVEL_UNSPECIFIED':
    default:
      return '';
  }
}

const amenityIcons: Record<AmenityItem['key'], React.ReactNode> = {
  cards: <CreditCard className="h-4 w-4" />,
  contactless: <Nfc className="h-4 w-4" />,
  cashOnly: <Banknote className="h-4 w-4" />,
  parking: <CircleParking className="h-4 w-4" />,
  dogs: <Dog className="h-4 w-4" />,
  accessible: <Accessibility className="h-4 w-4" />,
};

export function RestaurantCard({
  restaurant,
  onClick,
  saved = false,
  onToggleSave,
  highlightHiddenGem = false,
}: RestaurantCardProps) {
  const amenities = mapAmenities(restaurant);

  return (
    <div className="group w-full transition-transform duration-200 hover:scale-[1.02]">
      <article
        className={`overflow-hidden rounded-lg bg-white border-2 border-black ${
          highlightHiddenGem && restaurant.vibeTags.includes('Hidden Gem')
            ? 'border-2 border-green-700'
            : ''
        }`}
      >
        {/* Photo (only if we have a safe URL) */}
        {restaurant.photoUrl ? (
          <div className="relative h-48 w-full bg-gray-100">
            <img
              src={restaurant.photoUrl}
              alt={restaurant.displayName.text}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={(e) => {
                // Remove broken image without swapping to an external placeholder
                const img = e.currentTarget;
                img.style.display = 'none';
              }}
            />
          </div>
        ) : (
          <div className="h-16 w-full bg-gray-50" />
        )}

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={onClick}
              className="text-left"
              aria-label={`Open details for ${restaurant.displayName.text}`}
            >
              <h3 className="font-['Outfit'] text-xl font-extrabold leading-tight text-gray-900">
                {restaurant.displayName.text}
              </h3>
            </button>

            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-2 border-2 border-black bg-gray-50 px-2 py-1">
                <Star className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-bold text-gray-900">
                  {typeof restaurant.rating === 'number' ? restaurant.rating.toFixed(1) : '—'}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave?.();
                }}
                className={`rounded-md border-2 border-black px-2 py-1 transition-transform duration-200 hover:scale-[1.02] ${
                  saved ? 'bg-black text-white' : 'bg-white text-gray-900'
                }`}
                aria-label={saved ? 'Unsave place' : 'Save place'}
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="h-4 w-4" />
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    {saved ? 'Saved' : 'Save'}
                  </span>
                </span>
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-gray-700">
            {formatPriceLevel(restaurant.priceLevel) ? (
              <span className="border-2 border-black bg-gray-50 px-2 py-0.5">
                {formatPriceLevel(restaurant.priceLevel)}
              </span>
            ) : null}

            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span className="line-clamp-1">{restaurant.formattedAddress}</span>
            </span>
          </div>

          {restaurant.vibeTags.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {restaurant.vibeTags.map((tag) => (
                <span
                  key={tag}
                  className={`${vibeStyles[tag]} rounded-md px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider`}
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          {highlightHiddenGem && restaurant.vibeTags.includes('Hidden Gem') ? (
            <div className="mt-3 inline-flex rounded-md border-2 border-green-700 bg-green-100 px-2 py-1 text-xs font-extrabold uppercase tracking-wider text-green-800">
              Hidden Gem
            </div>
          ) : null}

          {restaurant.editorialSummary?.text ? (
            <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-gray-600">
              {restaurant.editorialSummary.text}
            </p>
          ) : null}

          {amenities.length > 0 ? (
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-md border-2 border-black bg-gray-50 p-2">
              {amenities.slice(0, 6).map((a) => (
                <div
                  key={a.key}
                  className="flex items-center gap-2 rounded-md border-2 border-black bg-white px-2 py-1"
                  title={a.label}
                  aria-label={a.label}
                >
                  <span className="text-gray-900">{amenityIcons[a.key]}</span>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-700">
                    {a.label}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </article>
    </div>
  );
}

