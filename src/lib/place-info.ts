"use client";

import { createStore, del, entries, set } from "idb-keyval";
import type { PlaceInfo } from "./types";

/**
 * 음식점별 사용자 등록 정보 (사진·메뉴·주차).
 * 사진은 용량이 커서 localStorage 대신 IndexedDB에 저장한다.
 * 화면에서는 메모리에 올려둔 Map을 useSyncExternalStore로 구독한다.
 */
const EMPTY = new Map<string, PlaceInfo>();
const listeners = new Set<() => void>();
let snapshot: Map<string, PlaceInfo> = EMPTY;
let loaded = false;

let idbStore: ReturnType<typeof createStore> | null = null;
function store() {
  idbStore ??= createStore("oneul-mwo-meokji", "place-info");
  return idbStore;
}

function emit(next: Map<string, PlaceInfo>) {
  snapshot = next;
  listeners.forEach((l) => l());
}

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const all = await entries<string, PlaceInfo>(store());
    emit(new Map(all));
  } catch {
    // IndexedDB를 못 쓰는 환경(일부 사생활 보호 모드)은 빈 상태로 둔다
  }
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  void load();
  return () => listeners.delete(listener);
}

export const getSnapshot = () => snapshot;
export const getServerSnapshot = () => EMPTY;

/** 일부 항목만 바꾼다. 값이 undefined인 항목은 지운다. 남은 내용이 없으면 레코드 삭제. */
export async function updatePlaceInfo(id: string, patch: Partial<Omit<PlaceInfo, "updatedAt">>) {
  const merged: PlaceInfo = { ...snapshot.get(id), ...patch, updatedAt: new Date().toISOString() };
  for (const k of Object.keys(merged) as (keyof PlaceInfo)[]) {
    if (merged[k] === undefined) delete merged[k];
  }
  const empty = !merged.photo && !merged.menuPhoto && !merged.menu?.length && !merged.parking;

  const next = new Map(snapshot);
  if (empty) next.delete(id);
  else next.set(id, merged);
  emit(next);

  if (empty) await del(id, store());
  else await set(id, merged, store());
}
