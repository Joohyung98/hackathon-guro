"use client";

import { useMemo, useSyncExternalStore } from "react";
import { computeStats } from "@/lib/stats";
import { addVisit, removeVisit, visitsStore } from "@/lib/visits";

/** 방문 기록과 통계. 서버 렌더링 중에는 빈 목록. */
export function useVisits() {
  const visits = useSyncExternalStore(
    visitsStore.subscribe,
    visitsStore.getSnapshot,
    visitsStore.getServerSnapshot,
  );
  const stats = useMemo(() => computeStats(visits), [visits]);
  return { visits, stats, add: addVisit, remove: removeVisit };
}
