// 카카오맵 SDK 중 이 프로젝트에서 쓰는 부분만 최소한으로 타입 선언
declare namespace kakao.maps {
  class LatLng {
    constructor(lat: number, lng: number);
    getLat(): number;
    getLng(): number;
  }

  class LatLngBounds {
    constructor();
    extend(latlng: LatLng): void;
    isEmpty(): boolean;
    getSouthWest(): LatLng;
    getNorthEast(): LatLng;
  }

  interface MapOptions {
    center: LatLng;
    level?: number;
  }

  class Map {
    constructor(container: HTMLElement, options: MapOptions);
    setCenter(latlng: LatLng): void;
    panTo(latlng: LatLng): void;
    getCenter(): LatLng;
    setLevel(level: number): void;
    getLevel(): number;
    setBounds(
      bounds: LatLngBounds,
      paddingTop?: number,
      paddingRight?: number,
      paddingBottom?: number,
      paddingLeft?: number,
    ): void;
    relayout(): void;
    getProjection(): MapProjection;
    getBounds(): LatLngBounds;
  }

  class Point {
    constructor(x: number, y: number);
  }

  interface MapProjection {
    /** 지도 컨테이너 기준 픽셀 좌표 → 위경도 */
    coordsFromContainerPoint(point: Point): LatLng;
    /** 위경도 → 지도 컨테이너 기준 픽셀 좌표 */
    containerPointFromCoords(latlng: LatLng): { x: number; y: number };
  }

  interface MarkerOptions {
    position: LatLng;
    map?: Map;
    title?: string;
    zIndex?: number;
  }

  class Marker {
    constructor(options: MarkerOptions);
    setMap(map: Map | null): void;
    setZIndex(zIndex: number): void;
  }

  interface CustomOverlayOptions {
    position: LatLng;
    content: HTMLElement | string;
    map?: Map;
    yAnchor?: number;
    xAnchor?: number;
    zIndex?: number;
    clickable?: boolean;
  }

  class CustomOverlay {
    constructor(options: CustomOverlayOptions);
    setMap(map: Map | null): void;
    setPosition(latlng: LatLng): void;
  }

  /** libraries=clusterer */
  interface MarkerClustererOptions {
    map: Map;
    averageCenter?: boolean;
    /** 이 레벨 이상(멀리)일 때만 묶음 */
    minLevel?: number;
    gridSize?: number;
    disableClickZoom?: boolean;
  }

  class MarkerClusterer {
    constructor(options: MarkerClustererOptions);
    addMarker(marker: Marker, nodraw?: boolean): void;
    addMarkers(markers: Marker[], nodraw?: boolean): void;
    removeMarker(marker: Marker, nodraw?: boolean): void;
    removeMarkers(markers: Marker[], nodraw?: boolean): void;
    clear(): void;
  }

  interface CircleOptions {
    center: LatLng;
    radius: number;
    map?: Map;
    strokeWeight?: number;
    strokeColor?: string;
    strokeOpacity?: number;
    strokeStyle?: string;
    fillColor?: string;
    fillOpacity?: number;
  }

  class Circle {
    constructor(options: CircleOptions);
    setMap(map: Map | null): void;
    getBounds(): LatLngBounds;
  }

  namespace event {
    /** 지도 클릭 등 마우스 이벤트 (마커 클릭에는 인자가 없다) */
    interface MouseEvent {
      latLng: LatLng;
    }
    function addListener(target: object, type: string, handler: (e: MouseEvent) => void): void;
    function addListener(target: object, type: string, handler: () => void): void;
    function removeListener(target: object, type: string, handler: (e: MouseEvent) => void): void;
    function removeListener(target: object, type: string, handler: () => void): void;
  }

  function load(callback: () => void): void;
}

interface Window {
  kakao?: typeof kakao;
}
