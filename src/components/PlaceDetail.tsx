"use client";

import { useState } from "react";
import ImagePicker from "@/components/ImagePicker";
import ImageViewer from "@/components/ImageViewer";
import NearbyParking, { kakaoRouteUrl } from "@/components/NearbyParking";
import { usePlaceInfo } from "@/hooks/usePlaceInfo";
import { useVisits } from "@/hooks/useVisits";
import { formatDateKey, todayKey } from "@/lib/dates";
import { formatPrice, menuToText, parseMenu } from "@/lib/menu";
import type { Place } from "@/lib/types";

const smallBtn =
  "rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800";
const sectionTitle = "mb-1.5 text-xs font-semibold text-neutral-500";

/** 목록에서 음식점을 누르면 펼쳐지는 상세: 사진·메뉴판·주차·방문 기록 */
export default function PlaceDetail({ place }: { place: Place }) {
  const { info, update } = usePlaceInfo(place.id);
  const { stats, add } = useVisits();
  const [viewer, setViewer] = useState<{ src: string; alt: string } | null>(null);
  const [editingMenu, setEditingMenu] = useState(false);
  const [menuText, setMenuText] = useState("");
  const [visitDate, setVisitDate] = useState(todayKey);
  const [justRecorded, setJustRecorded] = useState<string | null>(null);

  const visitCount = stats.placeCount.get(place.id) ?? 0;
  const parking = info?.parking;

  return (
    <div className="space-y-4 px-4 pt-1 pb-4" onClick={(e) => e.stopPropagation()}>
      {/* 대표 메뉴 사진 */}
      <section>
        {info?.photo ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setViewer({ src: info.photo!, alt: `${place.name} 대표 메뉴` })}
              className="block w-full overflow-hidden rounded-lg"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 data URL */}
              <img src={info.photo} alt={`${place.name} 대표 메뉴`} className="h-40 w-full object-cover" />
            </button>
            <div className="flex gap-2">
              <ImagePicker label="사진 바꾸기" onPick={(photo) => update({ photo })} className={smallBtn} />
              <button type="button" onClick={() => update({ photo: undefined })} className={smallBtn}>
                사진 삭제
              </button>
            </div>
          </div>
        ) : (
          <ImagePicker
            label="📷 대표 메뉴 사진 등록"
            onPick={(photo) => update({ photo })}
            className="flex h-20 w-full items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 text-sm text-neutral-500 hover:border-amber-400 hover:text-amber-600 dark:border-neutral-700"
          />
        )}
      </section>

      {/* 메뉴판 */}
      <section>
        <div className="flex items-center justify-between">
          <h3 className={sectionTitle}>메뉴판</h3>
          {!editingMenu && (
            <button
              type="button"
              onClick={() => {
                setMenuText(menuToText(info?.menu));
                setEditingMenu(true);
              }}
              className="text-xs font-medium text-blue-600 dark:text-blue-400"
            >
              {info?.menu?.length || info?.menuPhoto ? "수정" : "+ 메뉴 등록"}
            </button>
          )}
        </div>

        {editingMenu ? (
          <div className="space-y-2">
            <textarea
              value={menuText}
              onChange={(e) => setMenuText(e.target.value)}
              rows={5}
              placeholder={"한 줄에 메뉴 하나씩 (가격은 맨 뒤)\n김치찌개 9000\n제육볶음 10000"}
              className="w-full rounded-lg border border-neutral-300 bg-transparent p-2 text-sm dark:border-neutral-700"
            />
            <div className="flex flex-wrap items-center gap-2">
              <ImagePicker
                label={info?.menuPhoto ? "메뉴판 사진 바꾸기" : "📷 메뉴판 사진 등록"}
                onPick={(menuPhoto) => update({ menuPhoto })}
                className={smallBtn}
              />
              {info?.menuPhoto && (
                <button type="button" onClick={() => update({ menuPhoto: undefined })} className={smallBtn}>
                  메뉴판 사진 삭제
                </button>
              )}
              <span className="flex-1" />
              <button type="button" onClick={() => setEditingMenu(false)} className={smallBtn}>
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  const menu = parseMenu(menuText);
                  update({ menu: menu.length ? menu : undefined });
                  setEditingMenu(false);
                }}
                className="rounded-md bg-neutral-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-neutral-900"
              >
                저장
              </button>
            </div>
          </div>
        ) : info?.menu?.length || info?.menuPhoto ? (
          <div className="space-y-2">
            {info.menu && info.menu.length > 0 && (
              <ul className="divide-y divide-dashed divide-neutral-200 rounded-lg bg-neutral-50 px-3 dark:divide-neutral-800 dark:bg-neutral-900">
                {info.menu.map((m, i) => (
                  <li key={i} className="flex justify-between gap-3 py-1.5 text-sm">
                    <span className="min-w-0 truncate">{m.name}</span>
                    <span className="shrink-0 font-medium">{formatPrice(m.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            {info.menuPhoto && (
              <button
                type="button"
                onClick={() => setViewer({ src: info.menuPhoto!, alt: `${place.name} 메뉴판` })}
                className="block overflow-hidden rounded-lg"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 data URL */}
                <img src={info.menuPhoto} alt={`${place.name} 메뉴판`} className="h-24 w-auto object-cover" />
              </button>
            )}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">
            등록된 메뉴가 없어요.{" "}
            <a href={place.url} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400">
              카카오맵에서 메뉴 보기 →
            </a>
          </p>
        )}
      </section>

      {/* 주차 */}
      <section>
        <h3 className={sectionTitle}>주차</h3>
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
              onClick={() => update({ parking: value })}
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
        {parking === "yes" ? (
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            가게에 주차할 수 있어요.{" "}
            <a
              href={kakaoRouteUrl(place)}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 dark:text-blue-400"
            >
              가게로 길찾기 →
            </a>
          </p>
        ) : (
          <>
            <p className="mb-1.5 text-xs text-neutral-500">
              {parking === "no" ? "가게에 주차장이 없어요. " : ""}근처 주차장 (반경 500m)
            </p>
            <NearbyParking lat={place.lat} lng={place.lng} />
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
        <a href={place.url} target="_blank" rel="noreferrer" className="font-medium text-blue-600 dark:text-blue-400">
          카카오맵에서 보기 →
        </a>
      </div>

      {viewer && <ImageViewer {...viewer} onClose={() => setViewer(null)} />}
    </div>
  );
}
