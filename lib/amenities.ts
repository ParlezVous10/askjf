import type { GooglePlace } from '@/types/restaurant';

export type AmenityKey = 'cards' | 'contactless' | 'cashOnly' | 'parking' | 'dogs' | 'accessible';

export interface AmenityItem {
  key: AmenityKey;
  label: string;
}

export function mapAmenities(
  place: Pick<GooglePlace, 'paymentOptions' | 'parkingOptions' | 'allowsDogs' | 'accessibilityOptions'>
): AmenityItem[] {
  const items: AmenityItem[] = [];

  const acceptsCards =
    place.paymentOptions?.acceptsCreditCards === true ||
    place.paymentOptions?.acceptsDebitCards === true;
  if (acceptsCards) items.push({ key: 'cards', label: 'Cards' });

  if (place.paymentOptions?.acceptsNfc === true) {
    items.push({ key: 'contactless', label: 'Tap to pay' });
  }

  if (place.paymentOptions?.acceptsCashOnly === true) {
    items.push({ key: 'cashOnly', label: 'Cash only' });
  }

  const parking = place.parkingOptions;
  const hasParking = Boolean(
    parking?.freeParkingLot ||
      parking?.paidParkingLot ||
      parking?.freeStreetParking ||
      parking?.paidStreetParking ||
      parking?.valetParking ||
      parking?.freeGarageParking ||
      parking?.paidGarageParking
  );
  if (hasParking) items.push({ key: 'parking', label: 'Parking' });

  if (place.allowsDogs === true) items.push({ key: 'dogs', label: 'Dogs ok' });

  const access = place.accessibilityOptions;
  const hasAccess = Boolean(
    access?.wheelchairAccessibleEntrance ||
      access?.wheelchairAccessibleParking ||
      access?.wheelchairAccessibleRestroom ||
      access?.wheelchairAccessibleSeating
  );
  if (hasAccess) items.push({ key: 'accessible', label: 'Accessible' });

  return items;
}
