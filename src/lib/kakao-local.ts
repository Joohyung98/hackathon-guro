// 서버 전용: KAKAO_REST_API_KEY는 NEXT_PUBLIC_ 접두사가 없어 브라우저로 노출되지 않는다.
import type { Category } from "./filters";
import type { LatLng, Place, Rect } from "./types";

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

type KakaoRequest = {
  endpoint: string;
  /** category_group_code, query 등 */
  query: Record<string, string>;
  /** 기준 위치. 있으면 거리(distance)가 함께 온다 */
  origin?: { lat: number; lng: number };
  /** 미터, 최대 20000. origin이 있을 때만 의미가 있다 */
  radius?: number;
  /** 사각형 범위 "서,남,동,북" (경도,위도,경도,위도) */
  rect?: string;
  sort?: "distance" | "accuracy";
  /** 가져올 페이지 수 (1~3) */
  pages?: number;
};

async function fetchPage(req: KakaoRequest, page: number): Promise<KakaoResponse> {
  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) throw new KakaoApiError("KAKAO_REST_API_KEY가 설정되지 않았어요.", 500);

  const url = new URL(req.endpoint);
  for (const [k, v] of Object.entries(req.query)) url.searchParams.set(k, v);
  if (req.origin) {
    url.searchParams.set("x", String(req.origin.lng));
    url.searchParams.set("y", String(req.origin.lat));
  }
  if (req.radius) url.searchParams.set("radius", String(req.radius));
  if (req.rect) url.searchParams.set("rect", req.rect);
  url.searchParams.set("sort", req.sort ?? "accuracy");
  url.searchParams.set("size", String(PAGE_SIZE));
  url.searchParams.set("page", String(page));

  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${apiKey}` } });
  if (!res.ok) {
    throw new KakaoApiError(`카카오 장소 검색에 실패했어요. (${res.status})`, 502);
  }
  return res.json();
}

/** 여러 페이지를 받아 합치고 중복을 제거한다. */
async function kakaoSearch(req: KakaoRequest) {
  const first = await fetchPage(req, 1);
  const maxPages = Math.min(MAX_PAGES, req.pages ?? MAX_PAGES);
  const pageCount = Math.min(maxPages, Math.ceil(first.meta.pageable_count / PAGE_SIZE));

  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, i) => fetchPage(req, i + 2)),
  );

  // 페이지 사이에 같은 장소가 섞여 들어오는 경우를 대비해 중복 제거
  const seen = new Set<string>();
  const places = [first, ...rest]
    .flatMap((r) => r.documents)
    .filter((d) => !seen.has(d.id) && seen.add(d.id))
    .map(toPlace);

  return { places, total: first.meta.total_count };
}

/** 카테고리별 검색 방법 (전체·카페는 카테고리 검색, 그 외는 키워드 검색 후 대분류로 거름) */
function categoryRequest(category: Category | null): {
  endpoint: string;
  query: Record<string, string>;
  keep: (p: Place) => boolean;
} {
  if (!category) {
    return { endpoint: CATEGORY_ENDPOINT, query: { category_group_code: "FD6" }, keep: () => true };
  }
  if (category === "카페") {
    return { endpoint: CATEGORY_ENDPOINT, query: { category_group_code: "CE7" }, keep: () => true };
  }
  // 카테고리 검색은 분류 구분 없이 45개만 주므로 "한식" 같은 키워드 검색 (음식점 한정).
  // 이름에만 걸린 가게도 섞여 오므로(예: "일식" → 이자카야) 대분류가 맞는 것만 남김
  return {
    endpoint: KEYWORD_ENDPOINT,
    query: { category_group_code: "FD6", query: category },
    keep: (p: Place) => p.mainCategory === category,
  };
}

const rectParam = (r: Rect) => `${r.west},${r.south},${r.east},${r.north}`;

/** 범위를 4등분 */
function quarter(r: Rect): Rect[] {
  const midLng = (r.west + r.east) / 2;
  const midLat = (r.south + r.north) / 2;
  return [
    { west: r.west, south: r.south, east: midLng, north: midLat },
    { west: midLng, south: r.south, east: r.east, north: midLat },
    { west: r.west, south: midLat, east: midLng, north: r.north },
    { west: midLng, south: midLat, east: r.east, north: r.north },
  ];
}

/** 동시에 보내는 카카오 요청 수 제한 */
function limiter(max: number) {
  let running = 0;
  const queue: (() => void)[] = [];
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (running >= max) await new Promise<void>((resolve) => queue.push(resolve));
    running++;
    try {
      return await task();
    } finally {
      running--;
      queue.shift()?.();
    }
  };
}

/** 범위 안이 이보다 많으면 전부 받지 않고 가까운 45곳만 */
export const MAX_AREA_TOTAL = 400;
const MAX_DEPTH = 4;

/**
 * 사각형 범위 안의 음식점을 모두 가져온다 (spec 10-11).
 * 카카오는 한 번에 45개까지만 주므로, 45개를 넘는 칸은 4등분해 다시 검색한다.
 * 범위 안이 MAX_AREA_TOTAL을 넘으면 places 없이 total만 돌려준다.
 */
export async function scanArea(rect: Rect, category: Category | null) {
  const { endpoint, query, keep } = categoryRequest(category);
  const run = limiter(8);
  const page = (r: Rect, n: number) =>
    run(() => fetchPage({ endpoint, query, rect: rectParam(r), sort: "accuracy" }, n));

  const first = await page(rect, 1);
  const total = first.meta.total_count;
  if (total > MAX_AREA_TOTAL) return { total, places: null };

  async function scan(r: Rect, depth: number, firstPage?: KakaoResponse): Promise<KakaoDocument[]> {
    const head = firstPage ?? (await page(r, 1));
    if (head.meta.total_count > MAX_PAGES * PAGE_SIZE && depth < MAX_DEPTH) {
      const parts = await Promise.all(quarter(r).map((q) => scan(q, depth + 1)));
      return parts.flat();
    }
    const pages = Math.min(MAX_PAGES, Math.ceil(head.meta.pageable_count / PAGE_SIZE));
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(r, i + 2)),
    );
    return [head, ...rest].flatMap((res) => res.documents);
  }

  const seen = new Set<string>();
  const places = (await scan(rect, 0, first))
    .filter((d) => !seen.has(d.id) && seen.add(d.id))
    .map(toPlace)
    .filter(keep);
  return { total: places.length, places };
}

/** 범위 안 가게가 너무 많을 때: 기준 위치에서 가까운 45곳 */
export async function nearestInArea(rect: Rect, origin: LatLng, category: Category | null) {
  const { endpoint, query, keep } = categoryRequest(category);
  const result = await kakaoSearch({
    endpoint,
    query,
    rect: rectParam(rect),
    origin,
    sort: "distance",
  });
  return result.places.filter(keep);
}

export type KeywordParams = {
  query: string;
  /** 있으면 가까운 곳이 먼저 나온다 */
  origin?: { lat: number; lng: number };
  /** 음식점만 */
  foodOnly?: boolean;
};

/** 장소명·역·건물 키워드 검색 (도착지, 방문 기록 추가에 사용). 최대 15개 */
export async function searchKeyword({ query, origin, foodOnly }: KeywordParams) {
  return kakaoSearch({
    endpoint: KEYWORD_ENDPOINT,
    query: foodOnly ? { query, category_group_code: "FD6" } : { query },
    origin,
    // 기준 위치가 있어도 정확도순: 멀어도 이름이 정확히 맞는 곳이 먼저 나오게
    sort: "accuracy",
    pages: 1,
  });
}

/** 기준 위치 반경 안의 주차장(PK6)을 가까운 순으로 최대 15개 */
export async function searchParking({
  lat,
  lng,
  radius,
}: {
  lat: number;
  lng: number;
  radius: number;
}) {
  return kakaoSearch({
    endpoint: CATEGORY_ENDPOINT,
    query: { category_group_code: "PK6" },
    origin: { lat, lng },
    radius,
    sort: "distance",
    pages: 1,
  });
}

/** "서울 구로구 구일로10길 27" → "서울구로구구일로10길27" (공백 차이 무시) */
const normalizeAddress = (a: string) => a.replace(/\s+/g, "");

/**
 * 가게와 주소(도로명 또는 지번)가 같은 주차장 = 같은 건물 주차장.
 * 가게 반경 150m만 본다. 없으면 null
 */
export async function findBuildingParking({
  lat,
  lng,
  address,
}: {
  lat: number;
  lng: number;
  address: string;
}): Promise<Place | null> {
  const target = normalizeAddress(address);
  if (!target) return null;
  const { documents } = await fetchPage(
    {
      endpoint: CATEGORY_ENDPOINT,
      query: { category_group_code: "PK6" },
      origin: { lat, lng },
      radius: 150,
      sort: "distance",
    },
    1,
  );
  const match = documents.find(
    (d) =>
      (d.road_address_name && normalizeAddress(d.road_address_name) === target) ||
      (d.address_name && normalizeAddress(d.address_name) === target),
  );
  return match ? toPlace(match) : null;
}
