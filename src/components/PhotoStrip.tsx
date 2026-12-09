"use client";

import { useState } from "react";
import ImageViewer from "@/components/ImageViewer";
import { useImages } from "@/hooks/useImages";
import type { ImageResult } from "@/lib/types";

type Props = {
  title: string;
  query: string;
  emptyText: string;
};

/** 이미지 검색 결과를 가로로 넘겨 보는 줄. 누르면 크게 보기 + 출처 */
export default function PhotoStrip({ title, query, emptyText }: Props) {
  const { images, loading, error } = useImages(query);
  const [viewing, setViewing] = useState<ImageResult | null>(null);

  return (
    <section>
      <h3 className="mb-1.5 text-xs font-semibold text-neutral-500">
        {title} <span className="font-normal">· 블로그 등 검색 사진</span>
      </h3>
      {loading ? (
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-24 w-24 shrink-0 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          ))}
        </div>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : images.length === 0 ? (
        <p className="text-sm text-neutral-500">{emptyText}</p>
      ) : (
        <ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:thin]">
          {images.map((img, i) => (
            <li key={img.thumbnail + i} className="shrink-0 snap-start">
              <button
                type="button"
                onClick={() => setViewing(img)}
                aria-label={`${title} ${i + 1} 크게 보기 (출처 ${img.source})`}
                className="block overflow-hidden rounded-lg"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 외부 검색 썸네일 */}
                <img src={img.thumbnail} alt="" loading="lazy" className="h-24 w-24 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {viewing && <ImageViewer image={viewing} alt={title} onClose={() => setViewing(null)} />}
    </section>
  );
}
