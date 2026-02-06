'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Itinerary } from '@/types/itinerary';

const STORAGE_KEY = 'vibra:activeItinerary:v1';

function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const testKey = '__vibra_itinerary_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function readStorage(): Itinerary | null {
  if (typeof window === 'undefined') return null;
  if (!isLocalStorageAvailable()) return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as { version?: unknown }).version === 1 &&
      Array.isArray((parsed as { stops?: unknown }).stops)
    ) {
      return parsed as Itinerary;
    }

    return null;
  } catch {
    return null;
  }
}

function writeStorage(value: Itinerary | null): void {
  if (typeof window === 'undefined') return;
  if (!isLocalStorageAvailable()) return;

  if (value === null) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function useActiveItinerary() {
  const [storageOk, setStorageOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<Itinerary | null>(null);

  useEffect(() => {
    const ok = isLocalStorageAvailable();
    setStorageOk(ok);

    if (!ok) {
      setError('Local storage is unavailable in this browser/environment.');
      setActive(null);
      return;
    }

    setError(null);
    setActive(readStorage());
  }, []);

  const setActiveItinerary = useCallback(
    (itinerary: Itinerary | null) => {
      try {
        if (!storageOk) {
          setError('Local storage is unavailable in this browser/environment.');
          setActive(null);
          return;
        }

        setError(null);
        setActive(itinerary);
        writeStorage(itinerary);
      } catch {
        setError('Failed to write itinerary to local storage.');
      }
    },
    [storageOk]
  );

  const clearActiveItinerary = useCallback(() => {
    setActiveItinerary(null);
  }, [setActiveItinerary]);

  return {
    storageOk,
    error,
    active,
    setActiveItinerary,
    clearActiveItinerary,
  };
}
