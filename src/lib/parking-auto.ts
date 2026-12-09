"use client";

import { createLocalStore } from "./local-store";
import type { ParkingCheck, PlaceInfo } from "./types";

/** 자동 확인 결과는 30일 동안 다시 묻지 않는다 */
const TTL = 30 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 1000;

type Entry = { id: string; check: ParkingCheck; checkedAt: number };

export const parkingAutoStore = createLocalStore<Entry>("parking-auto");

// 같은 배열이면 같은 Map (렌더링마다 새로 만들지 않음)
let lastList: Entry[] | null = null;
let lastMap = new Map<string, ParkingCheck>();
export function toCheckMap(list: Entry[]) {
  if (list !== lastList) {
    const now = Date.now();
    lastList = list;
    lastMap = new Map(list.filter((e) => now - e.checkedAt < TTL).map((e) => [e.id, e.check]));
  }
  return lastMap;
}

export function saveParkingCheck(id: string, check: ParkingCheck) {
  parkingAutoStore.update((list) =>
    [{ id, check, checkedAt: Date.now() }, ...list.filter((e) => e.id !== id)].slice(
      0,
      MAX_ENTRIES,
    ),
  );
}

/** 화면에 보여줄 주차 상태: 직접 고른 값 > 자동 확인 결과 */
export type EffectiveParking = {
  /** yes·building이면 "주차 가능"으로 취급 (지도 주차 모드 아님) */
  kind: "yes" | "building" | "no" | "unknown";
  source: "manual" | "google" | "building" | null;
  options?: string[];
  lot?: ParkingCheck["lot"];
};

export function effectiveParking(
  manual: PlaceInfo["parking"],
  auto: ParkingCheck | undefined,
): EffectiveParking {
  if (manual) return { kind: manual, source: "manual" };
  if (!auto) return { kind: "unknown", source: null };
  return { kind: auto.status, source: auto.source, options: auto.options, lot: auto.lot };
}

export const canPark = (p: EffectiveParking) => p.kind === "yes" || p.kind === "building";
