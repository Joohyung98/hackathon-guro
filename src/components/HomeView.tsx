"use client";

import { useRef, useState } from "react";
import DestinationSearch from "@/components/DestinationSearch";
import FilterBar, { type TasteMode } from "@/components/FilterBar";
import KakaoMap from "@/components/KakaoMap";
import PlaceList from "@/components/PlaceList";
import RandomPicker from "@/components/RandomPicker";
import { useCurrentLocation, type LocationStatus } from "@/hooks/useCurrentLocation";
import { useParkingFocus } from "@/hooks/useNearbyParking";
import { usePlaces } from "@/hooks/usePlaces";
import { useReviewCounts } from "@/hooks/useReviewCounts";
import { useTaste } from "@/hooks/useTaste";
import { DEFAULT_LOCATION } from "@/lib/constants";
import { DEFAULT_RADIUS, type Category } from "@/lib/filters";
import { joinReasons, matchesTaste, tasteReason, tasteWeight } from "@/lib/recommend";
import type { LatLng, Place } from "@/lib/types";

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
  const { taste, available: tasteAvailable } = useTaste();
  const [tasteMode, setTasteMode] = useState<TasteMode>("weighted");
  const mode: TasteMode = tasteAvailable ? tasteMode : "off";
  // 위치를 받으면 지도를 내 위치로 이동
  const { location, status, request } = useCurrentLocation({
    onLocate: setCenter,
  });

  const [destination, setDestination] = useState<Place | null>(null);

  // 검색 기준: 도착지 > 내 위치 > (위치 확인이 끝났는데 없으면) 기본 위치
  const origin = destination ?? location ?? (status === "loading" ? null : DEFAULT_LOCATION);
  const { places, total, loading, error } = usePlaces(origin, radius, category);

  // 랜덤 후보: 취향 위주면 취향에 맞는 곳만 (없으면 전체)
  const tasteMatched = mode === "focus" ? places.filter((p) => matchesTaste(p, taste)) : places;
  const focusFallback =
    mode === "focus" && !loading && places.length > 0 && tasteMatched.length === 0;
  const pickPool = focusFallback ? places : tasteMatched;
  // 블로그 리뷰 수 백분위 점수 (목록 전체 기준)
  const { ranks: reviewRanks } = useReviewCounts(places);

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

  const chooseDestination = (place: Place | null) => {
    setDestination(place);
    setCenter(place ? { lat: place.lat, lng: place.lng } : { ...(location ?? DEFAULT_LOCATION) });
    resetSelection();
  };

  const goToMyLocation = () => {
    if (location)
      setCenter({ ...location }); // 새 객체 → 지도를 다시 이동
    else request();
  };

  // 도착지 기준으로 보고 있을 때는 내 위치 안내를 숨긴다
  const statusText = destination ? null : STATUS_TEXT[status];

  // 주차 불가·모름 가게를 고르면 지도에 그 가게 + 근처 주차장만
  const parkingSpots = useParkingFocus(places, selectedId);

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className="relative h-[50dvh] shrink-0 overflow-hidden md:h-auto md:flex-1">
        <KakaoMap
          center={center}
          myLocation={location}
          places={places}
          selectedId={selectedId}
          onSelect={setSelectedId}
          parkingSpots={parkingSpots}
          searchArea={origin ? { center: origin, radius } : null}
          destination={destination}
          className="h-full"
        />

        <div className="absolute inset-x-0 top-3 z-30 space-y-2 px-3">
          <DestinationSearch
            origin={location}
            destination={destination}
            onSelect={chooseDestination}
            onClear={() => chooseDestination(null)}
          />
        </div>

        {statusText && (
          <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4">
            <p className="max-w-full rounded-2xl bg-white/95 px-4 py-2 text-center text-sm text-neutral-700 shadow dark:bg-neutral-900/95 dark:text-neutral-200">
              {statusText}
            </p>
          </div>
        )}

        <RandomPicker
          places={pickPool}
          disabled={loading}
          onPick={setSelectedId}
          weightOf={(p) =>
            (mode !== "off" ? tasteWeight(p, taste) : 1) + (reviewRanks.get(p.id)?.score ?? 0)
          }
          reasonOf={(p) =>
            joinReasons(mode !== "off" ? tasteReason(p, taste) : null, reviewRanks.get(p.id)?.label)
          }
        />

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
          taste={
            tasteAvailable
              ? {
                  mode,
                  onChange: setTasteMode,
                  note: focusFallback
                    ? "이 목록엔 취향에 맞는 곳이 없어 전체에서 뽑아요."
                    : mode === "focus" && !loading
                      ? `취향에 맞는 ${tasteMatched.length}곳에서 뽑아요.`
                      : null,
                }
              : undefined
          }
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
