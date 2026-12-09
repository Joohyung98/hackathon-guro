"use client";

/**
 * localStorage에 배열 하나를 저장하는 작은 저장소.
 * useSyncExternalStore로 구독할 수 있게 subscribe / getSnapshot / getServerSnapshot을 제공한다.
 * 다른 탭에서 바꾼 내용도 storage 이벤트로 반영된다.
 */
export function createLocalStore<T>(key: string) {
  const EMPTY: T[] = [];
  const listeners = new Set<() => void>();

  // localStorage 원문이 같으면 같은 배열을 돌려줘야 불필요한 렌더링이 없다
  let cachedRaw: string | null = null;
  let cachedList: T[] = EMPTY;

  function read(): T[] {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return EMPTY; // 사파리 개인정보 보호 모드 등
    }
    if (raw === cachedRaw) return cachedList;
    cachedRaw = raw;
    try {
      const parsed = raw ? JSON.parse(raw) : [];
      cachedList = Array.isArray(parsed) ? parsed : EMPTY;
    } catch {
      cachedList = EMPTY;
    }
    return cachedList;
  }

  function write(list: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // 저장 공간 부족 등은 무시
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => e.key === key && listener();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  return {
    subscribe,
    getSnapshot: read,
    getServerSnapshot: () => EMPTY,
    read,
    /** 현재 목록을 받아 새 목록을 돌려주는 함수로 갱신 */
    update(updater: (list: T[]) => T[]) {
      write(updater(read()));
    },
  };
}
