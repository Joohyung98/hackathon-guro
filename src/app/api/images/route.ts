import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse } from "@/lib/api-utils";
import { searchImages } from "@/lib/kakao-images";

const MAX_SIZE = 10;

/**
 * GET /api/images?query=뚱초밥 구로 초밥&size=6
 * 다음 이미지 검색 결과 (하루 캐시). 음식점 사진·메뉴판 사진에 사용
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("query")?.trim() ?? "";
  const size = Math.min(MAX_SIZE, Math.max(1, Number(params.get("size")) || 6));

  if (!query) return badRequest("검색어를 입력해 주세요.");
  if (query.length > 100) return badRequest("검색어가 너무 길어요.");

  try {
    const images = await searchImages(query, size);
    return NextResponse.json(
      { images },
      // 브라우저·CDN도 하루 동안 재사용
      { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
    );
  } catch (e) {
    return errorResponse("/api/images", e);
  }
}
