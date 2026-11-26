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
  mobile?: boolean;
  isTreasurer?: boolean;
  canManageRanks?: boolean;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const sections = navForRole(user.role, { treasurer: isTreasurer, ranks: canManageRanks });
  const roleMeta = ROLE_META[user.role];

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#151735] via-[#12142e] to-[#0d0f24] text-slate-300">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-black text-white shadow-brand">
          CH
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-bold tracking-[0.16em] text-white">CLASSROOM HUB</p>
          <p className="text-[11px] text-slate-400">ระบบจัดการสถานศึกษา</p>
        </div>
        {mobile ? (
          <button
            type="button"
            onClick={onNavigate}
            className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-white/10"
            aria-label="ปิดเมนู"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        {sections.map((section) => (
          <div key={section.title} className="mb-4">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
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
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition",
                        active
                          ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                          : "text-slate-400 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {active ? (
                        <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-gradient-to-b from-indigo-400 to-violet-400" />
                      ) : null}
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0",
                          active ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300",
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                      {item.href === "/notifications" && unreadCount > 0 ? (
                        <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {unreadCount > 9 ? "9+" : unreadCount}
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

      <div className="border-t border-white/10 p-3">
        <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          {roleMeta.label}
          {user.className ? ` · ${user.className}` : ""}
        </p>
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition hover:bg-white/5"
          >
            <Avatar name={user.fullName} src={user.avatarUrl} size="sm" className="ring-white/20" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-white">{user.fullName}</span>
              <span className="block truncate text-[11px] text-slate-400">{user.email}</span>
            </span>
            <ChevronDown className={cn("size-4 text-slate-500 transition", profileOpen && "rotate-180")} />
          </button>
          {profileOpen ? (
            <div className="absolute bottom-[calc(100%+8px)] left-0 right-0 overflow-hidden rounded-xl border border-white/10 bg-[#191c3d] p-1.5 shadow-pop animate-scale-in">
              <Link
                href="/profile"
                onClick={onNavigate}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Settings2 className="size-3.5" /> ตั้งค่าโปรไฟล์
              </Link>
              <button
                type="button"
                onClick={onSignOut}
                disabled={pending}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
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
