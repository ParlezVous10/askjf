'use client';

import React from 'react';
import type { Restaurant } from '@/types/restaurant';

export function isHiddenGem(place: Pick<Restaurant, 'rating' | 'userRatingCount'>): boolean {
  const rating = place.rating;
  const count = place.userRatingCount;
  return (
    typeof rating === 'number' &&
    typeof count === 'number' &&
    rating >= 4.5 &&
    count >= 5 &&
    count <= 60
  );
}

interface FilterBarProps {
  hiddenGemOnly: boolean;
  onHiddenGemOnlyChange: (value: boolean) => void;

  reliabilityOnly: boolean;
  onReliabilityOnlyChange: (value: boolean) => void;

  bufferMinutes: number;
  onBufferMinutesChange: (value: number) => void;

  resultCount: number;
}

export function FilterBar({
  hiddenGemOnly,
  onHiddenGemOnlyChange,
  reliabilityOnly,
  onReliabilityOnlyChange,
  bufferMinutes,
  onBufferMinutesChange,
  resultCount,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-white border-2 border-black p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-['Outfit'] text-lg font-extrabold text-gray-900">Filters</div>
          <div className="text-xs font-bold uppercase tracking-wider text-gray-500">{resultCount} results</div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hiddenGemOnly ? (
            <button
              type="button"
              onClick={() => onHiddenGemOnlyChange(false)}
              className="rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wider border-2 border-black transition-transform duration-200 hover:scale-[1.02] bg-green-100 text-green-800"
              aria-pressed="true"
            >
              Hidden Gems
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onHiddenGemOnlyChange(true)}
              className="rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wider border-2 border-black transition-transform duration-200 hover:scale-[1.02] bg-gray-50 text-gray-900"
              aria-pressed="false"
            >
              Hidden Gems
            </button>
          )}

          {reliabilityOnly ? (
            <button
              type="button"
              onClick={() => onReliabilityOnlyChange(false)}
              className="rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wider border-2 border-black transition-transform duration-200 hover:scale-[1.02] bg-blue-100 text-blue-800"
              aria-pressed="true"
            >
              Open ≥ {bufferMinutes}m
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onReliabilityOnlyChange(true)}
              className="rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wider border-2 border-black transition-transform duration-200 hover:scale-[1.02] bg-gray-50 text-gray-900"
              aria-pressed="false"
            >
              Open ≥ {bufferMinutes}m
            </button>
          )}

          <label className="flex items-center gap-2 rounded-md border-2 border-black bg-gray-50 px-3 py-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-700">Buffer</span>
            <select
              value={bufferMinutes}
              onChange={(e) => onBufferMinutesChange(Number(e.target.value))}
              className="bg-transparent text-xs font-bold text-gray-900 outline-none"
              aria-label="Opening hours buffer"
            >
              <option value={60}>60m</option>
              <option value={90}>90m</option>
              <option value={120}>120m</option>
              <option value={180}>180m</option>
            </select>
          </label>
        </div>
      </div>

      <div className="text-xs font-medium text-gray-600">
        Reliability uses regular opening hours to keep places open long enough (handles after-midnight closings).
      </div>
    </div>
  );
}
