"use client";

import { useEffect, useState } from "react";
import type { LatLng, Place, PlacesResponse } from "@/lib/types";

type Result = {
  key: string;
  places: Place[];
  total: number;
  error: string | null;
};

/** origin 주변 radius(m) 안의 음식점을 /api/places에서 가져온다. origin이 null이면 기다린다. */
export function usePlaces(origin: LatLng | null, radius: number) {
  // 같은 위치·반경이면 다시 요청하지 않도록 요청 키를 만든다
  const key = origin ? `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)},${radius}` : null;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!key || !origin) return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      lat: String(origin.lat),
      lng: String(origin.lng),
      radius: String(radius),
    });

    fetch(`/api/places?${query}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "음식점을 불러오지 못했어요.");
        const data = body as PlacesResponse;
        setResult({ key, places: data.places, total: data.total, error: null });
      })
      .catch((e: Error) => {
        if (controller.signal.aborted) return;
        setResult({ key, places: [], total: 0, error: e.message });
      });

    return () => controller.abort();
    // key가 origin·radius를 모두 담고 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = result?.key === key ? result : null;
  return {
    places: current?.places ?? [],
    total: current?.total ?? 0,
    error: current?.error ?? null,
    loading: key !== null && current === null,
  };
}
