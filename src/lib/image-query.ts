import type { Place, VisitPlace } from "./types";

/** 주소에서 동네 이름: "서울 구로구 구일로 130" → "구로", "경기 성남시 분당구 …" → "분당" */
export function areaOf(address: string) {
  const parts = address.split(/\s+/);
  const gu = parts.find((p) => /.+구$/.test(p) && p.length > 1);
  const siGun = parts.slice(1).find((p) => /.+(시|군)$/.test(p));
  const area = gu ?? siGun;
  return area ? area.replace(/(구|시|군)$/, "") : "";
}

type P = Pick<Place | VisitPlace, "name" | "address" | "category">;

/** 가게 사진 검색어: 이름 + 동네 + 세부 분류 (예: "뚱초밥 구로 초밥") */
export function placeImageQuery(p: P) {
  const category = p.category.split(",")[0]; // "초밥,롤" → "초밥"
  return [p.name, areaOf(p.address), p.name.includes(category) ? "" : category].filter(Boolean).join(" ");
}

/** 메뉴판 사진 검색어: 이름 + 동네 + 메뉴판 */
export function menuImageQuery(p: P) {
  return [p.name, areaOf(p.address), "메뉴판"].filter(Boolean).join(" ");
}

/** 블로그 리뷰 수 검색어: 이름 + 동네 (예: "돈구장 구로") */
export function reviewQuery(p: Pick<P, "name" | "address">) {
  return [p.name, areaOf(p.address)].filter(Boolean).join(" ");
}
