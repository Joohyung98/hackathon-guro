"use client";

import { useEffect, useRef, useState } from "react";
import { kakaoRouteUrl } from "@/components/NearbyParking";
import { formatDistance } from "@/lib/format";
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
  /**
   * 선택한 가게 근처 주차장. 배열이면(빈 배열 포함) "주차 모드":
   * 선택한 가게 마커만 남기고 주차장을 🅿️로 표시한다. null이면 평소처럼.
   */
  parkingSpots?: Place[] | null;
  /** 지도 빈 곳을 눌렀을 때 (누른 위치) */
  onMapClick?: (point: LatLng) => void;
  /** 지도에서 누른 뒤 아직 확정하지 않은 위치: 📌 + "이 근처 맛집 찾기" 버튼 */
  pendingPoint?: LatLng | null;
  onConfirmPoint?: () => void;
  onCancelPoint?: () => void;
  /** 검색 기준으로 정한 지도 위치 (📌로 표시) */
  pickedPoint?: LatLng | null;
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

function createPin() {
  const el = document.createElement("div");
  el.className = "text-3xl leading-none drop-shadow-md";
  el.textContent = "📌";
  el.title = "지도에서 고른 위치";
  return el;
}

/** 📌 위에 "이 근처 맛집 찾기" + ✕ 말풍선 */
function createPendingPin(onConfirm: () => void, onCancel: () => void) {
  const el = document.createElement("div");
  el.dataset.overlay = "";
  el.className = "flex flex-col items-center";
  const bubble = document.createElement("div");
  bubble.className =
    "mb-1 flex items-center gap-1 rounded-full bg-neutral-900 py-1 pr-1 pl-1 text-sm font-semibold whitespace-nowrap text-white shadow-lg";
  const confirm = document.createElement("button");
  confirm.type = "button";
  confirm.dataset.pickConfirm = "";
  confirm.className = "rounded-full bg-amber-500 px-3 py-1.5 active:scale-95";
  confirm.textContent = "이 근처 맛집 찾기";
  confirm.addEventListener("click", (e) => {
    e.stopPropagation();
    onConfirm();
  });
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.setAttribute("aria-label", "취소");
  cancel.className = "px-2 py-1 text-neutral-300";
  cancel.textContent = "✕";
  cancel.addEventListener("click", (e) => {
    e.stopPropagation();
    onCancel();
  });
  bubble.append(confirm, cancel);
  el.append(bubble, createPin());
  return el;
}

function createLabel(text: string) {
  const el = document.createElement("div");
  el.dataset.overlay = "";
  el.className =
    "mb-12 max-w-48 truncate rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-white shadow-lg";
  el.textContent = text;
  return el;
}

