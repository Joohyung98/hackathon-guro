"use client";

import { useEffect, useRef, useState } from "react";
import SaveButton from "@/components/SaveButton";
import { formatDistance } from "@/lib/format";
import { pickWeighted } from "@/lib/recommend";
import type { Place } from "@/lib/types";

type Props = {
  places: Place[];
  disabled?: boolean;
  /** 최종으로 뽑힌 가게 (지도 강조·목록 선택에 사용) */
  onPick: (id: string) => void;
  label?: string;
  /** 있으면 가중치 랜덤 (취향 반영) */
  weightOf?: (place: Place) => number;
  /** 결과 카드에 보여줄 추천 이유 */
  reasonOf?: (place: Place) => string | null;
};

const ROLL_DURATION = 1000; // ms
const ROLL_TICK = 70; // ms

const uniform = () => 1;

export default function RandomPicker({
  places,
  disabled,
  onPick,
  label = "🎲 오늘 뭐 먹지?",
  weightOf,
  reasonOf,
}: Props) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [rollingName, setRollingName] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };
  useEffect(() => stopTimer, []);

  // 필터가 바뀌어 뽑힌 가게가 목록에서 사라지면 카드도 닫힌다
  const picked = places.find((p) => p.id === pickedId) ?? null;
  const rolling = rollingName !== null;

  const roll = () => {
    if (places.length === 0 || rolling) return;
    const result = pickWeighted(places, weightOf ?? uniform, pickedId)!;
    const finish = () => {
      stopTimer();
      setRollingName(null);
      setPickedId(result.id);
      onPick(result.id);
    };

    // 움직임 줄이기 설정이면 연출 없이 바로 결과
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    setPickedId(null);
    const startedAt = Date.now();
    setRollingName(pickWeighted(places, uniform)!.name);
    timerRef.current = setInterval(() => {
      if (Date.now() - startedAt >= ROLL_DURATION) finish();
      else setRollingName(pickWeighted(places, uniform)!.name);
    }, ROLL_TICK);
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-3 px-16">
      {(rolling || picked) && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl dark:bg-neutral-900"
        >
          {rolling ? (
            <p className="truncate py-2 text-center text-lg font-bold text-neutral-400">{rollingName}</p>
          ) : (
            picked && (
              <>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-amber-600">
                      오늘은 여기 어때요? 🎉
                      {reasonOf?.(picked) && (
                        <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800 dark:bg-amber-900/60 dark:text-amber-100">
                          {reasonOf(picked)}
                        </span>
                      )}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="truncate text-lg font-bold">{picked.name}</span>
                      <span className="shrink-0 text-sm text-neutral-500">{picked.category}</span>
                    </div>
                    <p className="truncate text-sm text-neutral-500">
                      {[formatDistance(picked.distance), picked.address].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <SaveButton place={picked} className="-mt-1 -mr-2" />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={roll}
                    className="flex-1 rounded-lg border border-neutral-300 py-2 text-sm font-medium whitespace-nowrap hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                  >
                    다시 뽑기
                  </button>
                  <a
                    href={picked.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 rounded-lg bg-neutral-900 py-2 text-center text-sm font-medium whitespace-nowrap text-white dark:bg-white dark:text-neutral-900"
                  >
                    카카오맵<span className="hidden sm:inline">에서 보기</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPickedId(null)}
                    aria-label="닫기"
                    className="rounded-lg px-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                  >
                    ✕
                  </button>
                </div>
              </>
            )
          )}
        </div>
      )}

      {!picked && !rolling && (
        <button
          type="button"
          onClick={roll}
          disabled={disabled || places.length === 0}
          className="pointer-events-auto rounded-full bg-amber-500 px-6 py-3 text-base font-bold text-white shadow-lg transition active:scale-95 disabled:bg-neutral-400 disabled:shadow-none"
        >
          {label}
        </button>
      )}
    </div>
  );
}
