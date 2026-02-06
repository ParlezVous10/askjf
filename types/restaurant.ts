// Type definitions for Google Places API (New).
// These are intentionally minimal and match the fields we request via X-Goog-FieldMask.

export interface LocalizedText {
  text: string;
  languageCode?: string;
}

export type GooglePriceLevel =
  | 'PRICE_LEVEL_UNSPECIFIED'
  | 'PRICE_LEVEL_FREE'
  | 'PRICE_LEVEL_INEXPENSIVE'
  | 'PRICE_LEVEL_MODERATE'
  | 'PRICE_LEVEL_EXPENSIVE'
  | 'PRICE_LEVEL_VERY_EXPENSIVE';

export type PriceLevelNumber = 0 | 1 | 2 | 3 | 4;

export interface GooglePlacePhotoAttribution {
  displayName?: string;
  uri?: string;
}

export interface GooglePlacePhoto {
  // Photo resource name: "places/{placeId}/photos/{photoId}"
  name: string;
  widthPx?: number;
  heightPx?: number;
  authorAttributions?: GooglePlacePhotoAttribution[];
}

export interface GooglePlace {
  // Places API (New) may return an ID or resource name; treat as opaque string.
  id: string;
  displayName: LocalizedText;
  formattedAddress: string;
  location: {
    latitude: number;
    longitude: number;
  };
  rating?: number;
  // searchText returns an enum string for priceLevel.
  priceLevel?: GooglePriceLevel;
  // Not included in the strict searchText field mask below. We fetch it optionally via a details call.
  userRatingCount?: number;
  types?: string[];
  editorialSummary?: LocalizedText;
  photos?: GooglePlacePhoto[];

  // Needed for the Reliability filter.
  // Regular hours are a weekly schedule expressed as periods.
  regularOpeningHours?: {
    periods?: Array<{
      open?: {
        day: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sunday
        hour: number; // 0-23
        minute: number; // 0-59
      };
      close?: {
        day: 0 | 1 | 2 | 3 | 4 | 5 | 6;
        hour: number;
        minute: number;
      };
    }>;
    weekdayDescriptions?: string[];
  };

  // Amenities (for “Amenities at a Glance”)
  paymentOptions?: {
    acceptsCreditCards?: boolean;
    acceptsDebitCards?: boolean;
    acceptsCashOnly?: boolean;
    acceptsNfc?: boolean;
  };
  parkingOptions?: {
    freeParkingLot?: boolean;
    paidParkingLot?: boolean;
    freeStreetParking?: boolean;
    paidStreetParking?: boolean;
    valetParking?: boolean;
    freeGarageParking?: boolean;
    paidGarageParking?: boolean;
  };
  allowsDogs?: boolean;
  accessibilityOptions?: {
    wheelchairAccessibleParking?: boolean;
    wheelchairAccessibleEntrance?: boolean;
    wheelchairAccessibleRestroom?: boolean;
    wheelchairAccessibleSeating?: boolean;
  };
}

export type VibeTag = 'Fancy' | 'High Energy' | 'Hidden Gem';

export interface Restaurant extends GooglePlace {
  vibeTags: VibeTag[];
  // A key-safe photo URL (no API key in the URL). Built server-side.
  photoUrl?: string;
}
