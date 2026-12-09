"use client";

import { useRef, useState } from "react";
import DestinationSearch from "@/components/DestinationSearch";
import FilterBar, { type TasteMode } from "@/components/FilterBar";
import KakaoMap from "@/components/KakaoMap";
import PlaceList from "@/components/PlaceList";
import RandomPicker from "@/components/RandomPicker";
import { useCurrentLocation, type LocationStatus } from "@/hooks/useCurrentLocation";
import { useParkingFocus } from "@/hooks/useNearbyParking";
import { usePlaces, type AreaSearch } from "@/hooks/usePlaces";
import { useReviewCounts } from "@/hooks/useReviewCounts";
import { useTaste } from "@/hooks/useTaste";
import { DEFAULT_LOCATION } from "@/lib/constants";
import type { Category } from "@/lib/filters";
import { joinReasons, matchesTaste, tasteReason, tasteWeight } from "@/lib/recommend";
import type { LatLng, Place, Rect } from "@/lib/types";

const STATUS_TEXT: Record<LocationStatus, string | null> = {
  loading: "내 위치를 확인하는 중…",
  success: null,
  denied: "위치 권한이 없어 구로디지털단지역 기준으로 보여드려요.",
  unavailable: "위치를 가져오지 못해 구로디지털단지역 기준으로 보여드려요.",
};

