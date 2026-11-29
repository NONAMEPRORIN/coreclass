"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck2, CheckCheck, TriangleAlert } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveAttendance } from "@/lib/actions/attendance";
import { ATTENDANCE_STATUS_META } from "@/lib/utils";
import type { ActionResult, AttendanceStatus, AttendanceStudentRow } from "@/types";

export function AttendanceBoard({
  classId,
  date,
  students,
}: {
  classId: string;
  date: string;
  students: AttendanceStudentRow[];
}) {
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(students.map((row) => [row.student.id, row.status])),
  );
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveAttendance, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกการเข้าเรียนแล้ว");
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (students.length === 0) {
    return (
      <div className="px-5 py-14 text-center text-sm text-muted">
        ยังไม่มีนักเรียนที่ใช้งานอยู่ห้องนี้ — เพิ่มสมาชิกหรือยืนยันสถานะบัญชีก่อนบันทึกการเข้าเรียน
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-0">
      <input type="hidden" name="class_id" value={classId} />
      <input type="hidden" name="date" value={date} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p className="inline-flex items-center gap-2 text-xs font-semibold text-ink-soft">
          <CalendarCheck2 className="size-4" /> {students.length} คนในห้อง • {date}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setStatuses(Object.fromEntries(students.map((row) => [row.student.id, "present"])))}
        >
          <CheckCheck className="size-3.5" /> ตั้งมาทุกคน
        </Button>
      </div>

      <div className="divide-y divide-line/70">
        {students.map((row) => {
          const status = statuses[row.student.id] ?? "present";
          const meta = ATTENDANCE_STATUS_META[status];
          return (
            <div key={row.student.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)] sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={row.student.full_name} src={row.student.avatar_url} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{row.student.full_name}</p>
                  <p className="truncate text-[11px] text-muted">{row.student.email}</p>
                </div>
                {row.recorded_by ? <Badge tone="success">บันทึกแล้ว</Badge> : null}
              </div>
              <label className="sr-only" htmlFor={`status_${row.student.id}`}>
                สถานะของ {row.student.full_name}
              </label>
              <select
                id={`status_${row.student.id}`}
                name={`status_${row.student.id}`}
                value={status}
                onChange={(event) =>
                  setStatuses((current) => ({ ...current, [row.student.id]: event.target.value as AttendanceStatus }))
                }
                className="h-10 rounded-md border-2 border-ink/45 bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-ink focus:ring-2 focus:ring-brand"
              >
                {Object.entries(ATTENDANCE_STATUS_META).map(([value, item]) => (
                  <option key={value} value={value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <span aria-hidden className={`size-2 border border-ink ${meta.dot}`} />
                <Input
                  name={`note_${row.student.id}`}
                  defaultValue={row.note ?? ""}
                  placeholder="หมายเหตุ (ไม่บังคับ)"
                  maxLength={500}
                  className="h-10 text-xs"
                  aria-label={`หมายเหตุของ ${row.student.full_name}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {state && !state.ok ? (
        <div className="mx-4 mt-4 flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {state.message}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
        <p className="text-[11px] leading-5 text-muted">
          นักเรียนไม่สามารถแก้ไขการเข้าเรียนของตนเองได้ การแก้ไขย้อนหลังทำได้โดยครู/ผู้ดูแลระบบและถูกบันทึกใน activity log
        </p>
        <SubmitButton pendingText="กำลังบันทึก…" disabled={pending}>
          บันทึกการเข้าเรียน
        </SubmitButton>
      </div>
    </form>
  );
}
