"use client";

import { useEffect, useRef, useState } from "react";
import { useImages } from "@/hooks/useImages";
import { placeImageQuery } from "@/lib/image-query";
import type { Place } from "@/lib/types";

/** 목록의 가게 썸네일. 화면에 보일 때만 이미지 검색을 요청한다 */
export default function PlaceThumb({ place }: { place: Place }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { images, loading } = useImages(placeImageQuery(place), visible);
  const thumb = images[0]?.thumbnail;

  return (
    <div
      ref={ref}
      className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-neutral-100 text-xl dark:bg-neutral-800 ${
        loading || !visible ? "animate-pulse" : ""
      }`}
    >
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 검색 썸네일
        <img src={thumb} alt="" className="h-full w-full object-cover" />
      ) : (
        !loading && visible && <span aria-hidden>🍽</span>
      )}
    </div>
  );
}
