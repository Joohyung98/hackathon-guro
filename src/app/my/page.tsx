import type { Metadata } from "next";
import AppHeader from "@/components/AppHeader";
import MyPlacesView from "@/components/MyPlacesView";

export const metadata: Metadata = {
  title: "내 맛집 | 오늘 뭐 먹지?",
};

export default function MyPage() {
  return (
    <main className="flex h-dvh flex-col">
      <AppHeader />
      <MyPlacesView />
    </main>
  );
}
