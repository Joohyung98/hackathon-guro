"use client";

import { createLocalStore } from "./local-store";

/** 블로그 리뷰 수는 7일 동안 다시 묻지 않는다 */
const TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 2000;

type Entry = { q: string; n: number; at: number };

export const reviewStore = createLocalStore<Entry>("review-counts");

let lastList: Entry[] | null = null;
let lastMap = new Map<string, number>();
/** 검색어 → 블로그 리뷰 수 (같은 배열이면 같은 Map) */
export function toCountMap(list: Entry[]) {
  if (list !== lastList) {
    const now = Date.now();
    lastList = list;
    lastMap = new Map(list.filter((e) => now - e.at < TTL).map((e) => [e.q, e.n]));
  }
  return lastMap;
}

export function saveCounts(counts: Record<string, number>) {
  const now = Date.now();
  reviewStore.update((list) => {
    const fresh = Object.entries(counts).map(([q, n]) => ({ q, n, at: now }));
    const keys = new Set(fresh.map((e) => e.q));
    return [...fresh, ...list.filter((e) => !keys.has(e.q))].slice(0, MAX_ENTRIES);
  });
}

/** 리뷰 점수 구간 (spec 10-9) */
export type ReviewRank = { count: number; topPercent: number; score: number; label: string | null };

/**
 * 목록 안에서 리뷰 수 백분위.
 * 상위 % = (나보다 리뷰가 많은 가게 수) ÷ 전체 × 100
 * 상위 10% 이내 +3, 30% +2, 50% +1, 나머지·0건 0
 */
export function rankReviews(ids: string[], countOf: (id: string) => number | undefined) {
  const known = ids
    .map((id) => ({ id, count: countOf(id) }))
    .filter((x): x is { id: string; count: number } => x.count !== undefined);
  const counts = known.map((x) => x.count);
  const ranks = new Map<string, ReviewRank>();
  for (const { id, count } of known) {
    const more = counts.filter((c) => c > count).length;
    const topPercent = (more / known.length) * 100;
    const score =
      count === 0 ? 0 : topPercent < 10 ? 3 : topPercent < 30 ? 2 : topPercent < 50 ? 1 : 0;
    const bucket = score === 3 ? 10 : score === 2 ? 30 : score === 1 ? 50 : null;
    ranks.set(id, {
      count,
      topPercent,
      score,
      label: bucket ? `블로그 리뷰 상위 ${bucket}%` : null,
    });
  }
  return ranks;
}
