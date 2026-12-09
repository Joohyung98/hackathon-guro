import type { VisitStats } from "./stats";
import type { Place, VisitPlace } from "./types";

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

/** 취향 가중치: 1 + 카테고리 방문 수 × 2 + 해당 음식점 방문 수 × 5 */
export function tasteWeight(place: Place | VisitPlace, stats: VisitStats) {
  const categoryVisits = stats.categoryCount.get(place.mainCategory) ?? 0;
  const placeVisits = stats.placeCount.get(place.id) ?? 0;
  return 1 + categoryVisits * 2 + placeVisits * 5;
}

/** 추천 이유 문구 (없으면 null) */
export function tasteReason(place: Place | VisitPlace, stats: VisitStats) {
  const placeVisits = stats.placeCount.get(place.id) ?? 0;
  if (placeVisits > 0) return `단골 · ${placeVisits}회 방문`;
  const categoryVisits = stats.categoryCount.get(place.mainCategory) ?? 0;
  if (categoryVisits > 0) return `자주 먹은 ${place.mainCategory} · ${categoryVisits}회`;
  return null;
}

/** 단골 추천: 방문 비율로 카테고리를 뽑고, 그 카테고리의 방문 음식점 중 방문 수 비례로 뽑는다 */
export function recommendFromHistory(stats: VisitStats) {
  if (stats.total === 0) return null;
  const cat = pickWeighted(
    stats.categories.map((c) => ({ ...c, id: c.category })),
    (c) => c.count,
  );
  if (!cat) return null;
  const candidates = stats.places.filter((p) => p.place.mainCategory === cat.category);
  const pick = pickWeighted(
    candidates.map((p) => ({ ...p, id: p.place.id })),
    (p) => p.count,
  );
  return pick ? { category: cat, place: pick } : null;
}
