"use client";

import { useEffect, useRef, useState } from "react";
import { loadKakaoMaps } from "@/lib/kakao-loader";
import { DEFAULT_LOCATION } from "@/lib/constants";

type Props = {
  center?: { lat: number; lng: number };
  /** 1(가까이) ~ 14(멀리) */
  level?: number;
  className?: string;
};

export default function KakaoMap({ center = DEFAULT_LOCATION, level = 4, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<kakao.maps.Map | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 지도 생성 (최초 1회)
  useEffect(() => {
    let cancelled = false;

    loadKakaoMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current || mapRef.current) return;
        const position = new maps.LatLng(center.lat, center.lng);
        mapRef.current = new maps.Map(containerRef.current, { center: position, level });
        new maps.Marker({ position, map: mapRef.current });
      })
      .catch((e: Error) => !cancelled && setError(e.message));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // center가 바뀌면 지도 이동
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.kakao) return;
    map.setCenter(new window.kakao.maps.LatLng(center.lat, center.lng));
  }, [center.lat, center.lng]);

  return (
    <div className={`relative ${className ?? ""}`}>
      <div ref={containerRef} className="h-full w-full" />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-neutral-100 p-4 text-center text-sm text-red-600 dark:bg-neutral-900">
          {error}
        </div>
      )}
    </div>
  );
}
