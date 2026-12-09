"use client";

import { useState } from "react";
import NearbyParking, { kakaoRouteUrl } from "@/components/NearbyParking";
import PhotoStrip from "@/components/PhotoStrip";
import { usePlaceInfo } from "@/hooks/usePlaceInfo";
import { useParkingStatus } from "@/hooks/useParkingStatus";
import { canPark } from "@/lib/parking-auto";
import { useVisits } from "@/hooks/useVisits";
import { formatDateKey, todayKey } from "@/lib/dates";
import { menuImageQuery, placeImageQuery } from "@/lib/image-query";
import type { Place } from "@/lib/types";

const sectionTitle = "mb-1.5 text-xs font-semibold text-neutral-500";

/** 목록에서 음식점을 누르면 펼쳐지는 상세: 사진·메뉴판 사진(이미지 검색)·주차·방문 기록 */
export default function PlaceDetail({ place }: { place: Place }) {
  const { info, update } = usePlaceInfo(place.id);
  const { stats, add } = useVisits();
  const [visitDate, setVisitDate] = useState(todayKey);
  const [justRecorded, setJustRecorded] = useState<string | null>(null);
  const [editingParking, setEditingParking] = useState(false);

  const visitCount = stats.placeCount.get(place.id) ?? 0;
  const parking = info?.parking;
  const status = useParkingStatus(place);

  return (
    <div className="space-y-4 px-4 pt-1 pb-4" onClick={(e) => e.stopPropagation()}>
      {/* 가게 사진 · 메뉴판 사진 (다음 이미지 검색) */}
      <PhotoStrip
        title="가게 사진"
        query={placeImageQuery(place)}
        emptyText="검색된 사진이 없어요."
      />
      <PhotoStrip
        title="메뉴판"
        query={menuImageQuery(place)}
        emptyText="검색된 메뉴판 사진이 없어요."
      />
      <p className="-mt-2 text-xs text-neutral-500">
        사진이 맞지 않을 수 있어요.{" "}
        <a
          href={place.url}
          target="_blank"
          rel="noreferrer"
          className="text-blue-600 dark:text-blue-400"
        >
          카카오맵에서 메뉴 보기 →
        </a>
      </p>

      {/* 주차 */}
      <section>
        <h3 className={sectionTitle}>주차</h3>
        {canPark(status) && !editingParking ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-100 px-2 py-1 text-sm font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                🅿️ {status.kind === "building" ? "건물 주차장" : "주차가능"}
              </span>
              <button
                type="button"
                onClick={() => setEditingParking(true)}
                className="text-xs text-neutral-500 underline underline-offset-2"
              >
                변경
              </button>
            </div>
            {status.source === "google" && (
              <p className="text-xs text-neutral-500">
                구글 정보{status.options?.length ? ` · ${status.options.join(", ")}` : ""}
              </p>
            )}
            {status.source === "building" && status.lot && (
              <p className="text-xs text-neutral-500">
                같은 건물 주차장 (추정) · {status.lot.name}{" "}
                <a
                  href={kakaoRouteUrl(status.lot)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 dark:text-blue-400"
                >
                  길찾기 →
                </a>
              </p>
            )}
          </div>
        ) : (
          <>
            <div role="radiogroup" aria-label="주차 가능 여부" className="mb-2 flex gap-1.5">
              {(
                [
                  ["yes", "주차 가능"],
                  ["no", "주차 불가"],
                  [undefined, "모름"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={parking === value}
                  onClick={() => {
                    update({ parking: value });
                    setEditingParking(false);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    parking === value
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                      : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {!canPark(status) && (
              <>
                <p className="mb-1.5 text-xs text-neutral-500">
                  {status.checking
                    ? "주차 정보 확인 중… "
                    : status.kind === "no"
                      ? status.source === "google"
                        ? "구글 정보: 가게 주차 공간 없음. "
                        : "가게에 주차장이 없어요. "
                      : ""}
                  근처 주차장 (반경 500m) · 지도에 🅿️로 표시돼요
                </p>
                <NearbyParking lat={place.lat} lng={place.lng} />
              </>
            )}
          </>
        )}
      </section>

      {/* 방문 기록 */}
      <section className="rounded-lg bg-amber-50 p-3 dark:bg-amber-950/30">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={visitDate}
            max={todayKey()}
            onChange={(e) => e.target.value && setVisitDate(e.target.value)}
            aria-label="방문 날짜"
            className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="button"
            onClick={() => {
              add(place, visitDate);
              setJustRecorded(visitDate);
            }}
            className="rounded-md bg-amber-500 px-3 py-1.5 text-sm font-bold text-white active:scale-95"
          >
            🍽 {visitDate === todayKey() ? "오늘" : "이날"} 먹었어요
          </button>
        </div>
        <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400">
          {justRecorded
            ? `✓ ${formatDateKey(justRecorded)} 기록했어요. 캘린더에서 볼 수 있어요.`
            : visitCount > 0
              ? `지금까지 ${visitCount}번 방문했어요.`
              : "먹은 날을 기록하면 캘린더와 취향 추천에 반영돼요."}
        </p>
      </section>

      <div className="flex gap-3 text-sm">
        {place.phone && (
          <a href={`tel:${place.phone}`} className="font-medium text-blue-600 dark:text-blue-400">
            📞 {place.phone}
          </a>
        )}
        <a
          href={place.url}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-blue-600 dark:text-blue-400"
        >
          카카오맵에서 보기 →
        </a>
      </div>
    </div>
  );
}
