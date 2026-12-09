export type LatLng = { lat: number; lng: number };

/** 카카오 로컬 API 응답을 앱에서 쓰기 좋게 변환한 음식점 정보 */
export type Place = {
  id: string; // 카카오 장소 ID
  name: string;
  /** 대분류 (예: "한식", "중식", "카페") — 필터용 */
  mainCategory: string;
  /** 가장 세부 분류 (예: "국밥") — 표시용 */
  category: string;
  address: string;
  phone?: string;
  lat: number;
  lng: number;
  /** 검색 기준 위치로부터 거리 (m) */
  distance?: number;
  /** 카카오맵 상세 페이지 */
  url: string;
};

export type PlacesResponse = {
  places: Place[];
  /** 반경 안 전체 음식점 수 (카카오는 최대 45개까지만 내려줌) */
  total: number;
};

/** 즐겨찾기한 음식점 (localStorage "my-places") */
export type SavedPlace = Place & {
  savedAt: string; // ISO 날짜
  rating?: number; // 1~5 (추가 기능)
  memo?: string; // (추가 기능)
};

/** 방문 기록에 남기는 음식점 정보 */
export type VisitPlace = Pick<
  Place,
  "id" | "name" | "mainCategory" | "category" | "address" | "lat" | "lng" | "url"
>;

/** 방문 기록 (localStorage "my-visits") */
export type Visit = {
  id: string;
  /** "2026-12-09" (기기 시간대 기준 날짜) */
  date: string;
  place: VisitPlace;
  createdAt: string;
};

/** 음식점별 사용자 표시 정보 (IndexedDB, key: 장소 ID) */
export type PlaceInfo = {
  parking?: "yes" | "no";
  updatedAt: string;
};

/** 이미지 검색 결과 (/api/images) */
export type ImageResult = {
  /** 카카오 CDN 썸네일 */
  thumbnail: string;
  /** 원본 이미지 주소 (출처 사이트) */
  image: string;
  /** 출처 이름 (예: 네이버블로그) */
  source: string;
  /** 출처 글 주소 */
  link: string;
  width: number;
  height: number;
};

/** 주차 가능 자동 확인 결과 (/api/parking-check) */
export type ParkingCheck = {
  /** yes: 구글 주차 가능, building: 같은 건물 주차장, no: 구글 주차 불가 */
  status: "yes" | "building" | "no" | "unknown";
  source: "google" | "building" | null;
  /** 구글 주차 종류 (예: "무료 주차장") */
  options?: string[];
  /** 같은 건물 주차장 */
  lot?: { name: string; lat: number; lng: number };
};
