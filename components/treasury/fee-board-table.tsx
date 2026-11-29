"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { ChargeBadge } from "@/components/treasury/status-badges";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";
import type { ClassFeeBoardRow } from "@/types/treasury";

const STATUS_OPTIONS = [
  { value: "", label: "ทุกสถานะ" },
  { value: "paid", label: "ชำระครบ" },
  { value: "partial", label: "ชำระบางส่วน" },
  { value: "unpaid", label: "ยังไม่ชำระ" },
  { value: "overdue", label: "ค้างชำระ" },
  { value: "waived", label: "ยกเว้น" },
];

export function FeeBoardTable({ rows, classId }: { rows: ClassFeeBoardRow[]; classId: string }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (search && !row.full_name.toLowerCase().includes(search)) return false;
      return true;
    });
  }, [rows, query, status]);

  const filteredOutstanding = filtered.reduce((sum, row) => sum + row.outstanding, 0);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
        <div className="relative lg:max-w-xs lg:flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาชื่อนักเรียน…"
            aria-label="ค้นหาชื่อนักเรียน"
            className="h-11 w-full rounded-md border-2 border-ink/55 bg-white pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/65 hover:border-ink focus:border-ink focus:ring-2 focus:ring-brand"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="กรองสถานะการชำระ"
          className="h-11 rounded-md border-2 border-ink/55 bg-white px-3 pr-8 text-[13px] font-semibold text-ink outline-none transition hover:border-ink focus:border-ink focus:ring-2 focus:ring-brand"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted lg:ml-auto">
          <span className="border border-line bg-surface-muted px-2.5 py-1 font-semibold text-ink-soft">
            {filtered.length}/{rows.length} คน
          </span>
          <span className="border border-coral/30 bg-coral-soft px-2.5 py-1 font-semibold text-rose-700">
            ค้างในมุมมองนี้ {baht(filteredOutstanding)}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title="ไม่พบนักเรียน"
          description="ลองปรับคำค้นหาหรือตัวกรองสถานะ"
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13px]">
            <thead>
              <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">นักเรียน</th>
                <th className="px-4 py-3">สัปดาห์ที่ชำระ</th>
                <th className="px-4 py-3 text-right">ต้องชำระ</th>
                <th className="px-4 py-3 text-right">ชำระแล้ว</th>
                <th className="px-4 py-3 text-right">คงค้าง</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3">ชำระล่าสุด</th>
                <th className="px-4 py-3 text-right">ประวัติ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.student_id} className="border-b border-line/70 last:border-0 hover:bg-surface-muted">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={row.full_name} src={row.avatar_url} size="xs" />
                      <span className="font-semibold text-ink">{row.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-soft">
                    {row.weeks_paid}/{row.weeks_total} สัปดาห์
                    {row.weeks_open > 0 ? <span className="ml-1 text-rose-600">· ค้าง {row.weeks_open}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-right text-ink-soft">{baht(row.amount_due)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-700">{baht(row.amount_paid)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-ink">{baht(row.outstanding)}</td>
                  <td className="px-4 py-3">
                    <ChargeBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {row.last_paid_on ? formatDate(row.last_paid_on) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/treasury/fees/${row.student_id}?class=${classId}`}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      ดูประวัติ →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
