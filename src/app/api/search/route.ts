import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse, parseLatLng } from "@/lib/api-utils";
import { searchKeyword } from "@/lib/kakao-local";
import type { PlacesResponse } from "@/lib/types";

/**
 * GET /api/search?query=강남역&lat=&lng=&food=1
 * 키워드로 장소를 찾는다. food=1이면 음식점만. lat·lng는 선택 (있으면 거리 함께 반환)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("query")?.trim() ?? "";
  const origin = parseLatLng(params);

  if (query.length === 0) return badRequest("검색어를 입력해 주세요.");
  if (query.length > 100) return badRequest("검색어가 너무 길어요.");
  if (origin === "invalid") return badRequest("lat, lng 값이 올바르지 않아요.");

  try {
    const result: PlacesResponse = await searchKeyword({
      query,
      origin: origin ?? undefined,
      foodOnly: params.get("food") === "1",
    });
    return NextResponse.json(result);
  } catch (e) {
    return errorResponse("/api/search", e);
  }
}
