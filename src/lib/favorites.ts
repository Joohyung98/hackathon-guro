"use client";

import type { Place, SavedPlace } from "./types";

/**
 * 즐겨찾기 저장소 (localStorage).
 * useSyncExternalStore로 구독할 수 있게 subscribe / getSnapshot을 제공한다.
 */
const STORAGE_KEY = "my-places";
const EMPTY: SavedPlace[] = [];
const listeners = new Set<() => void>();

// localStorage 원문이 같으면 같은 배열을 돌려줘야 불필요한 렌더링이 없다
let cachedRaw: string | null = null;
let cachedList: SavedPlace[] = EMPTY;

function read(): SavedPlace[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY; // 사파리 개인정보 보호 모드 등
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cachedList = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

function write(list: SavedPlace[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // 저장 공간 부족 등은 무시
  }
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 탭에서 바꾼 경우
  const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const getSnapshot = read;
export const getServerSnapshot = () => EMPTY;

export function toggleFavorite(place: Place) {
  const list = read();
  if (list.some((p) => p.id === place.id)) {
    write(list.filter((p) => p.id !== place.id));
  } else {
    // 거리는 저장 당시 기준 위치에 대한 값이라 의미가 없으므로 빼고 저장
    const saved: SavedPlace = { ...place, distance: undefined, savedAt: new Date().toISOString() };
    write([saved, ...list]);
  }
}

export function updateFavorite(id: string, patch: Partial<Pick<SavedPlace, "rating" | "memo">>) {
  write(read().map((p) => (p.id === id ? { ...p, ...patch } : p)));
}
