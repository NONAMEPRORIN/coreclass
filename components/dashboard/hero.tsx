import Link from "next/link";
import { CalendarDays, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DAY_NAMES, formatFullDate, formatTime, todayDayOfWeek } from "@/lib/utils";
import type { ScheduleItem } from "@/lib/queries/dashboard";

export function WelcomeHero({
  name,
  eyebrow,
  title,
  subtitle,
  right,
}: {
  name: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="hero-grid relative overflow-hidden rounded-3xl p-6 text-white shadow-pop sm:p-8">
      <div className="absolute -right-10 -top-16 size-56 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-20 left-1/3 size-64 rounded-full bg-violet-400/20 blur-3xl" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-indigo-100 ring-1 ring-inset ring-white/20">
            <Sparkles className="size-3.5" /> {eyebrow}
          </p>
          <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
            {title} {name}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/90">{subtitle}</p>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-indigo-200">
            <CalendarDays className="size-3.5" /> {formatFullDate()}
          </p>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </div>
  );
}

export function TodaySchedule({ items, showClass = false }: { items: ScheduleItem[]; showClass?: boolean }) {
  const today = todayDayOfWeek();
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>ตารางเรียนวันนี้</CardTitle>
          <p className="mt-1 text-sm text-muted">วัน{DAY_NAMES[today]}</p>
        </div>
        <Link href="/timetable" className="text-xs font-semibold text-brand hover:underline">
          ดูทั้งหมด
        </Link>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="size-6" />}
            title="ไม่มีคาบเรียนวันนี้"
            description="ใช้เวลาทบทวนงานที่ค้างอยู่ หรือเตรียมตัวสำหรับวันถัดไป"
          />
        ) : (
          <ol className="relative space-y-3 border-l border-line pl-4">
            {items.map((entry) => (
              <li key={entry.id} className="relative">
                <span
                  className="absolute -left-[21px] top-1.5 size-2.5 rounded-full ring-4 ring-white"
                  style={{ backgroundColor: entry.subject?.color ?? "#6366f1" }}
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{entry.subject?.name ?? "—"}</p>
                    <p className="text-[11px] text-muted">
                      {formatTime(entry.start_time)}–{formatTime(entry.end_time)} • {entry.room ?? "ไม่ระบุห้อง"}
                      {showClass ? ` • ${entry.class?.name ?? ""}` : ""}
                    </p>
                  </div>
                  <Badge tone="neutral">{entry.subject?.code ?? "—"}</Badge>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
