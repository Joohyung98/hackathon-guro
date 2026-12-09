import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse, parseLatLng, parseNumber } from "@/lib/api-utils";
import { DEFAULT_RADIUS, isCategory } from "@/lib/filters";
import { searchNearbyPlaces } from "@/lib/kakao-local";
import type { PlacesResponse } from "@/lib/types";

const MAX_RADIUS = 20_000; // 카카오 API 최대값

/**
 * GET /api/places?lat=37.48&lng=126.90&radius=500&category=한식
 * 기준 위치 반경(m) 안의 음식점을 거리순으로 돌려준다. category가 없으면 전체.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = parseLatLng(params);
  const radius = parseNumber(params.get("radius")) ?? DEFAULT_RADIUS;
  const rawCategory = params.get("category") || null; // 빈 값은 전체

  if (!origin || origin === "invalid") return badRequest("lat, lng 값이 올바르지 않아요.");
  if (radius <= 0 || radius > MAX_RADIUS) return badRequest(`radius는 1 ~ ${MAX_RADIUS} 사이여야 해요.`);
  if (rawCategory !== null && !isCategory(rawCategory)) return badRequest("지원하지 않는 카테고리예요.");
  const category = isCategory(rawCategory) ? rawCategory : null;

  try {
    const result: PlacesResponse = await searchNearbyPlaces({
      ...origin,
      radius: Math.round(radius),
      category,
    });
    return NextResponse.json(result);
  } catch (e) {
    return errorResponse("/api/places", e);
  }
}
