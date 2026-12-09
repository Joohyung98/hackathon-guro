import type { Metadata } from "next";
import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import CalendarView from "@/components/CalendarView";

export const metadata: Metadata = {
  title: "방문 캘린더 | 오늘 뭐 먹지?",
};

export default function CalendarPage() {
  return (
    <main className="flex h-dvh flex-col">
      <AppHeader />
      <Suspense fallback={<p className="p-6 text-center text-sm text-neutral-500">캘린더를 불러오는 중…</p>}>
        <CalendarView />
      </Suspense>
    </main>
  );
}
