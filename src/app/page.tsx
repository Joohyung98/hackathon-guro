import AppHeader from "@/components/AppHeader";
import HomeView from "@/components/HomeView";

export default function Home() {
  return (
    <main className="flex h-dvh flex-col">
      <AppHeader />
      <HomeView />
    </main>
  );
}
