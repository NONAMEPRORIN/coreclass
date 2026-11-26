"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Bell, Menu, Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SidebarContent } from "@/components/layout/sidebar-content";
import { signOut } from "@/lib/actions/auth";
import { ROLE_META } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

export function AppShell({
  user,
  unreadCount,
  isTreasurer = false,
  canManageRanks = false,
  children,
}: {
  user: SessionUser;
  unreadCount: number;
  isTreasurer?: boolean;
  canManageRanks?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const roleMeta = ROLE_META[user.role];

  const handleSignOut = () => {
    startTransition(async () => {
      await signOut();
    });
  };

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] lg:block">
        <SidebarContent
          user={user}
          unreadCount={unreadCount}
          pathname={pathname}
          onSignOut={handleSignOut}
          pending={pending}
          isTreasurer={isTreasurer}
          canManageRanks={canManageRanks}
        />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="ปิดเมนู"
            className="absolute inset-0 bg-navy/50 backdrop-blur-sm animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[280px] animate-slide-in">
            <SidebarContent
              user={user}
              unreadCount={unreadCount}
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
              onSignOut={handleSignOut}
              pending={pending}
              mobile
              isTreasurer={isTreasurer}
              canManageRanks={canManageRanks}
            />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-20 border-b border-line/80 bg-white/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-line bg-white p-2 text-ink-soft shadow-sm lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="size-5" />
            </button>

            <form action="/search" method="get" className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                name="q"
                placeholder="ค้นหางาน วิชา หรือสมาชิก…"
                aria-label="ค้นหา"
                className="h-10 w-full rounded-xl border border-line bg-canvas/70 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/80 hover:border-brand/30 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
              />
            </form>

            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/notifications"
                className="relative flex size-10 items-center justify-center rounded-xl border border-line bg-white text-ink-soft shadow-sm transition hover:text-brand"
                aria-label="การแจ้งเตือน"
              >
                <Bell className="size-[18px]" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </Link>
              <Link
                href="/profile"
                className="hidden items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition hover:border-brand/30 sm:flex"
              >
                <Avatar name={user.fullName} src={user.avatarUrl} size="xs" />
                <span className="max-w-[140px] truncate text-xs font-semibold text-ink">{user.fullName}</span>
                <Badge tone={roleMeta.tone} className="hidden md:inline-flex">
                  {roleMeta.label}
                </Badge>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="page-enter">{children}</div>
        </main>
      </div>
    </div>
  );
}
