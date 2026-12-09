import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse } from "@/lib/api-utils";
import { blogReviewCount } from "@/lib/kakao-blog";

const MAX_QUERIES = 50;
/** 카카오에 한 번에 보내는 요청 수 */
const CONCURRENCY = 8;

/**
 * POST /api/reviews  { queries: ["돈구장 구로", …] }
 * → { counts: { "돈구장 구로": 1262, … } }  (실패한 검색어는 빠짐)
 */
export async function POST(request: NextRequest) {
  let queries: unknown;
  try {
    queries = (await request.json())?.queries;
  } catch {
    return badRequest("JSON 본문이 필요해요.");
  }
  if (
    !Array.isArray(queries) ||
    queries.length === 0 ||
    queries.length > MAX_QUERIES ||
    !queries.every((q) => typeof q === "string" && q.trim() && q.length <= 100)
  ) {
    return badRequest(`queries는 1~${MAX_QUERIES}개의 검색어 배열이어야 해요.`);
  }

  try {
    const unique = [...new Set(queries as string[])];
    const counts: Record<string, number> = {};
    for (let i = 0; i < unique.length; i += CONCURRENCY) {
      const chunk = unique.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(chunk.map((q) => blogReviewCount(q)));
      results.forEach((r, j) => {
        if (r.status === "fulfilled") counts[chunk[j]] = r.value;
      });
    }
    return NextResponse.json({ counts });
  } catch (e) {
    return errorResponse("/api/reviews", e);
  }
}
