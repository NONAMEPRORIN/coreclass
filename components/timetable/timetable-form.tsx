"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Pencil, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveTimetableEntry } from "@/lib/actions/timetable";
import { DAY_NAMES } from "@/lib/utils";
import type { ActionResult } from "@/types";

type EntryInitial = {
  id: string;
  class_id: string;
  subject_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
};

export function TimetableForm({
  classes,
  subjects,
  entry,
  triggerLabel = "เพิ่มคาบเรียน",
  variant = "primary",
  size = "md",
  iconOnly = false,
}: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string; code: string; class_id: string | null }[];
  entry?: EntryInitial;
  triggerLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [classId, setClassId] = useState(entry?.class_id ?? classes[0]?.id ?? "");
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveTimetableEntry, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกตารางเรียนแล้ว");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const subjectOptions = subjects.filter((subject) => !classId || subject.class_id === classId);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => {
          setClassId(entry?.class_id ?? classes[0]?.id ?? "");
          setNonce((value) => value + 1);
          setOpen(true);
        }}
        title={triggerLabel}
      >
        {entry ? <Pencil className="size-4" /> : <CalendarPlus className="size-4" />}
        {iconOnly ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={entry ? "แก้ไขคาบเรียน" : "เพิ่มคาบเรียน"}
        description="ระบบตรวจสอบการซ้อนทับของห้องเรียนและครูผู้สอนให้อัตโนมัติ"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          {entry ? <input type="hidden" name="id" value={entry.id} /> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ห้องเรียน" htmlFor="class_id" required error={state && !state.ok ? state.fieldErrors?.class_id : undefined}>
              <Select id="class_id" name="class_id" value={classId} onChange={(event) => setClassId(event.target.value)} required>
                <option value="">เลือกห้องเรียน</option>
                {classes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="วิชา" htmlFor="subject_id" required error={state && !state.ok ? state.fieldErrors?.subject_id : undefined}>
              <Select id="subject_id" name="subject_id" defaultValue={entry?.subject_id ?? ""} required>
                <option value="">เลือกวิชา</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} · {subject.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="วัน" htmlFor="day_of_week" required>
              <Select id="day_of_week" name="day_of_week" defaultValue={String(entry?.day_of_week ?? 1)} required>
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <option key={day} value={day}>
                    {DAY_NAMES[day]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="เริ่ม" htmlFor="start_time" required>
              <Input id="start_time" name="start_time" type="time" defaultValue={entry?.start_time.slice(0, 5) ?? "08:30"} required />
            </Field>
            <Field label="สิ้นสุด" htmlFor="end_time" required error={state && !state.ok ? state.fieldErrors?.end_time : undefined}>
              <Input id="end_time" name="end_time" type="time" defaultValue={entry?.end_time.slice(0, 5) ?? "09:20"} required />
            </Field>
          </div>

          <Field label="ห้องเรียนทางกายภาพ" htmlFor="room" hint="เช่น 101, Lab 1, สนามกีฬา">
            <Input id="room" name="room" defaultValue={entry?.room ?? ""} placeholder="ระบุห้องเรียน" />
          </Field>

          {state && !state.ok ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {state.message}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <SubmitButton pendingText="กำลังบันทึก…">{entry ? "บันทึกการแก้ไข" : "เพิ่มคาบเรียน"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
