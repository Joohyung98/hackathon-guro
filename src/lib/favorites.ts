"use client";

import { createLocalStore } from "./local-store";
import type { Place, SavedPlace } from "./types";

/** 즐겨찾기 (localStorage "my-places"), 최근 저장한 순 */
export const favoritesStore = createLocalStore<SavedPlace>("my-places");

export function toggleFavorite(place: Place) {
  favoritesStore.update((list) => {
    if (list.some((p) => p.id === place.id)) return list.filter((p) => p.id !== place.id);
    // 거리는 저장 당시 기준 위치에 대한 값이라 의미가 없으므로 빼고 저장
    return [{ ...place, distance: undefined, savedAt: new Date().toISOString() }, ...list];
  });
}

export function updateFavorite(id: string, patch: Partial<Pick<SavedPlace, "rating" | "memo">>) {
  favoritesStore.update((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
}
