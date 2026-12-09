import { monthSpan } from "./dates";
import type { Visit, VisitPlace } from "./types";

export type PlaceStat = {
  place: VisitPlace;
  count: number;
  /** 첫 방문 달부터 이번 달까지 기준 월평균 방문 수 */
  perMonth: number;
  lastDate: string;
};

export type CategoryStat = { category: string; count: number; share: number };

export type VisitStats = {
  total: number;
  /** 첫 기록 달부터 이번 달까지 개월 수 */
  months: number;
  /** 월평균 방문 수 (전체) */
  perMonth: number;
  /** 방문 수 많은 순 */
  places: PlaceStat[];
  categories: CategoryStat[];
  placeCount: Map<string, number>;
  categoryCount: Map<string, number>;
};

export function computeStats(visits: Visit[], nowArg?: Date): VisitStats {
  const placeMap = new Map<string, { place: VisitPlace; count: number; first: string; last: string }>();
  const categoryCount = new Map<string, number>();
  let firstDate: string | null = null;

  for (const v of visits) {
    const cur = placeMap.get(v.place.id);
    if (cur) {
      cur.count += 1;
      if (v.date < cur.first) cur.first = v.date;
      if (v.date > cur.last) {
        cur.last = v.date;
        cur.place = v.place; // 최신 정보로
      }
    } else {
      placeMap.set(v.place.id, { place: v.place, count: 1, first: v.date, last: v.date });
    }
    categoryCount.set(v.place.mainCategory, (categoryCount.get(v.place.mainCategory) ?? 0) + 1);
    if (!firstDate || v.date < firstDate) firstDate = v.date;
  }

  const total = visits.length;
  // 기록이 없으면 현재 시각을 읽지 않는다 (서버 프리렌더 중에는 기록이 항상 비어 있다)
  const now = total > 0 ? (nowArg ?? new Date()) : new Date(0);
  const months = firstDate ? monthSpan(firstDate, now) : 1;

  const places = [...placeMap.values()]
    .map(({ place, count, first, last }) => ({
      place,
      count,
      perMonth: count / monthSpan(first, now),
      lastDate: last,
    }))
    .sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate));

  const categories = [...categoryCount.entries()]
    .map(([category, count]) => ({ category, count, share: total ? count / total : 0 }))
    .sort((a, b) => b.count - a.count);

  return {
    total,
    months,
    perMonth: total / months,
    places,
    categories,
    placeCount: new Map(places.map((p) => [p.place.id, p.count])),
    categoryCount,
  };
}
