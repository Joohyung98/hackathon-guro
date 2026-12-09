"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { favoritesStore, toggleFavorite, updateFavorite } from "@/lib/favorites";

/** 즐겨찾기 목록 (최근 저장한 순). 서버 렌더링 중에는 빈 배열. */
export function useFavorites() {
  const saved = useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
    favoritesStore.getServerSnapshot,
  );
  const savedIds = useMemo(() => new Set(saved.map((p) => p.id)), [saved]);
  const isSaved = useCallback((id: string) => savedIds.has(id), [savedIds]);
  return { saved, isSaved, toggle: toggleFavorite, update: updateFavorite };
}
