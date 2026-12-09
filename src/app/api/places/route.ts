import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse, parseLatLng, parseNumber } from "@/lib/api-utils";
import { searchArea } from "@/lib/area-search";
import { isCategory } from "@/lib/filters";
import type { Rect } from "@/lib/types";

/** 화면 한 변 최대 약 30km (그 이상은 의미 없는 범위) */
const MAX_SPAN = 0.3;

function parseRect(value: string | null): Rect | null {
  const parts = value?.split(",").map((v) => parseNumber(v));
  if (!parts || parts.length !== 4 || parts.some((v) => v === null)) return null;
  const [west, south, east, north] = parts as number[];
  const valid =
    west < east &&
    south < north &&
    east - west <= MAX_SPAN &&
    north - south <= MAX_SPAN &&
    Math.abs(south) <= 90 &&
    Math.abs(north) <= 90 &&
    Math.abs(west) <= 180 &&
    Math.abs(east) <= 180;
  return valid ? { west, south, east, north } : null;
}

/**
 * GET /api/places?rect=서,남,동,북&lat=37.48&lng=126.90&category=한식
 * 지도 화면 범위 안의 음식점 전부를 기준 위치(lat,lng)에서 가까운 순으로 돌려준다 (spec 10-11).
 * 범위 안이 너무 많으면 가까운 45곳만 (truncated: true). category가 없으면 전체.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = parseLatLng(params);
  const rect = parseRect(params.get("rect"));
  const rawCategory = params.get("category") || null; // 빈 값은 전체

  if (!origin || origin === "invalid") return badRequest("lat, lng 값이 올바르지 않아요.");
  if (!rect) return badRequest("rect(서,남,동,북) 값이 올바르지 않아요.");
  if (rawCategory !== null && !isCategory(rawCategory))
    return badRequest("지원하지 않는 카테고리예요.");
  const category = isCategory(rawCategory) ? rawCategory : null;

  try {
    return NextResponse.json(await searchArea(rect, origin, category));
  } catch (e) {
    return errorResponse("/api/places", e);
  }
}
