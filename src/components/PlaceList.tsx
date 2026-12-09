"use client";

import { useEffect, useRef } from "react";
import { formatDistance } from "@/lib/format";
import type { Place } from "@/lib/types";

type Props = {
  places: Place[];
  total: number;
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export default function PlaceList({ places, total, loading, error, selectedId, onSelect }: Props) {
  const itemRefs = useRef(new Map<string, HTMLLIElement>());

  // 지도에서 마커를 누르면 목록의 해당 항목이 보이도록 스크롤
  useEffect(() => {
    if (!selectedId) return;
    itemRefs.current.get(selectedId)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
    return (
      <p className="p-6 text-center text-sm text-neutral-500">
        조건에 맞는 음식점이 없어요. 반경을 넓히거나 다른 카테고리를 골라보세요.
      </p>
    );
  }

  return (
    <>
      <p className="px-4 pt-3 pb-1 text-xs text-neutral-500">
        가까운 순 {places.length}곳
        {total > places.length && ` (반경 안 전체 ${total}곳)`}
      </p>
      <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
        {places.map((place) => {
          const selected = place.id === selectedId;
          return (
            <li
              key={place.id}
              ref={(el) => {
                if (el) itemRefs.current.set(place.id, el);
                else itemRefs.current.delete(place.id);
              }}
            >
              <button
                type="button"
                onClick={() => onSelect(place.id)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                  selected
                    ? "bg-amber-50 dark:bg-amber-950/40"
                    : "hover:bg-neutral-50 dark:hover:bg-neutral-900"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate font-semibold">{place.name}</span>
                    <span className="shrink-0 text-xs text-neutral-500">{place.category}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-neutral-500">{place.address}</p>
                  {selected && (
                    <a
                      href={place.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2 inline-block text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      카카오맵에서 보기 →
                    </a>
                  )}
                </div>
                <span className="shrink-0 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {formatDistance(place.distance)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
