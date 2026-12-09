"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LatLng } from "@/lib/types";

export type LocationStatus = "loading" | "success" | "denied" | "unavailable";

type Options = {
  /** 위치를 새로 받을 때마다 호출 */
  onLocate?: (location: LatLng) => void;
};

/** 브라우저 위치 권한으로 현재 위치를 가져온다. 실패하면 location은 null. */
export function useCurrentLocation({ onLocate }: Options = {}) {
  const [location, setLocation] = useState<LatLng | null>(null);
  const [status, setStatus] = useState<LocationStatus>("loading");

  const onLocateRef = useRef(onLocate);
  useEffect(() => {
    onLocateRef.current = onLocate;
  });

  // 결과는 모두 콜백(비동기)에서 반영
  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      queueMicrotask(() => setStatus("unavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLocation(next);
        setStatus("success");
        onLocateRef.current?.(next);
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  // 처음 화면에 들어오면 자동으로 요청
  useEffect(() => {
    locate();
  }, [locate]);

  /** 버튼 등에서 다시 요청 */
  const request = useCallback(() => {
    setStatus("loading");
    locate();
  }, [locate]);

  return { location, status, request };
}
