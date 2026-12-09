"use client";

import { useEffect, useState } from "react";
import type { LatLng, Place, PlacesResponse } from "@/lib/types";

type Result = { key: string; places: Place[]; error: string | null };

/**
 * 키워드 장소 검색 (/api/search). 입력이 멈추고 300ms 뒤에 요청한다.
 * foodOnly면 음식점만, origin이 있으면 거리도 함께 온다.
 */
export function usePlaceSearch(query: string, { foodOnly = false, origin }: { foodOnly?: boolean; origin?: LatLng | null } = {}) {
  const q = query.trim();
  const key = q ? `${q}|${foodOnly}|${origin?.lat ?? ""},${origin?.lng ?? ""}` : null;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ query: q });
    if (foodOnly) params.set("food", "1");
    if (origin) {
      params.set("lat", String(origin.lat));
      params.set("lng", String(origin.lng));
    }
    const timer = setTimeout(() => {
      fetch(`/api/search?${params}`, { signal: controller.signal })
        .then(async (res) => {
          const body = await res.json();
          if (!res.ok) throw new Error(body.error ?? "검색에 실패했어요.");
          setResult({ key, places: (body as PlacesResponse).places, error: null });
        })
        .catch((e: Error) => {
          if (!controller.signal.aborted) setResult({ key, places: [], error: e.message });
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // key가 검색 조건을 모두 담고 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = result?.key === key ? result : null;
  return {
    places: current?.places ?? [],
    error: current?.error ?? null,
    loading: key !== null && current === null,
  };
}
