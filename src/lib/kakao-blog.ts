// 서버 전용: 다음(카카오) 블로그 검색 결과 수 = "블로그 리뷰 수"(추정). KAKAO_REST_API_KEY 사용
import { cacheLife } from "next/cache";
import { KakaoApiError } from "./kakao-local";

const ENDPOINT = "https://dapi.kakao.com/v2/search/blog";

/** 검색어의 블로그 글 수. 같은 검색어는 하루 동안 캐시 */
export async function blogReviewCount(query: string): Promise<number> {
  "use cache";
  cacheLife("days");

  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) throw new KakaoApiError("KAKAO_REST_API_KEY가 설정되지 않았어요.", 500);

  const url = new URL(ENDPOINT);
  url.searchParams.set("query", query);
  url.searchParams.set("size", "1"); // 개수만 필요
  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${apiKey}` } });
  if (!res.ok) throw new KakaoApiError(`블로그 검색에 실패했어요. (${res.status})`, 502);
  const body: { meta: { total_count: number } } = await res.json();
  return body.meta.total_count;
}
