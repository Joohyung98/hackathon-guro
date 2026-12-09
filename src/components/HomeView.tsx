"use client";

import { useState } from "react";
import KakaoMap from "@/components/KakaoMap";
import PlaceList from "@/components/PlaceList";
import { useCurrentLocation, type LocationStatus } from "@/hooks/useCurrentLocation";
import { usePlaces } from "@/hooks/usePlaces";
import { DEFAULT_LOCATION } from "@/lib/constants";
import type { LatLng } from "@/lib/types";

const STATUS_TEXT: Record<LocationStatus, string | null> = {
  loading: "내 위치를 확인하는 중…",
  success: null,
  denied: "위치 권한이 없어 구로디지털단지역 기준으로 보여드려요.",
  unavailable: "위치를 가져오지 못해 구로디지털단지역 기준으로 보여드려요.",
};

const RADIUS = 500;

export default function HomeView() {
  const [center, setCenter] = useState<LatLng>(DEFAULT_LOCATION);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 위치를 받으면 지도를 내 위치로 이동
  const { location, status, request } = useCurrentLocation({ onLocate: setCenter });

  // 검색 기준: 내 위치. 위치 확인이 끝났는데 없으면 기본 위치
  const origin = location ?? (status === "loading" ? null : DEFAULT_LOCATION);
  const { places, total, loading, error } = usePlaces(origin, RADIUS);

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
          className="h-full"
        />

        {statusText && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
            <p className="max-w-full rounded-2xl bg-white/95 px-4 py-2 text-center text-sm text-neutral-700 shadow dark:bg-neutral-900/95 dark:text-neutral-200">
              {statusText}
            </p>
          </div>
        )}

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
        className="min-h-0 flex-1 overflow-y-auto border-t border-neutral-200 md:w-96 md:flex-none md:border-t-0 md:border-l dark:border-neutral-800"
      >
        <PlaceList
          places={places}
          total={total}
          loading={loading || origin === null}
          error={error}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </section>
    </div>
  );
}
