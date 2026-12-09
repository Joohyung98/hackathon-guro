"use client";

import { CATEGORIES, RADIUS_OPTIONS, type Category } from "@/lib/filters";
import { formatDistance } from "@/lib/format";

type Props = {
  radius: number;
  onRadiusChange: (radius: number) => void;
  category: Category | null;
  onCategoryChange: (category: Category | null) => void;
  /** 방문 기록이 있을 때만 넘긴다 */
  taste?: { enabled: boolean; onToggle: () => void };
};

const chip = (active: boolean) =>
  `shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors ${
    active
      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
      : "border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
  }`;

export default function FilterBar({
  radius,
  onRadiusChange,
  category,
  onCategoryChange,
  taste,
}: Props) {
  return (
    <div className="space-y-2 border-b border-neutral-200 py-3 dark:border-neutral-800">
      {/* 카테고리: 가로 스크롤 */}
      <div
        role="radiogroup"
        aria-label="카테고리"
        className="flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:flex-wrap md:overflow-visible"
      >
        {[null, ...CATEGORIES].map((c) => (
          <button
            key={c ?? "전체"}
            type="button"
            role="radio"
            aria-checked={category === c}
            onClick={() => onCategoryChange(c)}
            className={chip(category === c)}
          >
            {c ?? "전체"}
          </button>
        ))}
      </div>

      {/* 반경 */}
      <div role="radiogroup" aria-label="검색 반경" className="flex items-center gap-2 px-4">
        <span className="text-xs text-neutral-500">반경</span>
        {RADIUS_OPTIONS.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={radius === r}
            onClick={() => onRadiusChange(r)}
            className={chip(radius === r)}
          >
            {formatDistance(r)}
          </button>
        ))}
        {taste && (
          <button
            type="button"
            aria-pressed={taste.enabled}
            onClick={taste.onToggle}
            title="방문이 많은 카테고리·음식점이 랜덤 추천에서 더 잘 뽑혀요"
            className={`ml-auto shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors ${
              taste.enabled
                ? "border-amber-500 bg-amber-500 text-white"
                : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
            }`}
          >
            ❤️ 취향 반영
          </button>
        )}
      </div>
    </div>
  );
}
