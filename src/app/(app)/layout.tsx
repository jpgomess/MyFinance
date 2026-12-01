import Link from "next/link";
import { LogOut, Wallet } from "lucide-react";

import { signOutAction } from "@/app/(auth)/actions";
import { AppNav } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className="bg-muted/30 flex min-h-svh flex-col">
      <header className="bg-background/90 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-20 border-b backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight"
          >
            <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-xl shadow-sm">
              <Wallet className="size-4" />
            </span>
            <span className="hidden sm:inline">MyFinance</span>
          </Link>

          <AppNav className="hidden md:flex" />

          <div className="ml-auto flex items-center gap-2">
            <span
              className="text-muted-foreground hidden max-w-48 truncate text-sm lg:inline"
              title={user.email ?? undefined}
            >
              {user.email}
            </span>
            <form action={signOutAction}>
              <Button type="submit" variant="ghost" size="sm">
                <LogOut />
                <span className="hidden sm:inline">Sair</span>
              </Button>
            </form>
          </div>
        </div>

        <div className="mx-auto max-w-6xl overflow-x-auto px-2 pb-2 md:hidden">
          <AppNav />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
