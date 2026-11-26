"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { rankLevelLabel, rankTone } from "@/lib/ranks-ui";
import { ROLE_META } from "@/lib/utils";
import type { ClassmateProfile } from "@/lib/queries/classmates";

export function ClassmateDirectory({ members }: { members: ClassmateProfile[] }) {
  const [query, setQuery] = useState("");
  const [rankId, setRankId] = useState("");

  const rankOptions = useMemo(() => {
    const map = new Map<string, string>();
    members.forEach((member) => member.ranks.forEach((rank) => map.set(rank.id, rank.name)));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [members]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return members.filter((member) => {
      if (search && !member.full_name.toLowerCase().includes(search)) return false;
      if (rankId && !member.ranks.some((rank) => rank.id === rankId)) return false;
      return true;
    });
  }, [members, query, rankId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาชื่อเพื่อนร่วมห้อง…"
            aria-label="ค้นหาสมาชิกในห้อง"
            className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </div>
        <select
          value={rankId}
          onChange={(event) => setRankId(event.target.value)}
          aria-label="กรองตามยศ"
          className="h-11 rounded-xl border border-line bg-white px-3 pr-8 text-sm font-medium text-ink-soft shadow-sm outline-none transition hover:border-slate-300 focus:border-brand"
        >
          <option value="">ทุกยศ / ตำแหน่ง</option>
          {rankOptions.map((rank) => (
            <option key={rank.id} value={rank.id}>
              {rank.name}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted sm:ml-auto">
          แสดง {filtered.length}/{members.length} คน
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white">
          <EmptyState
            icon={<Users className="size-6" />}
            title="ไม่พบสมาชิก"
            description="ลองปรับคำค้นหาหรือตัวกรองยศ"
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((member) => (
            <Link
              key={member.id}
              href={`/classmates/${member.id}`}
              className="group rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-pop"
            >
              <div className="flex items-start gap-3">
                <Avatar name={member.full_name} src={member.avatar_url} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink group-hover:text-brand">{member.full_name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={ROLE_META[member.role].tone}>{ROLE_META[member.role].label}</Badge>
                    {member.status !== "active" ? <Badge tone="neutral">ปิดใช้งาน</Badge> : null}
                  </div>
                </div>
              </div>
              <div className="mt-3 border-t border-line/70 pt-3">
                {member.ranks.length === 0 ? (
                  <p className="text-[11px] text-muted">ยังไม่ได้รับยศพิเศษ</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {member.ranks.map((rank) => (
                      <Badge
                        key={`${rank.id}-${rank.effective_from}`}
                        tone={rankTone(rank.rank_level)}
                        title={`Rank Level ${rank.rank_level} · ${rankLevelLabel(rank.rank_level)}`}
                      >
                        {rank.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <p className="mt-3 text-right text-[11px] font-semibold text-brand group-hover:underline">
                ดูรายละเอียด →
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
