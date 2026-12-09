import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse, parseLatLng, parseNumber } from "@/lib/api-utils";
import { searchParking } from "@/lib/kakao-local";
import type { PlacesResponse } from "@/lib/types";

const DEFAULT_RADIUS = 500;
const MAX_RADIUS = 2000;

/**
 * GET /api/parking?lat=37.48&lng=126.90&radius=500
 * 기준 위치(보통 음식점) 근처 주차장을 가까운 순으로 돌려준다.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = parseLatLng(params);
  const radius = parseNumber(params.get("radius")) ?? DEFAULT_RADIUS;

  if (!origin || origin === "invalid") return badRequest("lat, lng 값이 올바르지 않아요.");
  if (radius <= 0 || radius > MAX_RADIUS) return badRequest(`radius는 1 ~ ${MAX_RADIUS} 사이여야 해요.`);

  try {
    const result: PlacesResponse = await searchParking({ ...origin, radius: Math.round(radius) });
    return NextResponse.json(result);
  } catch (e) {
    return errorResponse("/api/parking", e);
  }
}
