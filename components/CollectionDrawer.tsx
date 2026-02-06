'use client';

import React from 'react';
import { X, Clipboard, Trash2, Bookmark } from 'lucide-react';
import type { SavedPlace } from '@/hooks/use-vibra-collections';

interface CollectionDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storageOk: boolean;
  error: string | null;
  savedList: SavedPlace[];
  onClear: () => void;
  onCopyShare: () => Promise<boolean>;
}

export function CollectionDrawer({
  open,
  onOpenChange,
  storageOk,
  error,
  savedList,
  onClear,
  onCopyShare,
}: CollectionDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <button
        type="button"
        className="absolute inset-0 bg-black/30"
        onClick={() => onOpenChange(false)}
        aria-label="Close collections"
      />

      {/* Panel */}
      <section className="absolute right-0 top-0 h-dvh w-full max-w-md bg-white border-l-2 border-black">
        <header className="flex items-center justify-between gap-3 border-b-2 border-black p-4">
          <div>
            <div className="flex items-center gap-2">
              <Bookmark className="h-5 w-5" />
              <h2 className="font-['Outfit'] text-xl font-extrabold">My Collections</h2>
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Main Collection • {savedList.length}</p>
          </div>

          <button
            type="button"
            className="rounded-md border-2 border-black bg-gray-50 p-2 transition-transform duration-200 hover:scale-[1.02]"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex h-[calc(100dvh-64px)] flex-col">
          <div className="p-4">
            {!storageOk ? (
              <div className="rounded-lg border-2 border-black bg-gray-50 p-4">
                <div className="text-sm font-extrabold text-gray-900">Local storage unavailable</div>
                <div className="mt-1 text-xs font-medium text-gray-600">Saving won’t work in this environment.</div>
              </div>
            ) : null}

            {error ? (
              <div className="mt-3 rounded-lg border-2 border-black bg-amber-100 p-3 text-xs font-bold text-amber-900">
                {error}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-2 rounded-md border-2 border-black bg-gray-50 px-3 py-2 text-xs font-extrabold uppercase tracking-wider transition-transform duration-200 hover:scale-[1.02]"
                disabled={savedList.length === 0}
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>

              <button
                type="button"
                onClick={onCopyShare}
                className="inline-flex items-center gap-2 rounded-md border-2 border-black bg-blue-500 px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition-transform duration-200 hover:scale-[1.02] disabled:opacity-50"
                disabled={savedList.length === 0}
              >
                <Clipboard className="h-4 w-4" />
                Share List
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto border-t-2 border-black p-4">
            {savedList.length === 0 ? (
              <div className="rounded-lg border-2 border-black bg-gray-50 p-6 text-center">
                <div className="font-['Outfit'] text-lg font-extrabold text-gray-900">No saved spots</div>
                <p className="mt-1 text-sm font-medium text-gray-600">Tap “Save” on a card to build your list.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {savedList
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((p) => (
                    <li key={p.id} className="rounded-lg border-2 border-black bg-white p-4">
                      <div className="font-['Outfit'] text-base font-extrabold text-gray-900">{p.name}</div>
                      <div className="mt-1 text-sm font-medium text-gray-700">{p.address}</div>
                      <div className="mt-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                        Rating: {typeof p.rating === 'number' ? p.rating.toFixed(1) : '—'}
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
