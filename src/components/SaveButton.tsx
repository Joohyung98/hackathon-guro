"use client";

import { useFavorites } from "@/hooks/useFavorites";
import type { Place } from "@/lib/types";

type Props = {
  place: Place;
  className?: string;
};

/** ☆/★ 즐겨찾기 토글 버튼 */
export default function SaveButton({ place, className }: Props) {
  const { isSaved, toggle } = useFavorites();
  const saved = isSaved(place.id);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggle(place);
      }}
      aria-pressed={saved}
      aria-label={saved ? `${place.name} 저장 해제` : `${place.name} 저장`}
      title={saved ? "저장 해제" : "내 맛집에 저장"}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl transition active:scale-90 ${
        saved ? "text-amber-500" : "text-neutral-400 hover:text-amber-500"
      } ${className ?? ""}`}
    >
      {saved ? "★" : "☆"}
    </button>
  );
}
