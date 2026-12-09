"use client";

import { useState } from "react";
import { usePlaceSearch } from "@/hooks/usePlaceSearch";
import { formatDistance } from "@/lib/format";
import type { LatLng, Place } from "@/lib/types";

type Props = {
  /** 거리 표시 기준 (내 위치) */
  origin?: LatLng | null;
  destination: Place | null;
  onSelect: (place: Place) => void;
  onClear: () => void;
};

/** 지도 위 도착지 검색창. 고른 곳을 기준으로 주변 음식점을 찾는다 */
export default function DestinationSearch({ origin, destination, onSelect, onClear }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { places, loading, error } = usePlaceSearch(open ? query : "", { origin });

  if (destination) {
    return (
      <div className="flex justify-center">
        <div className="flex max-w-full items-center gap-1 rounded-full bg-neutral-900 py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg dark:bg-white dark:text-neutral-900">
          <span className="truncate">
            🏁 <b>{destination.name}</b> 근처
          </span>
          <button
            type="button"
            onClick={() => {
              onClear();
              setQuery("");
            }}
            aria-label="도착지 해제하고 내 위치 기준으로"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-white/15 dark:hover:bg-black/10"
          >
            ✕
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-md">
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter" && places[0]) {
            onSelect(places[0]);
            setOpen(false);
          }
        }}
        placeholder="🏁 도착지 검색 (예: 강남역, 코엑스)"
        aria-label="도착지 검색"
        className="w-full rounded-full border border-neutral-200 bg-white/95 px-4 py-2.5 text-sm shadow-lg outline-none focus:border-amber-500 dark:border-neutral-700 dark:bg-neutral-900/95"
      />

      {open && query.trim() && (
        <div className="absolute inset-x-0 top-full mt-1 max-h-64 overflow-y-auto rounded-xl bg-white shadow-xl dark:bg-neutral-900">
          {loading && <p className="p-3 text-sm text-neutral-500">검색 중…</p>}
          {error && <p className="p-3 text-sm text-red-600">{error}</p>}
          {!loading && !error && places.length === 0 && (
            <p className="p-3 text-sm text-neutral-500">검색 결과가 없어요.</p>
          )}
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {places.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(p);
                    setOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-sm font-medium">{p.name}</span>
                    <span className="shrink-0 text-xs text-neutral-500">{p.category}</span>
                    {p.distance !== undefined && (
                      <span className="ml-auto shrink-0 text-xs text-neutral-500">{formatDistance(p.distance)}</span>
                    )}
                  </div>
                  <p className="truncate text-xs text-neutral-500">{p.address}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
