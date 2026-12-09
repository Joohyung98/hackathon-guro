// 서버 전용: KAKAO_REST_API_KEY는 NEXT_PUBLIC_ 접두사가 없어 브라우저로 노출되지 않는다.
import type { Category } from "./filters";
import type { Place } from "./types";

const CATEGORY_ENDPOINT = "https://dapi.kakao.com/v2/local/search/category.json";
const KEYWORD_ENDPOINT = "https://dapi.kakao.com/v2/local/search/keyword.json";
const PAGE_SIZE = 15; // 카카오 최대값
const MAX_PAGES = 3; // 15 × 3 = 45개 (카카오가 내려주는 최대 개수)

type KakaoDocument = {
  id: string;
  place_name: string;
  category_name: string; // "음식점 > 한식 > 국밥"
  phone: string;
  address_name: string;
  road_address_name: string;
  x: string; // 경도
  y: string; // 위도
  distance: string;
  place_url: string;
};

type KakaoResponse = {
  meta: { total_count: number; pageable_count: number; is_end: boolean };
  documents: KakaoDocument[];
};

export type SearchParams = {
  lat: number;
  lng: number;
  /** 미터, 최대 20000 */
  radius: number;
  /** 없으면 전체 음식점 */
  category?: Category | null;
};

export class KakaoApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function toPlace(doc: KakaoDocument): Place {
  const parts = doc.category_name.split(" > ").map((s) => s.trim());
  return {
    id: doc.id,
    name: doc.place_name,
    // "음식점 > 한식 > 국밥" → 대분류 "한식", 세부 "국밥"
    mainCategory: parts[1] ?? parts[0] ?? "기타",
    category: parts.at(-1) ?? "",
    address: doc.road_address_name || doc.address_name,
    phone: doc.phone || undefined,
    lat: Number(doc.y),
    lng: Number(doc.x),
    distance: doc.distance ? Number(doc.distance) : undefined,
    url: doc.place_url,
  };
}

/**
 * 카테고리에 맞는 카카오 API 호출 방법을 고른다.
 * - 전체: 음식점(FD6) 카테고리 검색
 * - 카페: 카페(CE7) 카테고리 검색
 * - 그 외: "한식" 같은 키워드 검색 (음식점 한정). 카테고리 검색은 거리순 45개만 주기 때문에
 *   전체 결과에서 거르면 몇 개 안 남는다. 키워드 검색은 해당 분류만 45개를 받을 수 있다.
 */
function buildRequest(params: SearchParams) {
  const { category } = params;
  if (!category) return { endpoint: CATEGORY_ENDPOINT, query: { category_group_code: "FD6" } };
  if (category === "카페") return { endpoint: CATEGORY_ENDPOINT, query: { category_group_code: "CE7" } };
  return { endpoint: KEYWORD_ENDPOINT, query: { category_group_code: "FD6", query: category } };
}

async function fetchPage(params: SearchParams, page: number): Promise<KakaoResponse> {
  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) throw new KakaoApiError("KAKAO_REST_API_KEY가 설정되지 않았어요.", 500);

  const { endpoint, query } = buildRequest(params);
  const url = new URL(endpoint);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  url.searchParams.set("x", String(params.lng));
  url.searchParams.set("y", String(params.lat));
  url.searchParams.set("radius", String(params.radius));
  url.searchParams.set("sort", "distance");
  url.searchParams.set("size", String(PAGE_SIZE));
  url.searchParams.set("page", String(page));

  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${apiKey}` } });
  if (!res.ok) {
    throw new KakaoApiError(`카카오 장소 검색에 실패했어요. (${res.status})`, 502);
  }
  return res.json();
}

/** 기준 위치 반경 안의 음식점을 거리순으로 최대 45개 가져온다. */
export async function searchNearbyPlaces(params: SearchParams) {
  const first = await fetchPage(params, 1);
  const pageCount = Math.min(MAX_PAGES, Math.ceil(first.meta.pageable_count / PAGE_SIZE));

  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, i) => fetchPage(params, i + 2)),
  );

  // 페이지 사이에 같은 장소가 섞여 들어오는 경우를 대비해 중복 제거
  const seen = new Set<string>();
  let places = [first, ...rest]
    .flatMap((r) => r.documents)
    .filter((d) => !seen.has(d.id) && seen.add(d.id))
    .map(toPlace);

  // 키워드 검색은 이름에만 걸린 가게도 섞여 오므로(예: "일식" → 이자카야) 대분류가 맞는 것만 남김
  if (buildRequest(params).endpoint === KEYWORD_ENDPOINT) {
    places = places.filter((p) => p.mainCategory === params.category);
  }

  return { places, total: first.meta.total_count };
}
