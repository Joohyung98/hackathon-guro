import { NextResponse, type NextRequest } from "next/server";
import { badRequest, errorResponse, parseLatLng } from "@/lib/api-utils";
import { checkParking } from "@/lib/parking-check";

/**
 * GET /api/parking-check?id=…&name=…&address=…&lat=…&lng=…
 * 가게의 주차 가능 여부를 자동으로 추정한다 (같은 건물 주차장 → 구글 parkingOptions).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = parseLatLng(params);
  const id = params.get("id")?.trim();
  const name = params.get("name")?.trim();
  const address = params.get("address")?.trim() ?? "";

  if (!origin || origin === "invalid") return badRequest("lat, lng 값이 올바르지 않아요.");
  if (!id || !name) return badRequest("id, name이 필요해요.");
  if (name.length > 100 || address.length > 200) return badRequest("값이 너무 길어요.");

  try {
    const result = await checkParking({ id, name, address, ...origin });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  } catch (e) {
    return errorResponse("/api/parking-check", e);
  }
}
