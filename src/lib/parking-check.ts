// 서버 전용: 가게 주차 가능 자동 확인 (같은 건물 주차장)
import { cacheLife } from "next/cache";
import { findBuildingParking } from "./kakao-local";
import type { ParkingCheck } from "./types";

/** 같은 가게는 하루 동안 캐시 (카카오 호출량 절약) */
export async function checkParking(place: {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}): Promise<ParkingCheck> {
  "use cache";
  cacheLife("days");

  // 가게와 주소가 같은 주차장 = 같은 건물 주차장
  const lot = await findBuildingParking(place);
  if (lot) return { status: "building", lot: { name: lot.name, lat: lot.lat, lng: lot.lng } };
  return { status: "unknown" };
}
