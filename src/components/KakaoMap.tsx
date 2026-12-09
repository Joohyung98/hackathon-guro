"use client";

import { useEffect, useRef, useState } from "react";
import { loadKakaoMaps } from "@/lib/kakao-loader";
import type { LatLng, Place } from "@/lib/types";

type Props = {
  /** 지도 중심. 새 객체가 들어오면 그 위치로 부드럽게 이동한다. */
  center: LatLng;
  /** 내 위치 (파란 점으로 표시). 없으면 표시하지 않음 */
  myLocation?: LatLng | null;
  /** 마커로 표시할 음식점 */
  places?: Place[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** 도착지 (🏁로 표시) */
  destination?: LatLng | null;
  /** 검색 반경을 원으로 표시 (기준 위치 + 반경 m) */
  searchArea?: { center: LatLng; radius: number } | null;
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

function createFlag() {
  const el = document.createElement("div");
  el.className = "text-3xl drop-shadow-md";
  el.textContent = "🏁";
  el.title = "도착지";
  return el;
}

function createLabel(text: string) {
  const el = document.createElement("div");
  el.className =
    "mb-12 max-w-48 truncate rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-white shadow-lg";
  el.textContent = text;
  return el;
}

export default function KakaoMap({
  center,
  myLocation,
  places = [],
  selectedId,
  onSelect,
  searchArea,
  destination,
  level = 4,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<kakao.maps.Map | null>(null);
  const [error, setError] = useState<string | null>(null);
  const markersRef = useRef(new Map<string, kakao.maps.Marker>());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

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

  // 컨테이너 크기가 바뀌면(모바일 회전, 레이아웃 변경) 지도를 다시 그림
  useEffect(() => {
    if (!map || !containerRef.current) return;
    const observer = new ResizeObserver(() => map.relayout());
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [map]);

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

  // 도착지 표시
  useEffect(() => {
    if (!map || !destination) return;
    const overlay = new kakao.maps.CustomOverlay({
      position: new kakao.maps.LatLng(destination.lat, destination.lng),
      content: createFlag(),
      map,
      xAnchor: 0.2,
      yAnchor: 1,
      zIndex: 20,
    });
    return () => overlay.setMap(null);
  }, [map, destination]);

  // 검색 반경 원
  const areaLat = searchArea?.center.lat;
  const areaLng = searchArea?.center.lng;
  const areaRadius = searchArea?.radius;
  useEffect(() => {
    if (!map || areaLat === undefined || areaLng === undefined || !areaRadius) return;
    const circle = new kakao.maps.Circle({
      center: new kakao.maps.LatLng(areaLat, areaLng),
      radius: areaRadius,
      map,
      strokeWeight: 2,
      strokeColor: "#f59e0b",
      strokeOpacity: 0.8,
      strokeStyle: "dash",
      fillColor: "#f59e0b",
      fillOpacity: 0.06,
    });
    return () => circle.setMap(null);
  }, [map, areaLat, areaLng, areaRadius]);

  // 음식점 마커 표시 + 전체가 보이도록 지도 범위 맞춤
  useEffect(() => {
    if (!map) return;
    const markers = markersRef.current;
    const bounds = new kakao.maps.LatLngBounds();
    // 검색 기준점(내 위치 또는 도착지)도 함께 보이게. 도착지 검색 중에는 내 위치를 넣지 않는다
    const anchor = searchArea?.center ?? myLocation;
    if (anchor) bounds.extend(new kakao.maps.LatLng(anchor.lat, anchor.lng));

    for (const place of places) {
      const position = new kakao.maps.LatLng(place.lat, place.lng);
      const marker = new kakao.maps.Marker({ position, map, title: place.name });
      kakao.maps.event.addListener(marker, "click", () => onSelectRef.current?.(place.id));
      markers.set(place.id, marker);
      bounds.extend(position);
    }
    if (places.length > 0) map.setBounds(bounds, 40, 40, 40, 40);

    return () => {
      markers.forEach((m) => m.setMap(null));
      markers.clear();
    };
    // 위치가 바뀔 때마다 범위를 다시 맞추지 않도록 places만 본다 (기준점이 바뀌면 places도 새로 온다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, places]);

  // 선택된 음식점: 지도 이동 + 이름 말풍선 + 마커를 맨 위로
  useEffect(() => {
    if (!map || !selectedId) return;
    const place = places.find((p) => p.id === selectedId);
    if (!place) return;

    const position = new kakao.maps.LatLng(place.lat, place.lng);
    map.panTo(position);
    const marker = markersRef.current.get(selectedId);
    marker?.setZIndex(100);
    const label = new kakao.maps.CustomOverlay({
      position,
      content: createLabel(place.name),
      map,
      yAnchor: 1,
      zIndex: 101,
    });

    return () => {
      label.setMap(null);
      marker?.setZIndex(0);
    };
  }, [map, places, selectedId]);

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
