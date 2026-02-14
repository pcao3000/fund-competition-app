"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/funds", label: "ファンド" },
  { href: "/funds/chart", label: "チャート" },
  { href: "/funds/feed", label: "フィード" },
  { href: "/funds/reports", label: "レポート" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-tv-border bg-tv-panel safe-area-pb">
      <div className="max-w-lg mx-auto flex items-center justify-around h-14">
        {tabs.map(({ href, label }) => {
          const isActive =
            href === "/funds"
              ? pathname === "/funds" || (pathname.startsWith("/funds/") && !pathname.startsWith("/funds/chart") && !pathname.startsWith("/funds/feed") && !pathname.startsWith("/funds/reports"))
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex items-center justify-center text-sm font-medium h-full ${
                isActive ? "text-tv-up" : "text-tv-muted hover:text-tv-text"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
