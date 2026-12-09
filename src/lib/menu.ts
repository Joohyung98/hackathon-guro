import type { MenuItem } from "./types";

/** "김치찌개 9000" 같은 줄들을 메뉴 목록으로. 가격이 없으면 이름만. */
export function parseMenu(text: string): MenuItem[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.+?)\s+([\d,.]+\s*(?:원|만원|천원)?)$/);
      return m ? { name: m[1].trim(), price: m[2].trim() } : { name: line };
    });
}

export function menuToText(menu: MenuItem[] = []) {
  return menu.map((m) => (m.price ? `${m.name} ${m.price}` : m.name)).join("\n");
}

/** "9000" → "9,000원", 그 외는 그대로 */
export function formatPrice(price?: string) {
  if (!price) return "";
  return /^\d+$/.test(price) ? `${Number(price).toLocaleString("ko-KR")}원` : price;
}
