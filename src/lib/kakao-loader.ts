const SDK_ID = "kakao-maps-sdk";

let loading: Promise<typeof kakao.maps> | null = null;

/** 카카오맵 SDK를 한 번만 불러오고, 준비되면 kakao.maps를 돌려준다. */
export function loadKakaoMaps(): Promise<typeof kakao.maps> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("브라우저에서만 사용할 수 있어요."));
  }
  if (window.kakao?.maps?.LatLng) return Promise.resolve(window.kakao.maps);
  if (loading) return loading;

  const appKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
  if (!appKey) {
    return Promise.reject(new Error("NEXT_PUBLIC_KAKAO_MAP_KEY가 설정되지 않았어요."));
  }

  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = SDK_ID;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&libraries=clusterer&autoload=false`;
    script.async = true;
    script.onload = () => {
      if (!window.kakao?.maps) {
        reject(new Error("카카오맵 SDK를 불러오지 못했어요. 키와 도메인 등록을 확인해 주세요."));
        return;
      }
      window.kakao.maps.load(() => resolve(window.kakao!.maps));
    };
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("카카오맵 SDK를 불러오지 못했어요. 키와 도메인 등록을 확인해 주세요."));
    };
    document.head.appendChild(script);
  });

  return loading;
}
