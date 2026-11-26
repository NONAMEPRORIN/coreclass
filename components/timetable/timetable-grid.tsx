"use client";

import { useMemo, useState } from "react";
import { Clock3, MapPin, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { TimetableForm } from "@/components/timetable/timetable-form";
import { deleteTimetableEntry } from "@/lib/actions/timetable";
import { DAY_NAMES, DAY_SHORT, formatTime, todayDayOfWeek } from "@/lib/utils";
import type { TimetableRow } from "@/types";

type Room = { id: string; name: string };
type SubjectOption = { id: string; name: string; code: string; class_id: string | null };

export function TimetableGrid({
  rows,
  classes,
  subjects,
  canManageAll,
  userId,
  showClass,
}: {
  rows: TimetableRow[];
  classes: Room[];
  subjects: SubjectOption[];
  canManageAll: boolean;
  userId: string;
  showClass: boolean;
}) {
  const today = todayDayOfWeek();
  const days = useMemo(() => {
    const used = new Set(rows.map((row) => row.day_of_week));
    return [1, 2, 3, 4, 5, 6, 7].filter((day) => day <= 5 || used.has(day));
  }, [rows]);

  const [selectedDay, setSelectedDay] = useState(days.includes(today) ? today : days[0] ?? 1);

  const byDay = (day: number) =>
    rows
      .filter((row) => row.day_of_week === day)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const renderCard = (row: TimetableRow) => {
    const color = row.subject?.color ?? "#6366f1";
    const canManage = canManageAll || row.teacher_id === userId;
    return (
      <div
        key={row.id}
        className="rounded-xl border border-line/80 border-l-4 bg-white p-3 shadow-sm transition hover:shadow-md"
        style={{ borderLeftColor: color, backgroundColor: `${color}0a` }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-soft">
            <Clock3 className="size-3" />
            {formatTime(row.start_time)}–{formatTime(row.end_time)}
          </span>
          {showClass ? <Badge tone="neutral">{row.class?.name ?? "—"}</Badge> : null}
        </div>
        <p className="mt-1.5 truncate text-sm font-semibold text-ink">{row.subject?.name ?? "—"}</p>
        <div className="mt-1 space-y-0.5 text-[11px] text-muted">
          <p className="flex items-center gap-1">
            <MapPin className="size-3" /> {row.room ?? "ไม่ระบุห้อง"}
          </p>
          <p className="flex items-center gap-1 truncate">
            <UserRound className="size-3" /> {row.teacher?.full_name ?? "ยังไม่กำหนดครู"}
          </p>
        </div>
        {canManage ? (
          <div className="mt-2 flex items-center gap-1 border-t border-line/70 pt-2">
            <div className="[&_button]:!gap-0 [&_button]:!px-0">
              <TimetableForm
                classes={classes}
                subjects={subjects}
                entry={{
                  id: row.id,
                  class_id: row.class_id,
                  subject_id: row.subject_id,
                  day_of_week: row.day_of_week,
                  start_time: row.start_time,
                  end_time: row.end_time,
                  room: row.room,
                }}
                triggerLabel="แก้ไขคาบเรียน"
                variant="ghost"
                size="icon"
                iconOnly
              />
            </div>
            <ActionButton
              action={deleteTimetableEntry}
              payload={{ id: row.id }}
              confirmTitle="ลบคาบเรียน"
              confirmDescription="ต้องการลบคาบเรียนนี้ออกจากตารางเรียนหรือไม่"
              confirmLabel="ลบคาบเรียน"
              variant="ghost"
              size="icon"
              className="text-muted hover:bg-rose-50 hover:text-rose-600"
              icon={<span className="text-[10px] font-bold">ลบ</span>}
            >
              <span className="sr-only">ลบ</span>
            </ActionButton>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto pb-3 lg:hidden">
        {days.map((day) => (
          <Button
            key={day}
            type="button"
            size="sm"
            variant={selectedDay === day ? "primary" : "secondary"}
            onClick={() => setSelectedDay(day)}
          >
            {DAY_SHORT[day]}
          </Button>
        ))}
      </div>

      <div className="hidden gap-3 lg:grid" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map((day) => (
          <div key={day} className="rounded-2xl border border-line bg-canvas/50 p-2.5">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-xs font-bold text-ink">{DAY_NAMES[day]}</p>
              {day === today ? <Badge tone="brand">วันนี้</Badge> : null}
            </div>
            <div className="space-y-2">
              {byDay(day).length === 0 ? (
                <p className="rounded-lg border border-dashed border-line py-6 text-center text-[11px] text-muted">
                  ไม่มีคาบเรียน
                </p>
              ) : (
                byDay(day).map(renderCard)
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="lg:hidden">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-bold text-ink">วัน{DAY_NAMES[selectedDay]}</p>
          {selectedDay === today ? <Badge tone="brand">วันนี้</Badge> : null}
        </div>
        <div className="space-y-2">
          {byDay(selectedDay).length === 0 ? (
            <p className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">ว่าง</p>
          ) : (
            byDay(selectedDay).map(renderCard)
          )}
        </div>
      </div>
    </div>
  );
}
