// 서버 전용: 가게 주차 가능 자동 확인 (같은 건물 주차장 → 구글 parkingOptions)
import { cacheLife } from "next/cache";
import { googleParking } from "./google-places";
import { findBuildingParking } from "./kakao-local";
import type { ParkingCheck } from "./types";

/** 같은 가게는 하루 동안 캐시 (카카오·구글 호출량 절약) */
export async function checkParking(place: {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}): Promise<ParkingCheck> {
  "use cache";
  cacheLife("days");

  // 1. 무료: 같은 주소의 주차장
  const lot = await findBuildingParking(place);
  if (lot) {
    return {
      status: "building",
      source: "building",
      lot: { name: lot.name, lat: lot.lat, lng: lot.lng },
    };
  }

  // 2. 유료: 구글 (키가 없으면 건너뜀)
  const google = await googleParking(place);
  if (google.status === "yes") return { status: "yes", source: "google", options: google.options };
  if (google.status === "no") return { status: "no", source: "google" };
  return { status: "unknown", source: null };
}
