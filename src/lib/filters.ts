/** 카테고리 필터. "전체"는 null로 다룬다. */
export const CATEGORIES = ["한식", "중식", "일식", "양식", "분식", "카페", "술집"] as const;
export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: string | null): value is Category {
  return value !== null && (CATEGORIES as readonly string[]).includes(value);
}

/** 반경 필터 (m) */
export const RADIUS_OPTIONS = [300, 500, 1000] as const;
export const DEFAULT_RADIUS = 500;
