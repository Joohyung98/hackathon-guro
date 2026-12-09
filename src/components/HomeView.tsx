"use client";

import { useRef, useState } from "react";
import FilterBar from "@/components/FilterBar";
import KakaoMap from "@/components/KakaoMap";
import PlaceList from "@/components/PlaceList";
import RandomPicker from "@/components/RandomPicker";
import { useCurrentLocation, type LocationStatus } from "@/hooks/useCurrentLocation";
import { usePlaces } from "@/hooks/usePlaces";
import { DEFAULT_LOCATION } from "@/lib/constants";
import { DEFAULT_RADIUS, type Category } from "@/lib/filters";
import type { LatLng } from "@/lib/types";

const STATUS_TEXT: Record<LocationStatus, string | null> = {
  loading: "내 위치를 확인하는 중…",
  success: null,
  denied: "위치 권한이 없어 구로디지털단지역 기준으로 보여드려요.",
  unavailable: "위치를 가져오지 못해 구로디지털단지역 기준으로 보여드려요.",
};

export default function HomeView() {
  const [center, setCenter] = useState<LatLng>(DEFAULT_LOCATION);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [radius, setRadius] = useState<number>(DEFAULT_RADIUS);
  const [category, setCategory] = useState<Category | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // 위치를 받으면 지도를 내 위치로 이동
  const { location, status, request } = useCurrentLocation({ onLocate: setCenter });

  // 검색 기준: 내 위치. 위치 확인이 끝났는데 없으면 기본 위치
  const origin = location ?? (status === "loading" ? null : DEFAULT_LOCATION);
  const { places, total, loading, error } = usePlaces(origin, radius, category);

  // 필터를 바꾸면 이전 선택은 해제하고 목록을 맨 위로
  const resetSelection = () => {
    setSelectedId(null);
    listRef.current?.scrollTo({ top: 0 });
  };
  const changeRadius = (r: number) => {
    setRadius(r);
    resetSelection();
  };
  const changeCategory = (c: Category | null) => {
    setCategory(c);
    resetSelection();
  };

  const goToMyLocation = () => {
    if (location) setCenter({ ...location }); // 새 객체 → 지도를 다시 이동
    else request();
  };

  const statusText = STATUS_TEXT[status];

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className="relative h-[50dvh] shrink-0 overflow-hidden md:h-auto md:flex-1">
        <KakaoMap
          center={center}
          myLocation={location}
          places={places}
          selectedId={selectedId}
          onSelect={setSelectedId}
          searchArea={origin ? { center: origin, radius } : null}
          className="h-full"
        />

        {statusText && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
            <p className="max-w-full rounded-2xl bg-white/95 px-4 py-2 text-center text-sm text-neutral-700 shadow dark:bg-neutral-900/95 dark:text-neutral-200">
              {statusText}
            </p>
          </div>
        )}

        <RandomPicker places={places} disabled={loading} onPick={setSelectedId} />

        <button
          type="button"
          onClick={goToMyLocation}
          aria-label="내 위치로 이동"
          className="absolute right-3 bottom-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-lg active:scale-95 dark:bg-neutral-800"
        >
          📍
        </button>
      </div>

      <section
        aria-label="주변 음식점 목록"
        className="flex min-h-0 flex-1 flex-col border-t border-neutral-200 md:w-96 md:flex-none md:border-t-0 md:border-l dark:border-neutral-800"
      >
        <FilterBar
          radius={radius}
          onRadiusChange={changeRadius}
          category={category}
          onCategoryChange={changeCategory}
        />
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto">
          <PlaceList
            places={places}
            summary={`가까운 순 ${places.length}곳${total > places.length ? ` (반경 안 전체 ${total}곳)` : ""}`}
            loading={loading || origin === null}
            error={error}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
      </section>
    </div>
  );
}
