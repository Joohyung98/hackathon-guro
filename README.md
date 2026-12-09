# 오늘 뭐 먹지? 🍚

내 위치 주변 맛집을 지도에서 찾고, 고민될 땐 랜덤으로 골라주고, 마음에 든 곳은 나만의 맛집 지도에 저장하는 웹 서비스.

**배포:** https://hackathon-guro-mauve.vercel.app

## 주요 기능

- 현재 위치 기반 주변 음식점 지도·목록 (위치 권한이 없으면 구로디지털단지역 기준)
- 카테고리(한식·중식·일식·양식·분식·카페·술집) / 반경(300m·500m·1km) 필터
- 🎲 랜덤 추천 "오늘 뭐 먹지?"
- ☆ 즐겨찾기 저장, `/my` 내 맛집 지도 (브라우저 localStorage)
- 📅 `/calendar` 방문 캘린더, 방문 통계(월평균·단골 순위·카테고리 비율), 취향 반영 추천·단골 추천
- 📷 가게 사진·메뉴판 사진 자동 표시 (다음 이미지 검색, 출처 링크 포함)
- 🅿️ 주차 가능 여부 표시, 근처 주차장 + 카카오맵 길찾기
- 🏁 도착지 검색 → 도착지 근처 음식점

## 기술 스택

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · 카카오맵 JavaScript SDK · 카카오 로컬 API · Vercel

## 로컬 실행

1. [카카오 개발자 콘솔](https://developers.kakao.com)에서 앱을 만들고 JavaScript 키·REST API 키를 발급, JavaScript SDK 도메인에 `http://localhost:3000` 등록
2. 프로젝트 루트에 `.env.local` 작성

   ```
   NEXT_PUBLIC_KAKAO_MAP_KEY=JavaScript_키
   KAKAO_REST_API_KEY=REST_API_키
   # 선택: 주차 정보 자동 확인 (없으면 '같은 건물 주차장' 확인만 동작)
   GOOGLE_PLACES_API_KEY=구글_Places_API_키
   ```

   구글 키: Google Cloud 콘솔에서 결제 계정 연결 → **Places API (New)** 사용 설정 → API 키 발급(API 제한: Places API (New)).
   주차 정보(`parkingOptions`)는 Enterprise + Atmosphere 등급 요금이 적용돼요.

3. 실행

   ```bash
   npm install
   npm run dev   # http://localhost:3000
   ```

## 구조

```
src/
├─ app/
│  ├─ page.tsx               # 메인 (주변 맛집)
│  ├─ my/page.tsx            # 내 맛집
│  ├─ calendar/page.tsx      # 방문 캘린더·통계
│  └─ api/                   # places(주변 음식점), search(키워드), parking(주차장), images(이미지 검색) — 카카오 로컬 API 프록시
├─ components/               # 지도, 목록, 필터, 랜덤 추천, 저장 버튼 등
├─ hooks/                    # 현재 위치, 음식점 조회·검색, 즐겨찾기, 방문 기록, 이미지 검색
└─ lib/                      # 카카오 API 호출, 저장소(localStorage·IndexedDB), 통계·추천, 타입
```

기획과 진행 상황은 [spec.md](spec.md) 참고.
