"use client";

import { CATEGORIES, RADIUS_OPTIONS, type Category } from "@/lib/filters";
import { formatDistance } from "@/lib/format";

type Props = {
  radius: number;
  onRadiusChange: (radius: number) => void;
  category: Category | null;
  onCategoryChange: (category: Category | null) => void;
  /** 취향 데이터(방문·★)가 있을 때만 넘긴다 */
  taste?: {
    mode: TasteMode;
    onChange: (mode: TasteMode) => void;
    note?: string | null;
  };
};

export type TasteMode = "off" | "weighted" | "focus";

const TASTE_MODES: { value: TasteMode; label: string; title: string }[] = [
  { value: "off", label: "기본", title: "목록에서 뽑되, 블로그 리뷰가 많은 곳이 조금 더 잘 나와요" },
  {
    value: "weighted",
    label: "❤️ 취향 반영",
    title: "방문·★가 많은 카테고리·음식점이 더 잘 뽑혀요",
  },
  {
    value: "focus",
    label: "🔥 취향 위주",
    title: "방문했거나 ★ 저장한 음식점·카테고리에서만 뽑아요",
  },
];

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
      </div>

      {/* 추천 방식 */}
      {taste && (
        <div className="px-4">
          <div role="radiogroup" aria-label="추천 방식" className="flex items-center gap-2">
            <span className="shrink-0 text-xs text-neutral-500">추천</span>
            {TASTE_MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={taste.mode === m.value}
                title={m.title}
                onClick={() => taste.onChange(m.value)}
                className={
                  taste.mode === m.value && m.value !== "off"
                    ? "shrink-0 rounded-full border border-amber-500 bg-amber-500 px-3 py-1.5 text-sm text-white"
                    : chip(taste.mode === m.value)
                }
              >
                {m.label}
              </button>
            ))}
          </div>
          {taste.note && (
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">{taste.note}</p>
          )}
        </div>
      )}
    </div>
  );
}
