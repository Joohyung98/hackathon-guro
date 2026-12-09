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
