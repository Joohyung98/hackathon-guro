"use client";

import { useRef, useState } from "react";
import { resizeImage } from "@/lib/image";

type Props = {
  label: string;
  onPick: (dataUrl: string) => void;
  className?: string;
};

/** 사진 선택(휴대폰은 촬영도 가능) → 줄여서 data URL로 돌려준다 */
export default function ImagePicker({ label, onPick, className }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={className}
      >
        {busy ? "사진 처리 중…" : label}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // 같은 파일을 다시 골라도 동작하게
          if (!file) return;
          setBusy(true);
          setError(null);
          try {
            onPick(await resizeImage(file));
          } catch {
            setError("이 사진은 쓸 수 없어요.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
