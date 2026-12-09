"use client";

import { useEffect, useState } from "react";
import { useParkingStatus } from "@/hooks/useParkingStatus";
import { canPark } from "@/lib/parking-auto";
import type { Place, PlacesResponse } from "@/lib/types";

export const PARKING_RADIUS = 500;
const LIMIT = 5;

/** 같은 위치는 한 번만 요청 (상세 목록과 지도가 같이 씀) */
const cache = new Map<string, Promise<Place[]>>();

function fetchParking(lat: number, lng: number): Promise<Place[]> {
  const key = `${lat},${lng}`;
  let promise = cache.get(key);
  if (!promise) {
    promise = fetch(`/api/parking?lat=${lat}&lng=${lng}&radius=${PARKING_RADIUS}`).then(
      async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "주차장을 불러오지 못했어요.");
        return (body as PlacesResponse).places.slice(0, LIMIT);
      },
    );
    // 실패한 요청은 캐시에서 빼서 다음에 다시 시도
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return promise;
}

type State = { key: string; places: Place[]; error: string | null };

/** 기준 위치 근처 주차장 (가까운 5곳). target이 없으면 요청하지 않는다 */
export function useNearbyParking(target: { lat: number; lng: number } | null | undefined) {
  const key = target ? `${target.lat},${target.lng}` : null;
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!target || !key) return;
    let cancelled = false;
    fetchParking(target.lat, target.lng)
      .then((places) => !cancelled && setState({ key, places, error: null }))
      .catch((e: Error) => !cancelled && setState({ key, places: [], error: e.message }));
    return () => {
      cancelled = true;
    };
    // key가 같으면 같은 위치
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = key && state?.key === key ? state : null;
  return {
    places: current?.places ?? null,
    error: current?.error ?? null,
    loading: key !== null && current === null,
  };
}

const NO_SPOTS: Place[] = [];

/**
 * 지도 "주차 모드"에 넘길 주차장 목록.
 * 선택한 가게가 주차 불가·모름이면 (직접 표시·자동 확인 모두 반영) 근처 주차장(불러오는 중엔 빈 배열), 아니면 null.
 */
export function useParkingFocus(places: Place[], selectedId: string | null) {
  const selected = selectedId ? places.find((p) => p.id === selectedId) : undefined;
  const status = useParkingStatus(selected);
  const needsParking = !!selected && !canPark(status);
  const { places: spots } = useNearbyParking(needsParking ? selected : null);
  if (!needsParking) return null;
  return spots ?? NO_SPOTS;
}