function createParkingPin(spot: Place) {
  const el = document.createElement("a");
  el.href = kakaoRouteUrl(spot);
  el.target = "_blank";
  el.rel = "noreferrer";
  el.title = `${spot.name} 길찾기`;
  el.dataset.parkingPin = spot.id;
  el.className =
    "flex max-w-32 items-center gap-1 rounded-full border-2 border-white bg-blue-600 py-0.5 pr-2 pl-1 text-xs font-semibold whitespace-nowrap text-white shadow-md";
  const icon = document.createElement("span");
  icon.className =
    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-blue-600";
  icon.textContent = "P";
  const text = document.createElement("span");
  text.className = "truncate";
  text.textContent =
    spot.distance !== undefined ? `${spot.name} · ${formatDistance(spot.distance)}` : spot.name;
  el.append(icon, text);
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
  parkingSpots = null,
  onMapClick,
  pendingPoint,
  onConfirmPoint,
  onCancelPoint,
  pickedPoint,
  level = 4,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<kakao.maps.Map | null>(null);
  const [error, setError] = useState<string | null>(null);
  const markersRef = useRef(new Map<string, kakao.maps.Marker>());
  /** 전체 가게가 보이는 범위 (선택 해제 시 복귀용) */
  const allBoundsRef = useRef<kakao.maps.LatLngBounds | null>(null);
  const onSelectRef = useRef(onSelect);
  const callbacksRef = useRef({ onMapClick, onConfirmPoint, onCancelPoint });
  useEffect(() => {
    onSelectRef.current = onSelect;
    callbacksRef.current = { onMapClick, onConfirmPoint, onCancelPoint };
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

  // 지도 빈 곳 클릭 (마커·오버레이 클릭은 지도 클릭으로 오지 않는다)
  useEffect(() => {
    if (!map) return;
    const handler = (e: kakao.maps.event.MouseEvent) =>
      callbacksRef.current.onMapClick?.({ lat: e.latLng.getLat(), lng: e.latLng.getLng() });
    kakao.maps.event.addListener(map, "click", handler);
    return () => kakao.maps.event.removeListener(map, "click", handler);
  }, [map]);

  // 터치 탭: 카카오맵은 터치에서 click을 보내지 않아 직접 감지한다
  // (짧게, 거의 움직이지 않고, 한 손가락으로 누른 경우만. 드래그·확대는 무시)
  useEffect(() => {
    const el = containerRef.current;
    if (!map || !el) return;
    const active = new Set<number>();
    let start: { id: number; x: number; y: number; t: number; multi: boolean } | null = null;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      active.add(e.pointerId);
      if (active.size === 1)
        start = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, multi: false };
      else if (start) start.multi = true;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      active.delete(e.pointerId);
      const s = start;
      if (!s || s.id !== e.pointerId) return;
      start = null;
      const moved = Math.hypot(e.clientX - s.x, e.clientY - s.y);
      if (s.multi || moved > 10 || e.timeStamp - s.t > 500) return;
      // 마커·오버레이(가게 이름, 🅿️, 📌 버튼)를 누른 경우는 제외
      const target = e.target as HTMLElement;
      if (target.closest("a, button, [data-overlay]")) return;
      if (target instanceof HTMLImageElement && target.src.includes("marker")) return;
      const rect = el.getBoundingClientRect();
      const latlng = map
        .getProjection()
        .coordsFromContainerPoint(
          new kakao.maps.Point(e.clientX - rect.left, e.clientY - rect.top),
        );
      callbacksRef.current.onMapClick?.({ lat: latlng.getLat(), lng: latlng.getLng() });
    };
    const onCancel = (e: PointerEvent) => {
      active.delete(e.pointerId);
      if (start?.id === e.pointerId) start = null;
    };
    el.addEventListener("pointerdown", onDown, true);
    el.addEventListener("pointerup", onUp, true);
    el.addEventListener("pointercancel", onCancel, true);
    return () => {
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointerup", onUp, true);
      el.removeEventListener("pointercancel", onCancel, true);
    };
  }, [map]);

  // 확정 전 📌 + 버튼
  useEffect(() => {
    if (!map || !pendingPoint) return;
    const position = new kakao.maps.LatLng(pendingPoint.lat, pendingPoint.lng);
    // 말풍선(가로 약 200px)이 지도 가장자리에서 잘리면 핀이 가운데 오도록 이동
    const el = containerRef.current;
    if (el) {
      const { x, y } = map.getProjection().containerPointFromCoords(position);
      const edge = 110;
      if (x < edge || x > el.clientWidth - edge || y < 140) map.panTo(position);
    }
    const overlay = new kakao.maps.CustomOverlay({
      position,
      content: createPendingPin(
        () => callbacksRef.current.onConfirmPoint?.(),
        () => callbacksRef.current.onCancelPoint?.(),
      ),
      map,
      yAnchor: 1,
      zIndex: 200,
      clickable: true,
    });
    return () => overlay.setMap(null);
  }, [map, pendingPoint]);

  // 검색 기준으로 정한 지도 위치 📌
  useEffect(() => {
    if (!map || !pickedPoint) return;
    const overlay = new kakao.maps.CustomOverlay({
      position: new kakao.maps.LatLng(pickedPoint.lat, pickedPoint.lng),
      content: createPin(),
      map,
      xAnchor: 0.3,
      yAnchor: 1,
      zIndex: 20,
    });
    return () => overlay.setMap(null);
  }, [map, pickedPoint]);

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
    allBoundsRef.current = places.length > 0 ? bounds : null;
    if (places.length > 0) map.setBounds(bounds, 40, 40, 40, 40);

    return () => {
      markers.forEach((m) => m.setMap(null));
      markers.clear();
    };
    // 위치가 바뀔 때마다 범위를 다시 맞추지 않도록 places만 본다 (기준점이 바뀌면 places도 새로 온다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, places]);

  // 선택을 해제하면(뒤로 가기·다시 누름) 전체 가게가 보이는 범위로 복귀
  const prevSelectedRef = useRef(selectedId);
  useEffect(() => {
    const prev = prevSelectedRef.current;
    prevSelectedRef.current = selectedId;
    if (!map || !prev || selectedId || !allBoundsRef.current) return;
    map.setBounds(allBoundsRef.current, 40, 40, 40, 40);
  }, [map, selectedId]);

  const selectedPlace = selectedId ? places.find((p) => p.id === selectedId) : undefined;
  const parkingMode = !!selectedPlace && parkingSpots !== null;

  // 주차 모드: 선택한 가게 외 마커 숨김 (해제되면 다시 표시)
  // 마커 효과보다 뒤에 선언해야 마커를 새로 만든 뒤 숨긴다
  useEffect(() => {
    if (!map || !parkingMode || !selectedId) return;
    const markers = markersRef.current;
    markers.forEach((m, id) => id !== selectedId && m.setMap(null));
    return () => {
      // 정리 시점의 마커만 다시 붙인다 (places가 바뀌어 지워진 마커는 이미 비어 있음)
      markers.forEach((m) => m.setMap(map));
    };
  }, [map, places, parkingMode, selectedId]);

  // 주차 모드: 근처 주차장 🅿️ + 가게와 주차장이 모두 보이게 범위 맞춤
  useEffect(() => {
    if (!map || !parkingMode || !selectedPlace || !parkingSpots) return;
    const position = new kakao.maps.LatLng(selectedPlace.lat, selectedPlace.lng);
    if (parkingSpots.length === 0) {
      map.panTo(position);
      return;
    }
    const bounds = new kakao.maps.LatLngBounds();
    bounds.extend(position);
    const overlays = parkingSpots.map((spot) => {
      const latlng = new kakao.maps.LatLng(spot.lat, spot.lng);
      bounds.extend(latlng);
      return new kakao.maps.CustomOverlay({
        position: latlng,
        content: createParkingPin(spot),
        map,
        xAnchor: 0.1,
        yAnchor: 0.5,
        zIndex: 50,
        clickable: true,
      });
    });
    // 위: 검색창·가게 이름 말풍선, 오른쪽: 🅿️ 라벨이 오른쪽으로 뻗음, 아래: 추천 버튼
    map.setBounds(bounds, 110, 130, 100, 30);
    return () => overlays.forEach((o) => o.setMap(null));
  }, [map, parkingMode, selectedPlace, parkingSpots]);

  // 선택된 음식점: 지도 이동 + 이름 말풍선 + 마커를 맨 위로
  useEffect(() => {
    if (!map || !selectedId) return;
    const place = places.find((p) => p.id === selectedId);
    if (!place) return;

    const position = new kakao.maps.LatLng(place.lat, place.lng);
    // 주차 모드에서는 범위 맞춤이 대신 이동한다
    if (!parkingMode) map.panTo(position);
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
  }, [map, places, selectedId, parkingMode]);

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
