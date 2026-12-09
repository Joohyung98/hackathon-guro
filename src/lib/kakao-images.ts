// 서버 전용: 다음(카카오) 이미지 검색. KAKAO_REST_API_KEY 사용
import { cacheLife } from "next/cache";
import { KakaoApiError } from "./kakao-local";
import type { ImageResult } from "./types";

const ENDPOINT = "https://dapi.kakao.com/v2/search/image";

type KakaoImageDocument = {
  thumbnail_url: string;
  image_url: string;
  display_sitename: string;
  doc_url: string;
  width: number;
  height: number;
};

/** 같은 검색어는 하루 동안 캐시 (카카오 호출량 절약) */
export async function searchImages(query: string, size: number): Promise<ImageResult[]> {
  "use cache";
  cacheLife("days");

  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) throw new KakaoApiError("KAKAO_REST_API_KEY가 설정되지 않았어요.", 500);

  const url = new URL(ENDPOINT);
  url.searchParams.set("query", query);
  url.searchParams.set("size", String(size));
  url.searchParams.set("sort", "accuracy");

  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${apiKey}` } });
  if (!res.ok) throw new KakaoApiError(`이미지 검색에 실패했어요. (${res.status})`, 502);
  const body: { documents: KakaoImageDocument[] } = await res.json();

  return body.documents.map((d) => ({
    // 썸네일은 http로 오는 경우가 있어 https로 맞춘다 (혼합 콘텐츠 방지)
    thumbnail: d.thumbnail_url.replace(/^http:/, "https:"),
    image: d.image_url,
    source: d.display_sitename,
    link: d.doc_url,
    width: d.width,
    height: d.height,
  }));
}
