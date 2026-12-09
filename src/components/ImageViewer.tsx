"use client";

import { useEffect, useState } from "react";
import type { ImageResult } from "@/lib/types";

type Props = { image: ImageResult; alt: string; onClose: () => void };

/** 사진 크게 보기 + 출처 링크 (배경·✕·Esc로 닫기) */
export default function ImageViewer({ image, alt, onClose }: Props) {
  // 원본이 막혀 있으면(핫링크 차단 등) 썸네일로 대신 보여준다
  const [src, setSrc] = useState(image.image);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 외부 검색 이미지 */}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => src !== image.thumbnail && setSrc(image.thumbnail)}
        className="max-h-[80dvh] min-h-40 max-w-full rounded-lg object-contain"
      />
      <a
        href={image.link}
        target="_blank"
        rel="noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="rounded-full bg-white/15 px-4 py-2 text-sm text-white hover:bg-white/25"
      >
        출처: {image.source} →
      </a>
      <button
        type="button"
        onClick={onClose}
        aria-label="닫기"
        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xl text-white"
      >
        ✕
      </button>
    </div>
  );
}
