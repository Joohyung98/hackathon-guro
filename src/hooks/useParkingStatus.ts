"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePlaceInfos } from "@/hooks/usePlaceInfo";
import {
  effectiveParking,
  parkingAutoStore,
  saveParkingCheck,
  toCheckMap,
} from "@/lib/parking-auto";
import type { ParkingCheck, Place } from "@/lib/types";

/** 자동 확인 결과 전체 (Map: 장소 ID → 결과) */
export function useParkingChecks() {
  const list = useSyncExternalStore(
    parkingAutoStore.subscribe,
    parkingAutoStore.getSnapshot,
    parkingAutoStore.getServerSnapshot,
  );
  return toCheckMap(list);
}

// 같은 가게는 동시에 한 번만 요청
const inflight = new Map<string, Promise<void>>();

function requestCheck(place: Place) {
  if (inflight.has(place.id)) return;
  const params = new URLSearchParams({
    id: place.id,
    name: place.name,
    address: place.address,
    lat: String(place.lat),
    lng: String(place.lng),
  });
  const p = fetch(`/api/parking-check?${params}`)
    .then(async (res) => {
      if (!res.ok) return; // 실패하면 저장하지 않음 → 다음에 다시 시도
      saveParkingCheck(place.id, (await res.json()) as ParkingCheck);
    })
    .catch(() => {})
    .finally(() => inflight.delete(place.id));
  inflight.set(place.id, p);
}

/**
 * 가게의 주차 상태 (직접 고른 값 > 자동 확인).
 * enabled이고 아직 자동 확인 결과가 없으면 서버에 확인을 요청한다.
 */
export function useParkingStatus(place: Place | null | undefined, enabled = true) {
  const infos = usePlaceInfos();
  const checks = useParkingChecks();
  const manual = place ? infos.get(place.id)?.parking : undefined;
  const auto = place ? checks.get(place.id) : undefined;
  const needsCheck = !!place && enabled && !manual && !auto;

  useEffect(() => {
    if (needsCheck && place) requestCheck(place);
    // place.id가 같으면 같은 가게
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsCheck, place?.id]);

  return {
    ...effectiveParking(manual, auto),
    /** 자동 확인 중 */
    checking: needsCheck,
  };
}
