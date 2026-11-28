import Link from "next/link";
import { CalendarDays, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DAY_NAMES, formatFullDate, formatTime, subjectColor, todayDayOfWeek } from "@/lib/utils";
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
    <section className="relative overflow-hidden rounded-lg border-[3px] border-ink bg-brand p-5 shadow-[6px_6px_0_#111111] sm:p-7">
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 border border-ink bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
            <Sparkles className="size-3.5" /> {eyebrow}
          </p>
          <h1 className="mt-3 text-[26px] font-bold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[32px]">
            {title} {name}
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink/75">{subtitle}</p>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-ink/65">
            <CalendarDays className="size-3.5" /> {formatFullDate()}
          </p>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </section>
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
                  className="absolute -left-[21px] top-1.5 size-2.5 border border-ink"
                  style={{ backgroundColor: subjectColor(entry.subject?.color) }}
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
