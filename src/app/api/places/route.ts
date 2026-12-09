import { NextResponse, type NextRequest } from "next/server";
import { KakaoApiError, searchNearbyPlaces } from "@/lib/kakao-local";
import type { PlacesResponse } from "@/lib/types";

const DEFAULT_RADIUS = 500;
const MAX_RADIUS = 20_000; // 카카오 API 최대값

function parseNumber(value: string | null) {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * GET /api/places?lat=37.48&lng=126.90&radius=500
 * 기준 위치 반경(m) 안의 음식점을 거리순으로 돌려준다.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lat = parseNumber(params.get("lat"));
  const lng = parseNumber(params.get("lng"));
  const radius = parseNumber(params.get("radius")) ?? DEFAULT_RADIUS;

  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "lat, lng 값이 올바르지 않아요." }, { status: 400 });
  }
  if (radius <= 0 || radius > MAX_RADIUS) {
    return NextResponse.json(
      { error: `radius는 1 ~ ${MAX_RADIUS} 사이여야 해요.` },
      { status: 400 },
    );
  }

  try {
    const result: PlacesResponse = await searchNearbyPlaces({
      lat,
      lng,
      radius: Math.round(radius),
    });
    return NextResponse.json(result);
  } catch (e) {
    const status = e instanceof KakaoApiError ? e.status : 500;
    const message = e instanceof Error ? e.message : "알 수 없는 오류가 발생했어요.";
    console.error("[/api/places]", e);
    return NextResponse.json({ error: message }, { status });
  }
}
