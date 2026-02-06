'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GooglePlace } from '@/types/restaurant';

export interface SavedPlace {
  id: string;
  name: string;
  address: string;
  rating?: number;
  userRatingCount?: number;
}

interface StorageShape {
  version: 1;
  main: Record<string, SavedPlace>;
}

const STORAGE_KEY = 'vibra:collections:v1';

function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const testKey = '__vibra_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function readStorage(): StorageShape {
  const fallback: StorageShape = { version: 1, main: {} };

  if (typeof window === 'undefined') return fallback;
  if (!isLocalStorageAvailable()) return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as { version?: unknown }).version === 1 &&
      typeof (parsed as { main?: unknown }).main === 'object' &&
      (parsed as { main?: unknown }).main !== null
    ) {
      return parsed as StorageShape;
    }

    return fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(value: StorageShape): void {
  if (typeof window === 'undefined') return;
  if (!isLocalStorageAvailable()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

function toSavedPlace(place: GooglePlace): SavedPlace {
  return {
    id: place.id,
    name: place.displayName.text,
    address: place.formattedAddress,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
  };
}

export function useVibraCollections() {
  const [storageOk, setStorageOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [main, setMain] = useState<Record<string, SavedPlace>>({});

  useEffect(() => {
    const ok = isLocalStorageAvailable();
    setStorageOk(ok);

    if (!ok) {
      setError('Local storage is unavailable in this browser/environment.');
      setMain({});
      return;
    }

    const initial = readStorage();
    setMain(initial.main);
  }, []);

  const isSaved = useCallback(
    (id: string) => {
      return Boolean(main[id]);
    },
    [main]
  );

  const toggleSave = useCallback(
    (place: GooglePlace) => {
      try {
        if (!storageOk) {
          setError('Local storage is unavailable in this browser/environment.');
          return;
        }

        setError(null);

        setMain((prev) => {
          const next = { ...prev };
          if (next[place.id]) {
            delete next[place.id];
          } else {
            next[place.id] = toSavedPlace(place);
          }

          writeStorage({ version: 1, main: next });
          return next;
        });
      } catch {
        setError('Failed to write to local storage.');
      }
    },
    [storageOk]
  );

  const clearMain = useCallback(() => {
    try {
      if (!storageOk) {
        setError('Local storage is unavailable in this browser/environment.');
        return;
      }
      setError(null);
      setMain({});
      writeStorage({ version: 1, main: {} });
    } catch {
      setError('Failed to clear local storage.');
    }
  }, [storageOk]);

  const savedList = useMemo(() => Object.values(main), [main]);

  const shareText = useMemo(() => {
    if (savedList.length === 0) return '';

    const header = `Vibra — My Collection (${savedList.length})`;
    const lines = savedList
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => {
        const rating = typeof p.rating === 'number' ? p.rating.toFixed(1) : '—';
        return `• ${p.name} — ${p.address} — Rating: ${rating}`;
      });

    return [header, '', ...lines].join('\n');
  }, [savedList]);

  const copyShareText = useCallback(async () => {
    try {
      if (!shareText) {
        setError('Nothing to share yet. Save a few places first.');
        return false;
      }
      if (typeof navigator === 'undefined' || !navigator.clipboard) {
        setError('Clipboard is unavailable in this browser/environment.');
        return false;
      }
      await navigator.clipboard.writeText(shareText);
      setError(null);
      return true;
    } catch {
      setError('Failed to copy to clipboard.');
      return false;
    }
  }, [shareText]);

  return {
    storageOk,
    error,
    savedList,
    main,
    isSaved,
    toggleSave,
    clearMain,
    shareText,
    copyShareText,
  };
}
