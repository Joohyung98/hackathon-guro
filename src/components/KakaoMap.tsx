"use client";

import { useEffect, useRef, useState } from "react";
import { loadKakaoMaps } from "@/lib/kakao-loader";
import type { LatLng } from "@/lib/types";

type Props = {
  /** 지도 중심. 새 객체가 들어오면 그 위치로 부드럽게 이동한다. */
  center: LatLng;
  /** 내 위치 (파란 점으로 표시). 없으면 표시하지 않음 */
  myLocation?: LatLng | null;
  /** 1(가까이) ~ 14(멀리) */
  level?: number;
  className?: string;
};

function createMyLocationDot() {
  const el = document.createElement("div");
  el.className =
    "h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-[0_0_0_6px_rgba(59,130,246,0.25)]";
  el.title = "내 위치";
  return el;
}

export default function KakaoMap({ center, myLocation, level = 4, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<kakao.maps.Map | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 지도 생성 (최초 1회)
  useEffect(() => {
    let cancelled = false;

    loadKakaoMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        setMap(
          new maps.Map(containerRef.current, {
            center: new maps.LatLng(center.lat, center.lng),
            level,
          }),
        );
      })
      .catch((e: Error) => !cancelled && setError(e.message));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // center가 바뀌면 지도 이동
  useEffect(() => {
    if (!map) return;
    map.panTo(new kakao.maps.LatLng(center.lat, center.lng));
  }, [map, center]);

  // 내 위치 표시
  useEffect(() => {
    if (!map || !myLocation) return;
    const overlay = new kakao.maps.CustomOverlay({
      position: new kakao.maps.LatLng(myLocation.lat, myLocation.lng),
      content: createMyLocationDot(),
      map,
      zIndex: 10,
    });
    return () => overlay.setMap(null);
  }, [map, myLocation]);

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
