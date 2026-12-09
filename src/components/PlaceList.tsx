"use client";

import { useEffect, useRef } from "react";
import PlaceDetail from "@/components/PlaceDetail";
import PlaceThumb from "@/components/PlaceThumb";
import SaveButton from "@/components/SaveButton";
import { useInView } from "@/hooks/useInView";
import { useParkingStatus } from "@/hooks/useParkingStatus";
import { useReviewCounts } from "@/hooks/useReviewCounts";
import { useVisits } from "@/hooks/useVisits";
import { formatDistance } from "@/lib/format";
import type { Place } from "@/lib/types";

type Props = {
  places: Place[];
  loading?: boolean;
  error?: string | null;
  selectedId: string | null;
  /** 선택한 항목을 다시 누르면 null (접기) */
  onSelect: (id: string | null) => void;
  /** 목록 위 요약 문구 */
  summary?: string;
  /** 결과가 없을 때 보여줄 내용 */
  empty?: React.ReactNode;
};

/**
 * 이름 옆 P 아이콘. 화면에 보일 때 자동 확인을 요청한다.
 * 주차 가능(직접 표시) → 파란 P, 같은 건물 주차장 → 테두리 P
 */
function ParkingMark({ place }: { place: Place }) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const parking = useParkingStatus(place, inView);
  const base =
    "flex h-5 w-5 shrink-0 items-center justify-center self-center rounded text-xs font-black";
  if (parking.kind === "yes") {
    return (
      <span
        ref={ref}
        role="img"
        aria-label="주차가능"
        title="주차가능"
        className={`${base} bg-blue-600 text-white`}
      >
        P
      </span>
    );
  }
  if (parking.kind === "building") {
    return (
      <span
        ref={ref}
        role="img"
        aria-label="건물 주차장"
        title={`건물 주차장 (추정)${parking.lot ? ` · ${parking.lot.name}` : ""}`}
        className={`${base} border-[1.5px] border-blue-500 text-blue-600 dark:text-blue-400`}
      >
        P
      </span>
    );
  }
  // 아이콘이 없을 때도 화면 진입을 알 수 있게 빈 표식
  return <span ref={ref} aria-hidden className="w-0 self-center" />;
}

export default function PlaceList({
  places,
  loading = false,
  error = null,
  selectedId,
  onSelect,
  summary,
  empty = "조건에 맞는 음식점이 없어요. 반경을 넓히거나 다른 카테고리를 골라보세요.",
}: Props) {
  const itemRefs = useRef(new Map<string, HTMLLIElement>());
  const { stats } = useVisits();
  const { countOf } = useReviewCounts(places);

  // 상세를 접고, 그 가게가 목록에서 보이는 위치로
  const goBack = (id: string) => {
    onSelect(null);
    requestAnimationFrame(() => itemRefs.current.get(id)?.scrollIntoView({ block: "nearest" }));
  };

  // 지도에서 마커를 누르면 목록의 해당 항목이 보이도록 스크롤
  useEffect(() => {
    if (!selectedId) return;
    itemRefs.current.get(selectedId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedId]);

  if (loading) {
    return (
      <ul className="divide-y divide-neutral-100 dark:divide-neutral-800" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="animate-pulse space-y-2 px-4 py-3">
            <div className="h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-3 w-3/4 rounded bg-neutral-100 dark:bg-neutral-900" />
          </li>
        ))}
      </ul>
    );
  }

  if (error) {
    return <p className="p-6 text-center text-sm text-red-600">{error}</p>;
  }

  if (places.length === 0) {
    return <div className="p-6 text-center text-sm text-neutral-500">{empty}</div>;
  }

  return (
    <>
      {summary && <p className="px-4 pt-3 pb-1 text-xs text-neutral-500">{summary}</p>}
      <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
        {places.map((place) => {
          const selected = place.id === selectedId;
          const visits = stats.placeCount.get(place.id) ?? 0;
          const reviews = countOf(place.id);
          return (
            <li
              key={place.id}
              ref={(el) => {
                if (el) itemRefs.current.set(place.id, el);
                else itemRefs.current.delete(place.id);
              }}
              className={`scroll-mt-2 transition-colors ${
                selected
                  ? "bg-amber-50/60 dark:bg-amber-950/20"
                  : "hover:bg-neutral-50 dark:hover:bg-neutral-900"
              }`}
            >
              {selected && (
                <div className="sticky top-0 z-10 border-b border-neutral-200 bg-white/95 px-2 py-1.5 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95">
                  <button
                    type="button"
                    onClick={() => goBack(place.id)}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <span aria-hidden>←</span> 목록으로
                  </button>
                </div>
              )}
              <div className="flex items-start">
                <button
                  type="button"
                  onClick={() => onSelect(selected ? null : place.id)}
                  aria-expanded={selected}
                  className="flex min-w-0 flex-1 items-start gap-3 py-3 pl-4 text-left"
                >
                  <PlaceThumb place={place} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate font-semibold">{place.name}</span>
                      <ParkingMark place={place} />
                      <span className="shrink-0 text-xs text-neutral-500">{place.category}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-neutral-500">{place.address}</p>
                    {(visits > 0 || !!reviews) && (
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        {visits > 0 && (
                          <span className="rounded bg-amber-100 px-1.5 font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                            방문 {visits}회
                          </span>
                        )}
                        {!!reviews && (
                          <span
                            className="text-neutral-500"
                            title="다음 블로그 검색 결과 수 (추정)"
                          >
                            블로그 리뷰 {reviews.toLocaleString("ko-KR")}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {place.distance !== undefined && (
                    <span className="shrink-0 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                      {formatDistance(place.distance)}
                    </span>
                  )}
                </button>
                <SaveButton place={place} className="mt-2 mr-2" />
              </div>
              {selected && <PlaceDetail place={place} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
