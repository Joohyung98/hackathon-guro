"use client";

import { useState } from "react";
import KakaoMap from "@/components/KakaoMap";
import { useCurrentLocation, type LocationStatus } from "@/hooks/useCurrentLocation";
import { DEFAULT_LOCATION } from "@/lib/constants";
import type { LatLng } from "@/lib/types";

const STATUS_TEXT: Record<LocationStatus, string | null> = {
  loading: "내 위치를 확인하는 중…",
  success: null,
  denied: "위치 권한이 없어 구로디지털단지역 기준으로 보여드려요.",
  unavailable: "위치를 가져오지 못해 구로디지털단지역 기준으로 보여드려요.",
};

export default function HomeView() {
  const [center, setCenter] = useState<LatLng>(DEFAULT_LOCATION);
  // 위치를 받으면 지도를 내 위치로 이동
  const { location, status, request } = useCurrentLocation({ onLocate: setCenter });

  const goToMyLocation = () => {
    if (location) setCenter({ ...location }); // 새 객체 → 지도를 다시 이동
    else request();
  };

  const statusText = STATUS_TEXT[status];

  return (
    <div className="relative flex-1">
      <KakaoMap center={center} myLocation={location} className="h-full" />

      {statusText && (
        <div className="absolute inset-x-0 top-3 z-10 flex justify-center px-4">
          <p className="rounded-full bg-white/95 px-4 py-2 text-sm text-neutral-700 shadow dark:bg-neutral-900/95 dark:text-neutral-200">
            {statusText}
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={goToMyLocation}
        aria-label="내 위치로 이동"
        className="absolute right-3 bottom-6 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-lg active:scale-95 dark:bg-neutral-800"
      >
        📍
      </button>
    </div>
  );
}
