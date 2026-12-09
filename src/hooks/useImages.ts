"use client";

import { useEffect, useState } from "react";
import type { ImageResult } from "@/lib/types";

const SIZE = 6;

// 같은 검색어는 한 번만 요청 (목록 썸네일과 상세 사진 줄이 결과를 공유)
const cache = new Map<string, Promise<ImageResult[]>>();

function load(query: string) {
  let p = cache.get(query);
  if (!p) {
    p = fetch(`/api/images?${new URLSearchParams({ query, size: String(SIZE) })}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "사진을 불러오지 못했어요.");
        return body.images as ImageResult[];
      })
      .catch((e) => {
        cache.delete(query); // 실패하면 다음에 다시 시도
        throw e;
      });
    cache.set(query, p);
  }
  return p;
}

type State = { query: string; images: ImageResult[]; error: string | null };

/** 이미지 검색 결과. enabled가 false면 요청하지 않는다 (화면에 보일 때만 불러오기) */
export function useImages(query: string, enabled = true) {
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!enabled || !query) return;
    let cancelled = false;
    load(query)
      .then((images) => !cancelled && setState({ query, images, error: null }))
      .catch((e: Error) => !cancelled && setState({ query, images: [], error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [query, enabled]);

  const current = state?.query === query ? state : null;
  return {
    images: current?.images ?? [],
    error: current?.error ?? null,
    loading: enabled && !!query && current === null,
  };
}
