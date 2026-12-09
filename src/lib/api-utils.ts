import { NextResponse } from "next/server";
import { KakaoApiError } from "./kakao-local";

export function parseNumber(value: string | null) {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** lat, lng 쿼리를 읽는다. 둘 다 없으면 null, 하나라도 잘못되면 "invalid" */
export function parseLatLng(params: URLSearchParams) {
  const lat = parseNumber(params.get("lat"));
  const lng = parseNumber(params.get("lng"));
  if (params.get("lat") === null && params.get("lng") === null) return null;
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return "invalid";
  return { lat, lng };
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function errorResponse(route: string, e: unknown) {
  const status = e instanceof KakaoApiError ? e.status : 500;
  const message = e instanceof Error ? e.message : "알 수 없는 오류가 발생했어요.";
  console.error(`[${route}]`, e);
  return NextResponse.json({ error: message }, { status });
}
