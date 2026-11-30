import Link from "next/link";

import { cn } from "@/lib/utils";

export type DashboardTab = {
  id: string;
  label: string;
  href: string;
  active: boolean;
};

export function DashboardTabs({ tabs }: { tabs: DashboardTab[] }) {
  return (
    <nav
      aria-label="Seções do dashboard"
      className="bg-muted/60 inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            tab.active
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
