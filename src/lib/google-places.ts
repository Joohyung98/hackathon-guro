// 서버 전용: 구글 Places API (New). GOOGLE_PLACES_API_KEY는 NEXT_PUBLIC_ 접두사가 없어 브라우저로 노출되지 않는다.
// parkingOptions 필드는 Enterprise + Atmosphere 등급(유료)이라 꼭 필요한 가게만 호출한다.

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = "places.displayName,places.location,places.parkingOptions";
/** 카카오 위치와 이 거리(m) 안이어야 같은 가게로 본다 */
const MATCH_DISTANCE = 200;

type ParkingOptions = Partial<
  Record<
    | "freeParkingLot"
    | "paidParkingLot"
    | "freeStreetParking"
    | "paidStreetParking"
    | "valetParking"
    | "freeGarageParking"
    | "paidGarageParking",
    boolean
  >
>;

const OPTION_LABELS: Record<keyof ParkingOptions, string> = {
  freeParkingLot: "무료 주차장",
  paidParkingLot: "유료 주차장",
  freeGarageParking: "무료 주차건물",
  paidGarageParking: "유료 주차건물",
  freeStreetParking: "무료 노상주차",
  paidStreetParking: "유료 노상주차",
  valetParking: "발레파킹",
};

type SearchTextResponse = {
  places?: {
    displayName?: { text: string };
    location?: { latitude: number; longitude: number };
    parkingOptions?: ParkingOptions;
  }[];
};

export type GoogleParking =
  /** 키가 없어 확인하지 않음 */
  | { status: "skipped" }
  /** 같은 가게를 못 찾았거나 주차 정보가 없음 */
  | { status: "unknown" }
  | { status: "yes"; options: string[] }
  | { status: "no" };

/** 두 좌표 사이 거리(m), 짧은 거리용 근사 */
function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = (((b.lng - a.lng) * Math.PI) / 180) * Math.cos((a.lat * Math.PI) / 180);
  return R * Math.sqrt(dLat * dLat + dLng * dLng);
}

export function hasGoogleKey() {
  return !!process.env.GOOGLE_PLACES_API_KEY;
}

/** "가게명 + 주소"로 구글에서 같은 가게를 찾아 주차 정보를 읽는다 */
export async function googleParking(place: {
  name: string;
  address: string;
  lat: number;
  lng: number;
}): Promise<GoogleParking> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return { status: "skipped" };

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: `${place.name} ${place.address}`,
      languageCode: "ko",
      regionCode: "KR",
      pageSize: 1,
      locationBias: {
        circle: { center: { latitude: place.lat, longitude: place.lng }, radius: MATCH_DISTANCE },
      },
    }),
  });
  if (!res.ok) {
    // 키 오류·한도 초과 등: 앱이 멈추지 않게 "모름"으로 처리하고 로그만 남김
    console.error("[google-places]", res.status, (await res.text()).slice(0, 300));
    return { status: "unknown" };
  }

  const body = (await res.json()) as SearchTextResponse;
  const found = body.places?.[0];
  if (!found?.location) return { status: "unknown" };
  const far =
    distanceMeters(place, { lat: found.location.latitude, lng: found.location.longitude }) >
    MATCH_DISTANCE;
  const options = found.parkingOptions;
  if (far || !options || Object.keys(options).length === 0) return { status: "unknown" };

  const available = (Object.keys(OPTION_LABELS) as (keyof ParkingOptions)[]).filter(
    (k) => options[k],
  );
  return available.length > 0
    ? { status: "yes", options: available.map((k) => OPTION_LABELS[k]) }
    : { status: "no" };
}
