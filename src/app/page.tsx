import KakaoMap from "@/components/KakaoMap";

export default function Home() {
  return (
    <main className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <h1 className="text-lg font-bold">오늘 뭐 먹지? 🍚</h1>
      </header>

      <KakaoMap className="flex-1" />
    </main>
  );
}
