import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DAY_NAMES, formatTime, subjectColor, todayDayOfWeek } from "@/lib/utils";
import type { ScheduleItem } from "@/lib/queries/dashboard";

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
