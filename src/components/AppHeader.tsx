"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFavorites } from "@/hooks/useFavorites";

export default function AppHeader() {
  const pathname = usePathname();
  const { saved } = useFavorites();

  const tab = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
        : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
    }`;

  return (
    <header className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2.5 dark:border-neutral-800">
      <Link href="/" className="shrink-0 text-lg font-bold">
        <span className="hidden sm:inline">오늘 뭐 먹지? </span>🍚
      </Link>
      <nav className="flex gap-1">
        <Link href="/" className={tab(pathname === "/")}>
          주변
        </Link>
        <Link href="/calendar" className={tab(pathname === "/calendar")}>
          캘린더
        </Link>
        <Link href="/my" className={tab(pathname === "/my")}>
          내 맛집{saved.length > 0 && ` ${saved.length}`}
        </Link>
      </nav>
    </header>
  );
}
