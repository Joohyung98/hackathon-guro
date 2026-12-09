"use client";

import { useMemo, useState } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { usePlaceSearch } from "@/hooks/usePlaceSearch";
import { useVisits } from "@/hooks/useVisits";
import type { Place, VisitPlace } from "@/lib/types";

type Props = {
  onPick: (place: Place | VisitPlace) => void;
  onClose: () => void;
};

/** 방문 기록 추가: 음식점 검색 또는 내 맛집·최근 방문에서 선택 */
export default function VisitAdder({ onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const { places, loading, error } = usePlaceSearch(query, { foodOnly: true });
  const { saved } = useFavorites();
  const { visits } = useVisits();

  // 검색어가 없을 때 보여줄 빠른 선택: 최근 방문 + 내 맛집 (중복 제거)
  const quick = useMemo(() => {
    const seen = new Set<string>();
    const recent = [...visits].sort((a, b) => b.date.localeCompare(a.date)).map((v) => v.place);
    return [...recent, ...saved].filter((p) => !seen.has(p.id) && seen.add(p.id)).slice(0, 12);
  }, [visits, saved]);

  const list: (Place | VisitPlace)[] = query.trim() ? places : quick;

  return (
    <div className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
      <div className="flex gap-2">
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="음식점 이름 검색 (예: 구로 김밥천국)"
          className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
        />
        <button type="button" onClick={onClose} className="px-2 text-sm text-neutral-500">
          취소
        </button>
      </div>

      {!query.trim() && (
        <p className="text-xs text-neutral-500">
          {quick.length ? "최근 방문 · 내 맛집" : "음식점 이름을 검색해 주세요."}
        </p>
      )}
      {loading && <p className="text-sm text-neutral-500">검색 중…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && query.trim() && !error && places.length === 0 && (
        <p className="text-sm text-neutral-500">검색 결과가 없어요.</p>
      )}

      <ul className="max-h-64 divide-y divide-neutral-100 overflow-y-auto dark:divide-neutral-800">
        {list.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="flex w-full items-baseline gap-2 px-1 py-2 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900"
            >
              <span className="truncate font-medium">{p.name}</span>
              <span className="shrink-0 text-xs text-neutral-500">{p.category}</span>
              <span className="ml-auto min-w-0 truncate text-xs text-neutral-400">{p.address}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
