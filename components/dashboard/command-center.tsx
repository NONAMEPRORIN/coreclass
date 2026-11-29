import Link from "next/link";
import { CalendarClock, ClipboardCheck, FolderOpen, Vote } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CommandCenterData } from "@/lib/queries/command-center";
import { CALENDAR_CATEGORY_META, formatDateTime, formatRelative } from "@/lib/utils";

export function CommandCenter({ command, role }: { command: CommandCenterData; role: "admin" | "teacher" | "student" }) {
  const staff = role !== "student";
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>ศูนย์ปฏิบัติการ</CardTitle>
          <p className="mt-1 text-sm text-muted">สิ่งที่ต้องจัดการและกำหนดการที่กำลังจะมาถึง</p>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 pt-4 md:grid-cols-2 xl:grid-cols-4">
        {staff ? (
          <div className="border border-line bg-surface-muted p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
              <ClipboardCheck className="size-3.5" /> คำขอรออนุมัติ
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-ink">{command.pendingRegistrations}</p>
            <p className="mt-0.5 text-[11px] text-muted">
              คำขอลงทะเบียน • การเงินรออนุมัติ {command.pendingExpenseApprovals}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link href="/registrations" className="text-[11px] font-semibold text-brand hover:underline">
                ตรวจสอบคำขอ →
              </Link>
              {command.pendingExpenseApprovals > 0 ? (
                <Link href="/financial-ledger/expenses" className="text-[11px] font-semibold text-brand hover:underline">
                  อนุมัติการเงิน →
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="border border-line bg-surface-muted p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            <CalendarClock className="size-3.5" /> การเข้าเรียน
          </p>
          {staff ? (
            <>
              <p className="mt-2 text-2xl font-bold tracking-tight text-ink">{command.attendance.pendingClasses}</p>
              <p className="mt-0.5 text-[11px] text-muted">ห้องที่ยังไม่บันทึกวันนี้ • ขาด {command.attendance.absent} คน</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-bold tracking-tight text-ink">{command.attendance.rate ?? 0}%</p>
              <p className="mt-0.5 text-[11px] text-muted">อัตราการเข้าเรียน 30 วัน • ขาด {command.attendance.absent} ครั้ง</p>
            </>
          )}
          <Link href="/attendance" className="mt-2 inline-block text-[11px] font-semibold text-brand hover:underline">
            เปิดการเข้าเรียน →
          </Link>
        </div>

        <div className="border border-line bg-surface-muted p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            <Vote className="size-3.5" /> โพลที่เปิดอยู่
          </p>
          {command.openPolls.length === 0 ? (
            <p className="mt-2 text-[12px] text-muted">ยังไม่มีโพลที่เปิดรับความคิดเห็น</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {command.openPolls.slice(0, 2).map((poll) => (
                <li key={poll.id} className="text-[11.5px] leading-4 text-ink-soft">
                  <Link href="/polls" className="font-semibold text-ink hover:underline">
                    {poll.title}
                  </Link>
                  <span className="block text-[10px] text-muted">
                    {poll.class_name ?? "ห้องเรียน"} • ปิด {formatRelative(poll.closes_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/polls" className="mt-2 inline-block text-[11px] font-semibold text-brand hover:underline">
            ดูโพลทั้งหมด →
          </Link>
        </div>

        <div className="border border-line bg-surface-muted p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            <FolderOpen className="size-3.5" /> กิจกรรม / แหล่งเรียนรู้
          </p>
          {command.upcomingEvents.length === 0 ? (
            <p className="mt-2 text-[12px] text-muted">ไม่มีกิจกรรมที่กำลังจะมาถึง</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {command.upcomingEvents.slice(0, 2).map((event) => (
                <li key={event.id} className="text-[11.5px] leading-4 text-ink-soft">
                  <Link href="/calendar" className="font-semibold text-ink hover:underline">
                    {event.title}
                  </Link>
                  <span className="block text-[10px] text-muted">
                    {CALENDAR_CATEGORY_META[event.category].label} • {formatDateTime(event.starts_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Link href="/calendar" className="text-[11px] font-semibold text-brand hover:underline">
              ปฏิทิน →
            </Link>
            <Badge tone="neutral">
              <Link href="/resources">{command.resourceCount} แหล่งเรียนรู้</Link>
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
