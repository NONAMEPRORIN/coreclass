"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Bell, Menu, Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { SidebarContent } from "@/components/layout/sidebar-content";
import { signOut } from "@/lib/actions/auth";
import { ROLE_META } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

export function AppShell({
  user,
  unreadCount,
  pendingApprovals = 0,
  isTreasurer = false,
  canManageRanks = false,
  children,
}: {
  user: SessionUser;
  unreadCount: number;
  pendingApprovals?: number;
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
          pendingApprovals={pendingApprovals}
          isTreasurer={isTreasurer}
          canManageRanks={canManageRanks}
        />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="ปิดเมนู"
            className="absolute inset-0 animate-fade-in bg-ink/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[284px] animate-slide-in">
            <SidebarContent
              user={user}
              unreadCount={unreadCount}
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
              onSignOut={handleSignOut}
              pending={pending}
              mobile
              pendingApprovals={pendingApprovals}
              isTreasurer={isTreasurer}
              canManageRanks={canManageRanks}
            />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-20 border-b-[3px] border-ink bg-white">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded border-2 border-ink bg-white p-2 text-ink transition hover:bg-brand lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="size-5" />
            </button>

            <form action="/search" method="get" className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                name="q"
                placeholder="ค้นหางาน วิชา สมาชิก หรือแหล่งเรียนรู้…"
                aria-label="ค้นหา"
                className="h-10 w-full rounded-md border-2 border-ink/45 bg-surface-muted pl-9 pr-3 text-[13px] text-ink outline-none transition placeholder:text-muted/70 hover:border-ink focus:border-ink focus:bg-white focus:ring-2 focus:ring-brand"
              />
            </form>

            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/notifications"
                className="relative flex size-10 items-center justify-center rounded-md border-2 border-ink bg-white text-ink transition hover:bg-brand"
                aria-label="การแจ้งเตือน"
              >
                <Bell className="size-[18px]" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1.5 -top-1.5 flex min-w-[18px] items-center justify-center rounded border border-ink bg-coral px-1 text-[9px] font-bold text-ink">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </Link>
              <Link
                href="/profile"
                className="hidden items-center gap-2 rounded-md border-2 border-ink bg-white py-1 pl-1 pr-3 transition hover:bg-brand-soft sm:flex"
              >
                <Avatar name={user.fullName} src={user.avatarUrl} size="xs" />
                <span className="min-w-0">
                  <span className="block max-w-[140px] truncate text-[11.5px] font-bold text-ink">{user.fullName}</span>
                  <span className="block text-[9.5px] font-medium text-muted">{roleMeta.label}</span>
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="page-enter">{children}</div>
        </main>
      </div>
    </div>
  );
}
