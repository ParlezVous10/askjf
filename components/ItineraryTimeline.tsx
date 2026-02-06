'use client';

import React from 'react';
import type { Itinerary, ItineraryStop } from '@/types/itinerary';
import { MapPin, Route, UtensilsCrossed, IceCream, Martini } from 'lucide-react';

function kindIcon(kind: ItineraryStop['kind']) {
  switch (kind) {
    case 'Dinner':
      return <UtensilsCrossed className="h-4 w-4" />;
    case 'Dessert':
      return <IceCream className="h-4 w-4" />;
    case 'Drinks':
      return <Martini className="h-4 w-4" />;
    default:
      return <Route className="h-4 w-4" />;
  }
}

function formatMeters(meters?: number): string {
  if (typeof meters !== 'number' || !Number.isFinite(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export function ItineraryTimeline({
  itinerary,
  onClear,
}: {
  itinerary: Itinerary;
  onClear?: () => void;
}) {
  return (
    <section className="rounded-lg border-2 border-black bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-['Outfit'] text-lg font-extrabold text-gray-900">Digital Concierge</div>
          <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
            {itinerary.stops.length} stops · {new Date(itinerary.createdAt).toLocaleString()}
          </div>
        </div>

        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="rounded-md border-2 border-black bg-gray-50 px-3 py-2 text-xs font-extrabold uppercase tracking-wider transition-transform duration-200 hover:scale-[1.02]"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="mt-4">
        <div className="relative">
          <div className="absolute left-3 top-2 h-[calc(100%-8px)] w-px border-l-2 border-dashed border-black/50" />

          <div className="space-y-4">
            {itinerary.stops.map((stop, idx) => (
              <div key={`${stop.kind}-${stop.place.id}`} className="relative pl-10">
                <div className="absolute left-0 top-3 flex h-7 w-7 items-center justify-center rounded-full border-2 border-black bg-white">
                  {kindIcon(stop.kind)}
                </div>

                {idx > 0 && typeof stop.walkMinutesFromPrev === 'number' ? (
                  <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-gray-600">
                    <Route className="h-4 w-4" />
                    <span>
                      Walk ~{stop.walkMinutesFromPrev}m
                      {stop.distanceMetersFromPrev ? ` · ${formatMeters(stop.distanceMetersFromPrev)}` : ''}
                      {stop.radiusUsedMeters ? ` · within ${stop.radiusUsedMeters}m` : ''}
                    </span>
                  </div>
                ) : null}

                <article className="rounded-lg border-2 border-black bg-white p-4 transition-transform duration-200 hover:scale-[1.01]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                        {stop.kind} · query: “{stop.query}”
                      </div>
                      <div className="mt-1 font-['Outfit'] text-lg font-extrabold text-gray-900">
                        {stop.place.displayName.text}
                      </div>
                    </div>

                    <div className="shrink-0 rounded-md border-2 border-black bg-gray-50 px-2 py-1 text-xs font-extrabold">
                      {typeof stop.place.rating === 'number' ? stop.place.rating.toFixed(1) : '—'}
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                    <MapPin className="h-4 w-4" />
                    <span className="line-clamp-1">{stop.place.formattedAddress}</span>
                  </div>

                  {stop.place.vibeTags.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {stop.place.vibeTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border-2 border-black bg-gray-50 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