export default function HomeView() {
  const [center, setCenter] = useState<LatLng>(DEFAULT_LOCATION);
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
  // 지도에서 누른 위치: pending은 확정 전(📌+버튼), picked는 검색 기준으로 정한 위치
  const [pendingPoint, setPendingPoint] = useState<LatLng | null>(null);
  const [pickedPoint, setPickedPoint] = useState<LatLng | null>(null);

  // 검색 기준: 지도에서 고른 위치 또는 도착지(둘 중 하나만 있음) > 내 위치 > (위치 확인이 끝났는데 없으면) 기본 위치
  const origin =
    pickedPoint ?? destination ?? location ?? (status === "loading" ? null : DEFAULT_LOCATION);

  // 검색 범위 = 지도 화면 (spec 10-11)
  // viewRect: 지금 보이는 화면, search: 마지막으로 검색한 화면 + 그때의 기준 위치
  const [viewRect, setViewRect] = useState<Rect | null>(null);
  const [search, setSearch] = useState<AreaSearch | null>(null);
  const [showResearch, setShowResearch] = useState(false);
  // 위치를 못 받은 경우(기본 위치)는 지도가 움직이지 않으므로 처음 화면으로 검색
  const activeSearch =
    search ?? (origin && viewRect && status !== "success" ? { rect: viewRect, origin } : null);
  const { places, total, truncated, loading, error } = usePlaces(activeSearch, category);

  const handleViewChange = ({
    rect,
    reason,
  }: {
    rect: Rect;
    reason: "center" | "user" | "app";
  }) => {
    if (reason === "center" && origin) {
      // 내 위치·도착지·📌로 이동 → 그 화면 자동 검색
      setSearch({ rect, origin });
      setShowResearch(false);
      listRef.current?.scrollTo({ top: 0 });
    } else if (reason === "user") {
      // 손으로 움직임 → 지금 결과는 그대로 두고 "다시 검색" 버튼
      if (!search && activeSearch) setSearch(activeSearch);
      setShowResearch(true);
    }
    setViewRect(rect);
  };

  const researchHere = () => {
    if (!viewRect || !origin) return;
    setSearch({ rect: viewRect, origin });
    setShowResearch(false);
    resetSelection();
  };

  // 랜덤 후보: 취향 위주면 취향에 맞는 곳만 (없으면 전체)
  const tasteMatched = mode === "focus" ? places.filter((p) => matchesTaste(p, taste)) : places;
  const focusFallback =
    mode === "focus" && !loading && places.length > 0 && tasteMatched.length === 0;
  const pickPool = focusFallback ? places : tasteMatched;
  // 블로그 리뷰 수 백분위 점수 (리뷰 수를 아는 가게끼리, 조회는 목록에서)
  const { ranks: reviewRanks } = useReviewCounts(places, { request: false });

  // 필터를 바꾸면 이전 선택은 해제하고 목록을 맨 위로
  const resetSelection = () => {
    setSelectedId(null);
    listRef.current?.scrollTo({ top: 0 });
  };
  const changeCategory = (c: Category | null) => {
    setCategory(c);
    resetSelection();
  };

  const chooseDestination = (place: Place | null) => {
    setDestination(place);
    setPickedPoint(null);
    setPendingPoint(null);
    setCenter(place ? { lat: place.lat, lng: place.lng } : { ...(location ?? DEFAULT_LOCATION) });
    resetSelection();
  };

  // 📌 "이 근처 맛집 찾기": 누른 위치를 검색 기준으로 (도착지는 해제)
  const confirmPoint = () => {
    if (!pendingPoint) return;
    setPickedPoint(pendingPoint);
    setDestination(null);
    setPendingPoint(null);
    setCenter(pendingPoint);
    resetSelection();
  };

  const clearPickedPoint = () => {
    setPickedPoint(null);
    setCenter({ ...(location ?? DEFAULT_LOCATION) });
    resetSelection();
  };

  // 📍: 지도 위치·도착지를 해제하고 내 위치 기준으로
  const goToMyLocation = () => {
    if (pickedPoint || destination) {
      setPickedPoint(null);
      setDestination(null);
      setPendingPoint(null);
      resetSelection();
    }
    if (location)
      setCenter({ ...location }); // 새 객체 → 지도를 다시 이동
    else request();
  };

  const selectPlace = (id: string | null) => {
    setSelectedId(id);
    if (id) setPendingPoint(null);
  };

  // 도착지·지도 위치 기준으로 보고 있을 때는 내 위치 안내를 숨긴다
  const statusText = destination || pickedPoint ? null : STATUS_TEXT[status];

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
          onSelect={selectPlace}
          parkingSpots={parkingSpots}
          onViewChange={handleViewChange}
          level="auto"
          destination={destination}
          onMapClick={setPendingPoint}
          pendingPoint={pendingPoint}
          onConfirmPoint={confirmPoint}
          onCancelPoint={() => setPendingPoint(null)}
          pickedPoint={pickedPoint}
          className="h-full"
        />

        <div className="absolute inset-x-0 top-3 z-30 space-y-2 px-3">
          <DestinationSearch
            origin={location}
            destination={destination}
            onSelect={chooseDestination}
            onClear={() => chooseDestination(null)}
          />
          {pickedPoint && (
            <div className="flex justify-center">
              <p className="flex items-center gap-1 rounded-full bg-white/95 py-1 pr-1 pl-3 text-sm text-neutral-700 shadow dark:bg-neutral-900/95 dark:text-neutral-200">
                📌 <b>지도에서 고른 위치</b> 근처
                <button
                  type="button"
                  onClick={clearPickedPoint}
                  aria-label="지도에서 고른 위치 해제"
                  className="rounded-full px-2 py-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                >
                  ✕
                </button>
              </p>
            </div>
          )}
        </div>

        {showResearch && (
          <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-4">
            <button
              type="button"
              onClick={researchHere}
              className="pointer-events-auto rounded-full bg-white px-4 py-2 text-sm font-bold text-blue-600 shadow-lg active:scale-95 dark:bg-neutral-900 dark:text-blue-400"
            >
              🔄 이 지역에서 다시 검색
            </button>
          </div>
        )}

        {!showResearch && !statusText && !pickedPoint && !pendingPoint && !destination && (
          <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4">
            <p className="rounded-full bg-white/85 px-3 py-1 text-xs text-neutral-600 shadow-sm dark:bg-neutral-900/85 dark:text-neutral-300">
              지도를 누르면 그 근처 맛집을 찾을 수 있어요
            </p>
          </div>
        )}

        {!showResearch && statusText && (
          <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4">
            <p className="max-w-full rounded-2xl bg-white/95 px-4 py-2 text-center text-sm text-neutral-700 shadow dark:bg-neutral-900/95 dark:text-neutral-200">
              {statusText}
            </p>
          </div>
        )}

        <RandomPicker
          places={pickPool}
          disabled={loading}
          onPick={selectPlace}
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
            summary={
              truncated
                ? `이 화면엔 ${total.toLocaleString("ko-KR")}곳이 있어 가까운 ${places.length}곳만 보여요. 지도를 확대하고 다시 검색하면 전부 볼 수 있어요.`
                : `이 화면 ${places.length}곳 · 가까운 순`
            }
            loading={loading || activeSearch === null}
            error={error}
            selectedId={selectedId}
            onSelect={selectPlace}
          />
        </div>
      </section>
    </div>
  );
}
