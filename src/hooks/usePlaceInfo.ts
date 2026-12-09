"use client";

import { useSyncExternalStore } from "react";
import { getServerSnapshot, getSnapshot, subscribe, updatePlaceInfo } from "@/lib/place-info";

/** 음식점별 사진·메뉴·주차 정보 전체 (Map: 장소 ID → 정보) */
export function usePlaceInfos() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function usePlaceInfo(id: string) {
  const all = usePlaceInfos();
  return { info: all.get(id), update: (patch: Parameters<typeof updatePlaceInfo>[1]) => updatePlaceInfo(id, patch) };
}
