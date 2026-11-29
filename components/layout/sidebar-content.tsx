"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, LogOut, Settings2, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { navForRole } from "@/components/layout/nav";
import { cn, ROLE_META } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

export function SidebarContent({
  user,
  unreadCount,
  pathname,
  onNavigate,
  onSignOut,
  pending,
  pendingApprovals = 0,
  mobile,
  isTreasurer = false,
  canManageRanks = false,
}: {
  user: SessionUser;
  unreadCount: number;
  pathname: string;
  onNavigate?: () => void;
  onSignOut: () => void;
  pending: boolean;
  pendingApprovals?: number;
  mobile?: boolean;
  isTreasurer?: boolean;
  canManageRanks?: boolean;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const sections = navForRole(user.role, {
    treasurer: isTreasurer,
    ranks: canManageRanks,
    permissions: user.permissions,
  });
  const roleMeta = ROLE_META[user.role];

  return (
    <div className="flex h-full flex-col border-r-[3px] border-ink bg-canvas text-ink">
      <div className="flex items-center gap-3 border-b-2 border-ink px-4 py-4">
        <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-ink text-sm font-bold text-[#FFF8E8]">
          CH
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-bold tracking-[0.14em] text-ink">CLASSROOM HUB</p>
          <p className="truncate text-[10px] text-muted">ระบบจัดการสถานศึกษา</p>
        </div>
        {mobile ? (
          <button
            type="button"
            onClick={onNavigate}
            className="ml-auto rounded border border-ink/20 p-1.5 text-ink-soft hover:border-ink hover:bg-brand"
            aria-label="ปิดเมนู"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <nav className="no-scrollbar flex-1 overflow-y-auto px-2.5 pb-4 pt-3">
        {sections.map((section) => (
          <div key={section.title} className="mb-4">
            <p className="px-2.5 pb-1.5 text-[9.5px] font-bold uppercase tracking-[0.18em] text-muted">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "group flex items-center gap-2.5 rounded px-2.5 py-2 text-[13px] transition",
                        active
                          ? "border-2 border-ink bg-brand font-bold text-ink"
                          : "border-2 border-transparent font-medium text-ink-soft hover:border-ink/15 hover:bg-white hover:text-ink",
                      )}
                    >
                      <Icon className={cn("size-4 shrink-0", active ? "text-ink" : "text-muted group-hover:text-ink")} />
                      <span className="truncate">{item.label}</span>
                      {item.href === "/notifications" && unreadCount > 0 ? (
                        <span className="ml-auto rounded border border-ink bg-coral px-1.5 py-0.5 text-[9px] font-bold text-ink">
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      ) : null}
                      {item.href === "/registrations" && pendingApprovals > 0 ? (
                        <span className="ml-auto rounded border border-ink bg-coral px-1.5 py-0.5 text-[9px] font-bold text-ink">
                          {pendingApprovals > 9 ? "9+" : pendingApprovals}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t-2 border-ink p-2.5">
        <p className="px-2 pb-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted">
          {roleMeta.label}
          {user.className ? ` · ${user.className}` : ""}
        </p>
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            className="flex w-full items-center gap-2.5 rounded border-2 border-ink/15 bg-white p-2 text-left transition hover:border-ink"
          >
            <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-bold text-ink">{user.fullName}</span>
              <span className="block truncate text-[10.5px] text-muted">{user.email}</span>
            </span>
            <ChevronDown className={cn("size-3.5 text-muted transition", profileOpen && "rotate-180")} />
          </button>
          {profileOpen ? (
            <div className="absolute bottom-[calc(100%+8px)] left-0 right-0 overflow-hidden rounded-md border-2 border-ink bg-white p-1.5 shadow-[4px_4px_0_#111111] animate-scale-in">
              <Link
                href="/profile"
                onClick={onNavigate}
                className="flex items-center gap-2 rounded px-2.5 py-2 text-[12px] font-semibold text-ink-soft hover:bg-brand-soft hover:text-ink"
              >
                <Settings2 className="size-3.5" /> ตั้งค่าโปรไฟล์
              </Link>
              <button
                type="button"
                onClick={onSignOut}
                disabled={pending}
                className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-[12px] font-semibold text-rose-700 hover:bg-coral-soft"
              >
                <LogOut className="size-3.5" /> {pending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
