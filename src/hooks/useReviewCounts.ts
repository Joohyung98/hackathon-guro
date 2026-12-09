"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { reviewQuery } from "@/lib/image-query";
import { rankReviews, reviewStore, saveCounts, toCountMap, type ReviewRank } from "@/lib/reviews";
import type { Place, VisitPlace } from "@/lib/types";

const BATCH = 50;
// 요청 중인 검색어 (중복 요청 방지)
const inflight = new Set<string>();

function request(queries: string[]) {
  const todo = queries.filter((q) => !inflight.has(q));
  for (let i = 0; i < todo.length; i += BATCH) {
    const chunk = todo.slice(i, i + BATCH);
    chunk.forEach((q) => inflight.add(q));
    fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queries: chunk }),
    })
      .then(async (res) => {
        if (res.ok) saveCounts((await res.json()).counts);
      })
      .catch(() => {})
      .finally(() => chunk.forEach((q) => inflight.delete(q)));
  }
}

type AnyPlace = Pick<Place | VisitPlace, "id" | "name" | "address">;

/**
 * 가게들의 블로그 리뷰 수와 (리뷰 수를 아는 가게끼리의) 백분위 점수.
 * request가 true면 저장된 값이 없는 가게를 서버에 묻는다 (목록에 표시된 가게만 묻도록).
 */
export function useReviewCounts(places: AnyPlace[], { request: shouldRequest = true } = {}) {
  const list = useSyncExternalStore(
    reviewStore.subscribe,
    reviewStore.getSnapshot,
    reviewStore.getServerSnapshot,
  );
  const counts = toCountMap(list);

  const missing = useMemo(
    () => [...new Set(places.map(reviewQuery))].filter((q) => !counts.has(q)),
    [places, counts],
  );
  const missingKey = missing.join("\n");
  useEffect(() => {
    if (shouldRequest && missing.length > 0) request(missing);
    // 검색어 목록이 같으면 같은 요청
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingKey, shouldRequest]);

  return useMemo(() => {
    const queryOf = new Map(places.map((p) => [p.id, reviewQuery(p)]));
    const countOf = (id: string) => {
      const q = queryOf.get(id);
      return q === undefined ? undefined : counts.get(q);
    };
    const ranks: Map<string, ReviewRank> = rankReviews(
      places.map((p) => p.id),
      countOf,
    );
    return { countOf, ranks, loading: missing.length > 0 };
  }, [places, counts, missing.length]);
}
