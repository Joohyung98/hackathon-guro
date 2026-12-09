"use client";

import Link from "next/link";
import { useState } from "react";
import KakaoMap from "@/components/KakaoMap";
import PlaceList from "@/components/PlaceList";
import RandomPicker from "@/components/RandomPicker";
import { useFavorites } from "@/hooks/useFavorites";
import { useParkingFocus } from "@/hooks/useNearbyParking";
import { useReviewCounts } from "@/hooks/useReviewCounts";
import { DEFAULT_LOCATION } from "@/lib/constants";

export default function MyPlacesView() {
  const { saved } = useFavorites();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // 저장한 곳이 있으면 지도가 그 마커들에 맞춰지므로 중심은 처음 한 번만 쓰인다
  const [center] = useState(DEFAULT_LOCATION);

  // 주차 불가·모름 가게를 고르면 지도에 그 가게 + 근처 주차장만
  // 블로그 리뷰 수 백분위 점수 (저장 목록 기준)
  const { ranks: reviewRanks } = useReviewCounts(saved);
  const parkingSpots = useParkingFocus(saved, selectedId);

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className="relative h-[50dvh] shrink-0 overflow-hidden md:h-auto md:flex-1">
        <KakaoMap
          center={center}
          places={saved}
          fitToPlaces
          selectedId={selectedId}
          onSelect={setSelectedId}
          parkingSpots={parkingSpots}
          className="h-full"
        />
        {saved.length > 0 && (
          <RandomPicker
            places={saved}
            onPick={setSelectedId}
            label="🎲 내 맛집에서 뽑기"
            weightOf={(p) => 1 + (reviewRanks.get(p.id)?.score ?? 0)}
            reasonOf={(p) => reviewRanks.get(p.id)?.label ?? null}
          />
        )}
      </div>

      <section
        aria-label="내 맛집 목록"
        className="min-h-0 flex-1 overflow-y-auto border-t border-neutral-200 md:w-96 md:flex-none md:border-t-0 md:border-l dark:border-neutral-800"
      >
        <PlaceList
          places={saved}
          selectedId={selectedId}
          onSelect={setSelectedId}
          summary={`저장한 맛집 ${saved.length}곳 · 최근 저장한 순`}
          empty={
            <div className="space-y-3 py-6">
              <p className="text-3xl">☆</p>
              <p>
                아직 저장한 맛집이 없어요.
                <br />
                주변 목록에서 ☆를 눌러 저장해 보세요.
              </p>
              <Link
                href="/"
                className="inline-block rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
              >
                주변 맛집 보러 가기
              </Link>
            </div>
          }
        />
      </section>
    </div>
  );
}
