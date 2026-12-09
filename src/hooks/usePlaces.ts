"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/lib/filters";
import type { LatLng, Place, PlacesResponse, Rect } from "@/lib/types";

/** 지도 화면 범위 + 거리 기준 위치 */
export type AreaSearch = { rect: Rect; origin: LatLng };

type Result = {
  key: string;
  places: Place[];
  total: number;
  truncated: boolean;
  error: string | null;
};

const f = (n: number) => n.toFixed(4); // 약 10m 단위

/**
 * 지도 화면(rect) 안의 음식점을 /api/places에서 가져온다 (거리는 origin 기준, spec 10-11).
 * category가 null이면 전체. search가 null이면 기다린다.
 */
export function usePlaces(search: AreaSearch | null, category: Category | null) {
  // 같은 조건이면 다시 요청하지 않도록 요청 키를 만든다
  const key = search
    ? [
        f(search.rect.west),
        f(search.rect.south),
        f(search.rect.east),
        f(search.rect.north),
        search.origin.lat.toFixed(5),
        search.origin.lng.toFixed(5),
        category ?? "",
      ].join(",")
    : null;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!key || !search) return;
    const controller = new AbortController();
    const { rect, origin } = search;
    const query = new URLSearchParams({
      rect: [rect.west, rect.south, rect.east, rect.north].join(","),
      lat: String(origin.lat),
      lng: String(origin.lng),
    });
    if (category) query.set("category", category);

    fetch(`/api/places?${query}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "음식점을 불러오지 못했어요.");
        const data = body as PlacesResponse;
        setResult({
          key,
          places: data.places,
          total: data.total,
          truncated: !!data.truncated,
          error: null,
        });
      })
      .catch((e: Error) => {
        if (controller.signal.aborted) return;
        setResult({ key, places: [], total: 0, truncated: false, error: e.message });
      });

    return () => controller.abort();
    // key가 범위·기준 위치·카테고리를 모두 담고 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = result?.key === key ? result : null;
  return {
    places: current?.places ?? [],
    total: current?.total ?? 0,
    truncated: current?.truncated ?? false,
    error: current?.error ?? null,
    loading: key !== null && current === null,
  };
}
