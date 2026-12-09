/** 기기 시간대 기준 "YYYY-MM-DD" */
export function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayKey() {
  return toDateKey(new Date());
}

/** "2026-12-09" → Date (기기 시간대 자정) */
export function fromDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-12-09" → "12월 9일 (수)" */
export function formatDateKey(key: string) {
  const date = fromDateKey(key);
  const day = "일월화수목금토"[date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${day})`;
}

/** 두 날짜 사이의 개월 수 (같은 달이면 1) */
export function monthSpan(fromKey: string, to: Date) {
  const from = fromDateKey(fromKey);
  return Math.max(1, (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1);
}
