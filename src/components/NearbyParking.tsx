"use client";

import { useEffect, useState } from "react";
import { formatDistance } from "@/lib/format";
import type { Place, PlacesResponse } from "@/lib/types";

type Props = { lat: number; lng: number };

/** 카카오맵 길찾기 링크 (현재 위치 → 목적지) */
export function kakaoRouteUrl(p: { name: string; lat: number; lng: number }) {
  return `https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.lat},${p.lng}`;
}

type State = { key: string; places: Place[]; error: string | null };

/** 기준 위치 근처 주차장 목록 + 길찾기 링크 */
export default function NearbyParking({ lat, lng }: Props) {
  const key = `${lat},${lng}`;
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/parking?lat=${lat}&lng=${lng}&radius=500`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "주차장을 불러오지 못했어요.");
        setState({ key, places: (body as PlacesResponse).places.slice(0, 5), error: null });
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setState({ key, places: [], error: e.message });
      });
    return () => controller.abort();
  }, [key, lat, lng]);

  const current = state?.key === key ? state : null;
  if (!current) return <p className="text-sm text-neutral-500">근처 주차장을 찾는 중…</p>;
  if (current.error) return <p className="text-sm text-red-600">{current.error}</p>;
  if (current.places.length === 0) {
    return <p className="text-sm text-neutral-500">반경 500m 안에 등록된 주차장이 없어요.</p>;
  }

  return (
    <ul className="space-y-1.5">
      {current.places.map((p) => (
        <li key={p.id} className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate">
            🅿️ {p.name}
            {p.category === "공영주차장" && (
              <span className="ml-1 rounded bg-blue-100 px-1 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                공영
              </span>
            )}
          </span>
          <span className="shrink-0 text-neutral-500">{formatDistance(p.distance)}</span>
          <a
            href={kakaoRouteUrl(p)}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-md border border-neutral-300 px-2 py-0.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            길찾기
          </a>
        </li>
      ))}
    </ul>
  );
}
