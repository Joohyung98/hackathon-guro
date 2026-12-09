"use client";

import { useMemo } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { useVisits } from "@/hooks/useVisits";
import { buildTaste, hasTaste } from "@/lib/recommend";

/** 방문 기록 + ★ 즐겨찾기로 만든 취향 */
export function useTaste() {
  const { stats } = useVisits();
  const { saved } = useFavorites();
  const taste = useMemo(() => buildTaste(stats, saved), [stats, saved]);
  return { taste, available: hasTaste(taste) };
}
