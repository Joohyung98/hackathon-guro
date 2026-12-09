"use client";

import { useState } from "react";
import { useTaste } from "@/hooks/useTaste";
import { useVisits } from "@/hooks/useVisits";
import { formatDateKey, todayKey } from "@/lib/dates";
import { recommendFromHistory } from "@/lib/recommend";

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** 방문 통계 + 단골 추천 */
export default function VisitStatsPanel() {
  const { stats, add } = useVisits();
  const { taste, available } = useTaste();
  const [pick, setPick] = useState<ReturnType<typeof recommendFromHistory>>(null);
  const [recorded, setRecorded] = useState(false);

  if (!available) {
    return (
      <section className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">
        방문을 기록하거나 ★로 맛집을 저장하면 단골 순위와 취향 추천이 나타나요.
      </section>
    );
  }

  const maxShare = stats.categories[0]?.share ?? 1;

  return (
    <div className="space-y-4">
      {stats.total > 0 && (
        <>
          {/* 요약 */}
          <section className="grid grid-cols-3 gap-2 text-center">
            {[
              ["총 방문", `${stats.total}회`],
              ["기록 기간", `${stats.months}개월`],
              ["월평균", `${fmt(stats.perMonth)}회`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-neutral-100 py-3 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500">{label}</p>
                <p className="mt-0.5 text-lg font-bold">{value}</p>
              </div>
            ))}
          </section>
        </>
      )}

      {/* 단골 추천 */}
      <section className="rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">🎯 단골 추천</h2>
          <button
            type="button"
            onClick={() => {
              setPick(recommendFromHistory(taste));
              setRecorded(false);
            }}
            className="rounded-full bg-amber-500 px-4 py-1.5 text-sm font-bold text-white active:scale-95"
          >
            {pick ? "다시 추천" : "추천 받기"}
          </button>
        </div>
        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
          방문이 많거나 ★ 저장한 카테고리·음식점일수록 더 자주 추천돼요.
        </p>
        {pick && (
          <div className="mt-3 space-y-1.5 rounded-lg bg-white p-3 dark:bg-neutral-900">
            <p className="text-sm">
              <span className="text-neutral-500">추천 카테고리</span> <b>{pick.category.name}</b>{" "}
              <span className="text-xs text-neutral-500">
                (취향 비중 {Math.round(pick.category.share * 100)}%)
              </span>
            </p>
            <p className="text-sm">
              <span className="text-neutral-500">추천 음식점</span> <b>{pick.place.place.name}</b>{" "}
              <span className="text-xs text-neutral-500">
                (
                {[
                  pick.place.visits > 0 && `${pick.place.visits}회 방문`,
                  pick.place.saved && "★ 저장",
                  pick.place.lastDate && `마지막 ${formatDateKey(pick.place.lastDate)}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                )
              </span>
            </p>
            <div className="flex gap-2 pt-1">
              <a
                href={pick.place.place.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-neutral-300 px-3 py-1 text-xs font-medium dark:border-neutral-700"
              >
                카카오맵
              </a>
              <button
                type="button"
                disabled={recorded}
                onClick={() => {
                  add(pick.place.place, todayKey());
                  setRecorded(true);
                }}
                className="rounded-md bg-neutral-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
              >
                {recorded ? "✓ 오늘 기록함" : "🍽 오늘 여기 먹었어요"}
              </button>
            </div>
          </div>
        )}
      </section>

      {stats.total > 0 && (
        <>
          {/* 단골 순위 */}
          <section>
            <h2 className="mb-2 font-bold">🏆 단골 순위</h2>
            <ol className="space-y-1.5">
              {stats.places.slice(0, 5).map((p, i) => (
                <li key={p.place.id} className="flex items-center gap-2 text-sm">
                  <span className="w-5 shrink-0 text-center font-bold text-amber-600">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {p.place.name}{" "}
                    <span className="text-xs text-neutral-500">{p.place.mainCategory}</span>
                  </span>
                  <span className="shrink-0 font-medium">{p.count}회</span>
                  <span className="w-20 shrink-0 text-right text-xs text-neutral-500">
                    월 {fmt(p.perMonth)}회
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* 카테고리 비율 */}
          <section>
            <h2 className="mb-2 font-bold">🍱 카테고리별 방문</h2>
            <ul className="space-y-1.5">
              {stats.categories.map((c) => (
                <li key={c.category} className="flex items-center gap-2 text-sm">
                  <span className="w-16 shrink-0 truncate">{c.category}</span>
                  <div className="h-3 flex-1 rounded-full bg-neutral-100 dark:bg-neutral-900">
                    <div
                      className="h-3 rounded-full bg-amber-400"
                      style={{ width: `${(c.share / maxShare) * 100}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-xs text-neutral-500">
                    {c.count}회 · {Math.round(c.share * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
