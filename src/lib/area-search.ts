// 서버 전용: 지도 화면 범위 검색 + 기준 위치 거리 계산 (spec 10-11)
import { cacheLife } from "next/cache";
import type { Category } from "./filters";
import { nearestInArea, scanArea } from "./kakao-local";
import type { LatLng, Place, PlacesResponse, Rect } from "./types";

/** 같은 범위·카테고리는 하루 캐시. 범위는 호출 쪽에서 약 10m 단위로 반올림해 넘긴다 */
async function cachedScan(rect: Rect, category: Category | null) {
  "use cache";
  cacheLife("days");
  return scanArea(rect, category);
}

/** 두 좌표 사이 거리(m), 짧은 거리용 근사 */
function distanceMeters(a: LatLng, b: LatLng) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = (((b.lng - a.lng) * Math.PI) / 180) * Math.cos((a.lat * Math.PI) / 180);
  return R * Math.sqrt(dLat * dLat + dLng * dLng);
}

const round4 = (n: number) => Math.round(n * 1e4) / 1e4;

export async function searchArea(
  rect: Rect,
  origin: LatLng,
  category: Category | null,
): Promise<PlacesResponse> {
  const rounded: Rect = {
    west: round4(rect.west),
    south: round4(rect.south),
    east: round4(rect.east),
    north: round4(rect.north),
  };
  const scanned = await cachedScan(rounded, category);

  // 너무 많으면 기준 위치에서 가까운 45곳만
  if (!scanned.places) {
    const places = await nearestInArea(rounded, origin, category);
    return { places, total: scanned.total, truncated: true };
  }

  const places: Place[] = scanned.places
    .map((p) => ({ ...p, distance: Math.round(distanceMeters(origin, p)) }))
    .sort((a, b) => a.distance - b.distance);
  return { places, total: places.length };
}
