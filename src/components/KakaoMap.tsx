"use client";

import { useEffect, useRef, useState } from "react";
import { kakaoRouteUrl } from "@/components/NearbyParking";
import { formatDistance } from "@/lib/format";
import { loadKakaoMaps } from "@/lib/kakao-loader";
import type { LatLng, Place, Rect } from "@/lib/types";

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
  /** true면 가게 마커가 모두 보이게 범위를 맞춘다 (내 맛집). 메인은 지도 화면이 검색 범위라 맞추지 않음 */
  fitToPlaces?: boolean;
  /**
   * 지도가 멈출 때마다 지금 화면 범위.
   * reason: center(center prop으로 이동·처음), user(손으로 끌기·확대), app(가게 선택 등 앱이 움직임)
   */
  onViewChange?: (view: { rect: Rect; reason: "center" | "user" | "app" }) => void;
  /** 1(가까이) ~ 14(멀리) */
  /** "auto": 좁은 화면(휴대폰)은 한 단계 넓게(5), 그 외 4 */
  level?: number | "auto";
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
  fitToPlaces = false,
  onViewChange,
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
  const clustererRef = useRef<kakao.maps.MarkerClusterer | null>(null);
  const onSelectRef = useRef(onSelect);
  const callbacksRef = useRef({ onMapClick, onConfirmPoint, onCancelPoint, onViewChange });
  useEffect(() => {
    onSelectRef.current = onSelect;
    callbacksRef.current = { onMapClick, onConfirmPoint, onCancelPoint, onViewChange };
  });

  // 지도가 왜 움직였는지 기억했다가 멈출 때(idle) 알린다. center 이동이 가장 우선
  const moveRef = useRef<"center" | "app" | null>("center"); // 처음 그려질 때 = center
  const userMovedRef = useRef(false);
  const markMove = (kind: "center" | "app") => {
    if (moveRef.current !== "center") moveRef.current = kind;
  };
  const emitView = (m: kakao.maps.Map) => {
    const b = m.getBounds();
    const sw = b.getSouthWest();
    const ne = b.getNorthEast();
    const reason = moveRef.current ?? (userMovedRef.current ? "user" : "app");
    moveRef.current = null;
    userMovedRef.current = false;
    callbacksRef.current.onViewChange?.({
      rect: { west: sw.getLng(), south: sw.getLat(), east: ne.getLng(), north: ne.getLat() },
      reason,
    });
  };

  // 지도 생성 (최초 1회)
  useEffect(() => {
    let cancelled = false;

    loadKakaoMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        setMap(
          new maps.Map(containerRef.current, {
            center: new maps.LatLng(center.lat, center.lng),
            level: level === "auto" ? (containerRef.current.clientWidth < 600 ? 5 : 4) : level,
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

  // 손으로 끌기·두 손가락 확대·휠 확대를 직접 감지 (카카오 이벤트를 놓쳐도 "다시 검색" 버튼이 뜨도록)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const downs = new Map<number, { x: number; y: number }>();
    const onDown = (e: PointerEvent) => {
      downs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (downs.size > 1) userMovedRef.current = true; // 두 손가락
    };
    const onMove = (e: PointerEvent) => {
      const d = downs.get(e.pointerId);
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) userMovedRef.current = true;
    };
    const onEnd = (e: PointerEvent) => downs.delete(e.pointerId);
    const onWheel = () => (userMovedRef.current = true);
    el.addEventListener("pointerdown", onDown, true);
    el.addEventListener("pointermove", onMove, true);
    el.addEventListener("pointerup", onEnd, true);
    el.addEventListener("pointercancel", onEnd, true);
    el.addEventListener("wheel", onWheel, { capture: true, passive: true });
    return () => {
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointermove", onMove, true);
      el.removeEventListener("pointerup", onEnd, true);
      el.removeEventListener("pointercancel", onEnd, true);
      el.removeEventListener("wheel", onWheel, true);
    };
  }, []);

  // 지도 멈춤(idle) 알림: 손으로 끌거나 확대·축소했는지 구분
  useEffect(() => {
    if (!map) return;
    const onDrag = () => (userMovedRef.current = true);
    const onZoom = () => {
      if (!moveRef.current) userMovedRef.current = true;
    };
    const onIdle = () => emitView(map);
    kakao.maps.event.addListener(map, "dragstart", onDrag);
    kakao.maps.event.addListener(map, "zoom_changed", onZoom);
    kakao.maps.event.addListener(map, "idle", onIdle);
    return () => {
      kakao.maps.event.removeListener(map, "dragstart", onDrag);
      kakao.maps.event.removeListener(map, "zoom_changed", onZoom);
      kakao.maps.event.removeListener(map, "idle", onIdle);
    };
    // emitView는 ref만 쓴다
  }, [map]);

  // 마커 묶음 (가까운 마커를 숫자 원으로, 확대하면 풀림)
  useEffect(() => {
    if (!map) return;
    const clusterer = new kakao.maps.MarkerClusterer({
      map,
      averageCenter: true,
      minLevel: 3,
      gridSize: 50,
    });
    clustererRef.current = clusterer;
    return () => {
      clusterer.clear();
      clustererRef.current = null;
    };
  }, [map]);

  // 선택을 해제하면(뒤로 가기·다시 누름) 선택 전 화면으로 복귀
  // (center 이동보다 먼저 선언: 같은 순간 위치를 바꾸면 center 이동이 이긴다)
  const prevSelectedRef = useRef(selectedId);
  const viewBeforeSelectRef = useRef<{ center: kakao.maps.LatLng; level: number } | null>(null);
  useEffect(() => {
    const prev = prevSelectedRef.current;
    prevSelectedRef.current = selectedId;
    if (!map) return;
    if (!prev && selectedId) {
      viewBeforeSelectRef.current = { center: map.getCenter(), level: map.getLevel() };
    } else if (prev && !selectedId && viewBeforeSelectRef.current) {
      const view = viewBeforeSelectRef.current;
      viewBeforeSelectRef.current = null;
      markMove("app");
      map.setLevel(view.level);
      map.setCenter(view.center);
    }
  }, [map, selectedId]);

  // center가 바뀌면 지도 이동 (이미 그 자리면 바로 화면 범위를 알림)
  useEffect(() => {
    if (!map) return;
    const target = new kakao.maps.LatLng(center.lat, center.lng);
    const now = map.getCenter();
    moveRef.current = "center";
    // 거의 같은 자리(약 1m 이내)면 지도가 멈춤(idle)을 알리지 않으므로 바로 알림
    if (Math.abs(now.getLat() - center.lat) < 1e-5 && Math.abs(now.getLng() - center.lng) < 1e-5) {
      map.setCenter(target);
      emitView(map);
      return;
    }
    map.panTo(target);
    // 혹시 idle이 오지 않으면 잠시 뒤 직접 알림
    const timer = setTimeout(() => {
      if (moveRef.current === "center") emitView(map);
    }, 1500);
    return () => clearTimeout(timer);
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
      if (x < edge || x > el.clientWidth - edge || y < 140) {
        markMove("app");
        map.panTo(position);
      }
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

  // 음식점 마커 (묶음에 넣어 표시). 내 맛집은 전체가 보이게 범위 맞춤
  useEffect(() => {
    const clusterer = clustererRef.current;
    if (!map || !clusterer) return;
    const markers = markersRef.current;
    const list: kakao.maps.Marker[] = [];
    for (const place of places) {
      const marker = new kakao.maps.Marker({
        position: new kakao.maps.LatLng(place.lat, place.lng),
        title: place.name,
      });
      kakao.maps.event.addListener(marker, "click", () => onSelectRef.current?.(place.id));
      markers.set(place.id, marker);
      list.push(marker);
    }
    clusterer.addMarkers(list);
    // 새 검색 결과가 오면 이전 선택 화면으로 돌아가지 않는다
    viewBeforeSelectRef.current = null;

    if (fitToPlaces && places.length > 0) {
      const bounds = new kakao.maps.LatLngBounds();
      if (myLocation) bounds.extend(new kakao.maps.LatLng(myLocation.lat, myLocation.lng));
      places.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)));
      markMove("app");
      map.setBounds(bounds, 40, 40, 40, 40);
    }

    return () => {
      clusterer.removeMarkers(list);
      list.forEach((m) => m.setMap(null));
      markers.clear();
    };
    // 위치가 바뀔 때마다 범위를 다시 맞추지 않도록 places만 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, places]);

  const selectedPlace = selectedId ? places.find((p) => p.id === selectedId) : undefined;
  const parkingMode = !!selectedPlace && parkingSpots !== null;

  // 주차 모드: 선택한 가게 외 마커 숨김 (해제되면 다시 표시)
  // 마커 효과보다 뒤에 선언해야 마커를 새로 만든 뒤 숨긴다
  useEffect(() => {
    const clusterer = clustererRef.current;
    if (!map || !clusterer || !parkingMode || !selectedId) return;
    const markers = markersRef.current;
    const others = [...markers].filter(([id]) => id !== selectedId).map(([, m]) => m);
    clusterer.removeMarkers(others);
    return () => {
      // 정리 시점에 남아 있는 마커만 다시 넣는다 (places가 바뀌어 지워진 마커는 이미 비어 있음)
      const remaining = [...markers].filter(([id]) => id !== selectedId).map(([, m]) => m);
      clusterer.addMarkers(remaining);
    };
  }, [map, places, parkingMode, selectedId]);

  // 주차 모드: 근처 주차장 🅿️ + 가게와 주차장이 모두 보이게 범위 맞춤
  useEffect(() => {
    if (!map || !parkingMode || !selectedPlace || !parkingSpots) return;
    const position = new kakao.maps.LatLng(selectedPlace.lat, selectedPlace.lng);
    if (parkingSpots.length === 0) {
      markMove("app");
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
    markMove("app");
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
    if (!parkingMode) {
      markMove("app");
      map.panTo(position);
    }
    // 선택한 마커는 묶음에서 빼서 항상 보이게
    const markers = markersRef.current;
    const marker = markers.get(selectedId);
    const clusterer = clustererRef.current;
    if (marker) {
      clusterer?.removeMarker(marker);
      marker.setMap(map);
      marker.setZIndex(100);
    }
    const label = new kakao.maps.CustomOverlay({
      position,
      content: createLabel(place.name),
      map,
      yAnchor: 1,
      zIndex: 101,
    });

    return () => {
      label.setMap(null);
      if (marker && markers.get(selectedId) === marker) {
        marker.setZIndex(0);
        marker.setMap(null);
        clusterer?.addMarker(marker);
      }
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
