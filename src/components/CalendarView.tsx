"use client";

import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import VisitAdder from "@/components/VisitAdder";
import VisitStatsPanel from "@/components/VisitStatsPanel";
import { useVisits } from "@/hooks/useVisits";
import { formatDateKey, toDateKey, todayKey } from "@/lib/dates";
import type { Visit } from "@/lib/types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 해당 달 캘린더 칸 (앞뒤 빈칸은 null) */
function monthCells(year: number, month: number) {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array(first.getDay()).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toDateKey(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export default function CalendarView() {
  // 기기의 오늘 날짜와 브라우저에 저장된 기록으로 그리므로 서버에서는 그리지 않는다
  use(browser("방문 기록은 브라우저에 저장돼요."));
  const today = todayKey();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(today);
  const [adding, setAdding] = useState(false);
  const { visits, add, remove } = useVisits();

  const byDate = useMemo(() => {
    const map = new Map<string, Visit[]>();
    for (const v of visits) map.set(v.date, [...(map.get(v.date) ?? []), v]);
    return map;
  }, [visits]);

  const cells = monthCells(month.year, month.month);
  const monthPrefix = `${month.year}-${String(month.month + 1).padStart(2, "0")}`;
  const monthTotal = visits.filter((v) => v.date.startsWith(monthPrefix)).length;
  const dayVisits = byDate.get(selected) ?? [];

  const moveMonth = (delta: number) =>
    setMonth(({ year, month: m }) => {
      const d = new Date(year, m + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl gap-6 p-4 md:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {/* 월 이동 */}
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => moveMonth(-1)} aria-label="이전 달" className="h-9 w-9 rounded-full text-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
              ‹
            </button>
            <div className="text-center">
              <h1 className="text-lg font-bold">
                {month.year}년 {month.month + 1}월
              </h1>
              <p className="text-xs text-neutral-500">이번 달 {monthTotal}번 기록</p>
            </div>
            <button type="button" onClick={() => moveMonth(1)} aria-label="다음 달" className="h-9 w-9 rounded-full text-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
              ›
            </button>
          </div>

          {/* 달력 */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w, i) => (
              <div key={w} className={`pb-1 text-xs font-medium ${i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-neutral-500"}`}>
                {w}
              </div>
            ))}
            {cells.map((key, i) =>
              key ? (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelected(key);
                    setAdding(false);
                  }}
                  aria-pressed={selected === key}
                  aria-label={`${formatDateKey(key)}, 기록 ${byDate.get(key)?.length ?? 0}개`}
                  className={`flex aspect-square min-h-11 flex-col items-center rounded-lg p-1 text-sm transition-colors md:aspect-auto md:h-20 md:items-start ${
                    selected === key
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      : "hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  }`}
                >
                  <span className={key === today && selected !== key ? "font-bold text-amber-600" : ""}>
                    {Number(key.slice(8))}
                  </span>
                  {(byDate.get(key)?.length ?? 0) > 0 && (
                    <>
                      {/* 모바일: 점 / 데스크톱: 가게 이름 */}
                      <span className="mt-auto flex gap-0.5 md:hidden">
                        {byDate.get(key)!.slice(0, 3).map((v) => (
                          <span key={v.id} className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        ))}
                      </span>
                      <span className="hidden w-full space-y-0.5 text-left md:block">
                        {byDate.get(key)!.slice(0, 2).map((v) => (
                          <span key={v.id} className="block truncate rounded bg-amber-100 px-1 text-[11px] text-amber-900 dark:bg-amber-900/60 dark:text-amber-100">
                            {v.place.name}
                          </span>
                        ))}
                        {byDate.get(key)!.length > 2 && (
                          <span className="block text-[11px] opacity-70">+{byDate.get(key)!.length - 2}</span>
                        )}
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <div key={`empty-${i}`} />
              ),
            )}
          </div>

          {/* 선택한 날 */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">{formatDateKey(selected)}</h2>
              {!adding && selected <= today && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="rounded-full bg-amber-500 px-3 py-1.5 text-sm font-bold text-white"
                >
                  + 기록 추가
                </button>
              )}
            </div>

            {adding && (
              <VisitAdder
                onPick={(place) => {
                  add(place, selected);
                  setAdding(false);
                }}
                onClose={() => setAdding(false)}
              />
            )}

            {dayVisits.length === 0 ? (
              !adding && (
                <p className="text-sm text-neutral-500">
                  {selected > today ? "아직 오지 않은 날이에요." : "이날 먹은 기록이 없어요."}
                </p>
              )
            ) : (
              <ul className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                {dayVisits.map((v) => (
                  <li key={v.id} className="flex items-center gap-2 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <a href={v.place.url} target="_blank" rel="noreferrer" className="block truncate font-medium hover:underline">
                        {v.place.name}
                      </a>
                      <p className="truncate text-xs text-neutral-500">
                        {v.place.category} · {v.place.address}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(v.id)}
                      aria-label={`${v.place.name} 기록 삭제`}
                      className="h-8 w-8 shrink-0 rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-red-600 dark:hover:bg-neutral-800"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <VisitStatsPanel />
      </div>
    </div>
  );
}
