import type { VisitStats } from "./stats";
import type { Place, SavedPlace, VisitPlace } from "./types";

/** 가중치 비례 랜덤. excludeId는 후보가 2개 이상일 때 제외 */
export function pickWeighted<T extends { id: string }>(
  items: T[],
  weightOf: (item: T) => number,
  excludeId?: string | null,
): T | undefined {
  const pool = items.length > 1 ? items.filter((i) => i.id !== excludeId) : items;
  const weights = pool.map((i) => Math.max(0, weightOf(i)));
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return pool[Math.floor(Math.random() * pool.length)];
  let r = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r < 0) return pool[i];
  }
  return pool.at(-1);
}

/** 취향 = 방문 기록 + ★ 즐겨찾기 */
export type Taste = {
  stats: VisitStats;
  saved: SavedPlace[];
  savedIds: Set<string>;
  /** 카테고리별 ★ 저장 수 */
  savedCategoryCount: Map<string, number>;
};

export function buildTaste(stats: VisitStats, saved: SavedPlace[]): Taste {
  const savedCategoryCount = new Map<string, number>();
  for (const p of saved)
    savedCategoryCount.set(p.mainCategory, (savedCategoryCount.get(p.mainCategory) ?? 0) + 1);
  return {
    stats,
    saved,
    savedIds: new Set(saved.map((p) => p.id)),
    savedCategoryCount,
  };
}

export const hasTaste = (t: Taste) => t.stats.total > 0 || t.saved.length > 0;

type AnyPlace = Place | VisitPlace;

function signals(place: AnyPlace, t: Taste) {
  return {
    categoryVisits: t.stats.categoryCount.get(place.mainCategory) ?? 0,
    placeVisits: t.stats.placeCount.get(place.id) ?? 0,
    saved: t.savedIds.has(place.id),
    categorySaved: t.savedCategoryCount.get(place.mainCategory) ?? 0,
  };
}

/**
 * 메인 랜덤 점수 (spec 10-5)
 * 1 + 카테고리 방문×2 + 음식점 방문×5 + (★면 5) + 카테고리 ★ 수×1
 */
export function tasteWeight(place: AnyPlace, t: Taste) {
  const s = signals(place, t);
  return 1 + s.categoryVisits * 2 + s.placeVisits * 5 + (s.saved ? 5 : 0) + s.categorySaved;
}

/** 취향 위주 모드의 후보 조건: 방문·★한 음식점이거나, 방문·★한 카테고리 */
export function matchesTaste(place: AnyPlace, t: Taste) {
  const s = signals(place, t);
  return s.placeVisits > 0 || s.saved || s.categoryVisits > 0 || s.categorySaved > 0;
}

/** 결과 카드에 보여줄 추천 이유 (없으면 null) */
export function tasteReason(place: AnyPlace, t: Taste) {
  const s = signals(place, t);
  const parts: string[] = [];
  if (s.placeVisits > 0) parts.push(`단골 · ${s.placeVisits}회 방문`);
  if (s.saved) parts.push("★ 저장한 곳");
  if (s.placeVisits === 0 && s.categoryVisits > 0)
    parts.push(`자주 먹은 ${place.mainCategory} · ${s.categoryVisits}회`);
  if (!s.saved && s.categorySaved > 0)
    parts.push(`★ 저장한 ${place.mainCategory} ${s.categorySaved}곳`);
  return parts.length ? parts.join(" · ") : null;
}

/** 추천 이유 여러 개를 " · "로 (모두 없으면 null) */
export function joinReasons(...reasons: (string | null | undefined)[]) {
  const parts = reasons.filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export type HistoryCandidate = {
  id: string;
  place: VisitPlace;
  visits: number;
  saved: boolean;
  lastDate?: string;
};

/**
 * 캘린더 단골 추천 (spec 10-5)
 * 후보 = 방문했거나 ★ 저장한 음식점
 * 1) 카테고리: 방문 수 + ★ 저장 수 비율  2) 음식점: 방문 수 + (★면 1) 비율
 */
export function recommendFromHistory(t: Taste) {
  const candidates = new Map<string, HistoryCandidate>();
  for (const p of t.stats.places) {
    candidates.set(p.place.id, {
      id: p.place.id,
      place: p.place,
      visits: p.count,
      saved: false,
      lastDate: p.lastDate,
    });
  }
  for (const p of t.saved) {
    const cur = candidates.get(p.id);
    if (cur) cur.saved = true;
    else candidates.set(p.id, { id: p.id, place: p, visits: 0, saved: true });
  }
  if (candidates.size === 0) return null;

  const categoryScore = new Map<string, number>();
  for (const c of candidates.values()) {
    categoryScore.set(
      c.place.mainCategory,
      (categoryScore.get(c.place.mainCategory) ?? 0) + c.visits + (c.saved ? 1 : 0),
    );
  }
  const totalScore = [...categoryScore.values()].reduce((a, b) => a + b, 0);
  const category = pickWeighted(
    [...categoryScore.entries()].map(([id, score]) => ({ id, score })),
    (c) => c.score,
  );
  if (!category) return null;

  const place = pickWeighted(
    [...candidates.values()].filter((c) => c.place.mainCategory === category.id),
    (c) => c.visits + (c.saved ? 1 : 0),
  );
  if (!place) return null;

  return {
    category: {
      name: category.id,
      share: totalScore ? category.score / totalScore : 0,
    },
    place,
  };
}
