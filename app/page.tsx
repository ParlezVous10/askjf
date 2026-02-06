'use client';

import React, { useMemo, useState } from 'react';
import type { Restaurant } from '@/types/restaurant';
import { searchRestaurants } from '@/app/actions/google-places';
import { generateItinerary } from '@/app/actions/concierge';
import { RestaurantCard } from '@/components/RestaurantCard';
import { FilterBar, isHiddenGem } from '@/components/FilterBar';
import { CollectionDrawer } from '@/components/CollectionDrawer';
import { useVibraCollections } from '@/hooks/use-vibra-collections';
import { useActiveItinerary } from '@/hooks/use-active-itinerary';
import { ItineraryTimeline } from '@/components/ItineraryTimeline';
import { getFilteredByTime } from '@/lib/utils/time-logic';
import { MapPin, Search } from 'lucide-react';
import Map, { Marker, Popup, NavigationControl } from 'react-map-gl/maplibre';
import type { MarkerEvent, ViewState, ViewStateChangeEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

// Shadcn-style Skeleton (kept inline to satisfy the "5 core files" constraint)
function Skeleton({ className }: { className: string }) {
    return <div className={`animate-pulse rounded-md bg-gray-200 ${className}`} />;
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Restaurant[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
        const [conciergeLoading, setConciergeLoading] = useState(false);
        const [conciergeWarning, setConciergeWarning] = useState<string | null>(null);
    const [hiddenGemOnly, setHiddenGemOnly] = useState(false);
    const [reliabilityOnly, setReliabilityOnly] = useState(false);
    const [bufferMinutes, setBufferMinutes] = useState(120);
    const [drawerOpen, setDrawerOpen] = useState(false);

    const collections = useVibraCollections();
        const activeItinerary = useActiveItinerary();
    const [viewState, setViewState] = useState<ViewState>({
      longitude: -0.1276, // Default London
      latitude: 51.5072,
          zoom: 12,
          bearing: 0,
          pitch: 0,
          padding: { top: 0, bottom: 0, left: 0, right: 0 }
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSelectedPlace(null);
    setError(null);
    
    // Server Action Call
    const res = await searchRestaurants(query);
    
        if (res.success) {
            setResults(res.data);
            if (res.data.length > 0) {
                // Auto fly to first result
                const first = res.data[0];
                if (first) {
                    setViewState((prev) => ({
                        ...prev,
                        latitude: first.location.latitude,
                        longitude: first.location.longitude,
                        zoom: 13,
                    }));
                }
            }
        } else {
            setResults([]);
            setError(res.error || 'No spots found—try a different vibe');
        }
    setLoading(false);
  };

    const handleGenerateItinerary = async () => {
        const trimmed = query.trim();
        if (!trimmed) return;

        setConciergeLoading(true);
        setConciergeWarning(null);
        setError(null);

        const res = await generateItinerary(trimmed);
        if (res.success) {
            activeItinerary.setActiveItinerary(res.data);
            setConciergeWarning(res.warning ?? null);

            // Nudge the map to the first stop for a satisfying “jump”.
            const first = res.data.stops[0]?.place;
            if (first) {
                setViewState((prev) => ({
                    ...prev,
                    latitude: first.location.latitude,
                    longitude: first.location.longitude,
                    zoom: Math.max(prev.zoom, 14),
                }));
            }
        } else {
            setConciergeWarning(null);
            setError(res.error);
        }

        setConciergeLoading(false);
    };

    const filteredResults = useMemo(() => {
        let list: Restaurant[] = results;

        if (hiddenGemOnly) {
            list = list.filter((p) => isHiddenGem(p));
        }

        if (reliabilityOnly) {
            // Only keep places proven to stay open long enough.
            list = getFilteredByTime(list, bufferMinutes);
        }

        return list;
    }, [results, hiddenGemOnly, reliabilityOnly, bufferMinutes]);

  const mapMarkers = useMemo(
    () =>
            filteredResults
        .filter(
                    (p: Restaurant) =>
            typeof p.location?.latitude === 'number' &&
            typeof p.location?.longitude === 'number'
        )
                .map((p: Restaurant) => ({
          id: p.id,
          latitude: p.location.latitude,
          longitude: p.location.longitude,
          ratingLabel:
            typeof p.rating === 'number' ? p.rating.toFixed(1) : '—',
          place: p,
        })),
        [filteredResults]
  );

  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-gray-50 text-slate-900 lg:flex-row">
      
      {/* LEFT PANEL: Internal Scroll */}
      <div className="flex w-full flex-col bg-gray-50 lg:w-[40%] lg:border-r-2 lg:border-black">
        
        {/* Header / Search */}
        <div className="z-10 bg-gray-50 p-6">
            <h1 className="mb-2 font-['Outfit'] text-3xl font-extrabold tracking-tight text-gray-900">
                Vibe<span className="text-blue-500">Finder</span>.
            </h1>
            <p className="mb-6 text-sm font-medium text-gray-500">
                Discover restaurants by occasion, atmosphere, and hidden potential.
            </p>

            <form onSubmit={handleSearch} className="relative">
                <input
                    type="text"
                    value={query}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                    placeholder="Search 'Spicy food in Tokyo'..."
                    className="w-full rounded-md bg-gray-100 p-4 pr-12 text-lg font-bold text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-blue-500 border-2 border-black"
                />
                <button 
                  type="submit" 
                  disabled={loading}
                                    aria-label="Search restaurants"
                  className="absolute right-2 top-2 rounded-md bg-blue-500 p-2 text-white transition-transform hover:scale-105 hover:bg-blue-600 disabled:opacity-50 border-2 border-black"
                >
                  <Search className="h-5 w-5" />
                </button>
            </form>

                        <div className="mt-4 flex items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(true)}
                                className="rounded-md border-2 border-black bg-white px-3 py-2 text-xs font-extrabold uppercase tracking-wider transition-transform duration-200 hover:scale-[1.02]"
                            >
                                My Collections ({collections.savedList.length})
                            </button>

                                                        <button
                                                            type="button"
                                                            onClick={handleGenerateItinerary}
                                                            disabled={conciergeLoading || !query.trim()}
                                                            className="rounded-md border-2 border-black bg-black px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition-transform duration-200 hover:scale-[1.02] disabled:opacity-50"
                                                            aria-label="Generate an itinerary"
                                                        >
                                                            {conciergeLoading ? 'Planning…' : 'Concierge'}
                                                        </button>
                        </div>

                                                {activeItinerary.error ? (
                                                    <div className="mt-3 text-xs font-medium text-gray-600">{activeItinerary.error}</div>
                                                ) : null}

                                                {conciergeWarning ? (
                                                    <div className="mt-3 text-xs font-extrabold uppercase tracking-wider text-gray-600">
                                                        Note: {conciergeWarning}
                                                    </div>
                                                ) : null}
        </div>

                {/* SCROLL AREA: Timeline + Filters + Results */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                    {activeItinerary.active ? (
                        <div className="mt-4">
                            <ItineraryTimeline
                                itinerary={activeItinerary.active}
                                onClear={() => {
                                    activeItinerary.clearActiveItinerary();
                                    setConciergeWarning(null);
                                }}
                            />
                        </div>
                    ) : null}

                    <div className="mt-4">
                        <FilterBar
                            hiddenGemOnly={hiddenGemOnly}
                            onHiddenGemOnlyChange={setHiddenGemOnly}
                            reliabilityOnly={reliabilityOnly}
                            onReliabilityOnlyChange={setReliabilityOnly}
                            bufferMinutes={bufferMinutes}
                            onBufferMinutesChange={setBufferMinutes}
                            resultCount={filteredResults.length}
                        />
                    </div>

                    <div className="mt-6 space-y-6">
                {loading ? (
                    // Skeletons
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="flex flex-col gap-4 rounded-lg bg-white p-6 border-2 border-black">
                            <Skeleton className="h-48 w-full" />
                            <div className="space-y-2">
                                <Skeleton className="h-6 w-3/4" />
                                <Skeleton className="h-4 w-1/2" />
                            </div>
                        </div>
                    ))
                ) : filteredResults.length === 0 ? (
                    // Empty State
                    <div className="flex h-64 flex-col items-center justify-center text-center text-gray-400">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-200 border-2 border-black">
                            <MapPin className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-extrabold text-gray-900">No spots found—try a different vibe</h3>
                        <p className="text-sm font-medium">Try a different query or relax filters.</p>
                        {error ? (
                          <p className="mt-2 text-xs font-medium text-gray-500">{error}</p>
                        ) : null}
                    </div>
                ) : (
                    // List
                    filteredResults.map((place) => (
                        <RestaurantCard 
                            key={place.id} 
                            restaurant={place} 
                            onClick={() => {
                                setSelectedPlace(place);
                                setViewState((prev) => ({
                                  ...prev,
                                  latitude: place.location.latitude,
                                  longitude: place.location.longitude,
                                  zoom: 15,
                                }));
                            }}
                            saved={collections.isSaved(place.id)}
                            onToggleSave={() => collections.toggleSave(place)}
                            highlightHiddenGem={hiddenGemOnly}
                        />
                    ))
                )}
                    </div>
        </div>
      </div>

            <CollectionDrawer
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                storageOk={collections.storageOk}
                onClear={collections.clearMain}
                error={collections.error}
                savedList={collections.savedList}
                onCopyShare={collections.copyShareText}
            />

      {/* RIGHT PANEL: Map (Sticky/Fixed) */}
      <div className="relative bg-gray-200 lg:w-[60%] lg:sticky lg:top-0 lg:h-dvh">
         <Map
            {...viewState}
                onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
            mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
            style={{ width: '100%', height: '100%' }}
         >
            <NavigationControl position="top-right" />

            {mapMarkers.map((m) => (
                <Marker
                    key={m.id}
                    latitude={m.latitude}
                    longitude={m.longitude}
                    anchor="bottom"
                    onClick={(e: MarkerEvent<MouseEvent>) => {
                        e.originalEvent.stopPropagation();
                        setSelectedPlace(m.place);
                    }}
                >
                    <div className="group relative flex flex-col items-center">
                         <div className={`
                            flex h-9 w-9 items-center justify-center rounded-full border-2 border-black transition-transform hover:scale-110
                            ${selectedPlace?.id === m.id ? 'bg-blue-600 scale-125 z-10' : 'bg-white'}
                         `}>
                             <span className={`text-xs font-extrabold ${selectedPlace?.id === m.id ? 'text-white' : 'text-gray-900'}`}>{m.ratingLabel}</span>
                         </div>
                         <div className="h-2 w-0.5 bg-gray-400/50" />
                    </div>
                </Marker>
            ))}

            {selectedPlace && (
                <Popup
                    latitude={selectedPlace.location.latitude}
                    longitude={selectedPlace.location.longitude}
                    anchor="top"
                    closeButton={false}
                    closeOnClick={true}
                    onClose={() => setSelectedPlace(null)}
                    offset={10}
                    className="z-20"
                >
                    <div className="p-2 min-w-[200px]">
                        <h3 className="font-bold text-gray-900">{selectedPlace.displayName.text}</h3>
                        <p className="text-xs text-gray-500">{selectedPlace.formattedAddress}</p>
                        <div className="mt-2 flex gap-1">
                             {selectedPlace.vibeTags.slice(0,2).map((v) => (
                                 <span key={v} className="rounded bg-gray-100 px-1 py-0.5 text-[10px] uppercase font-bold text-gray-600">{v}</span>
                             ))}
                        </div>
                    </div>
                </Popup>
            )}

         </Map>
         
         {/* Map Overlay Gradient - Design System Polish */}
         <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-gray-50/20 to-transparent lg:from-gray-50/50" />
      </div>

            <CollectionDrawer
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                storageOk={collections.storageOk}
                error={collections.error}
                savedList={collections.savedList}
                onClear={collections.clearMain}
                onCopyShare={collections.copyShareText}
            />

    </main>
  );
}
