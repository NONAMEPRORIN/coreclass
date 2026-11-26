"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Plus, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveAssignment } from "@/lib/actions/assignments";
import { dueMeta, toDateTimeInput } from "@/lib/utils";
import type { ActionResult } from "@/types";

type SubjectOption = { id: string; name: string; code: string; class_id: string | null };

type AssignmentInitial = {
  id: string;
  title: string;
  description: string | null;
  subject_id: string;
  due_date: string;
};

export function AssignmentForm({
  subjects,
  assignment,
  triggerLabel = "สร้างงานใหม่",
  size = "md",
  variant = "primary",
  iconOnly = false,
}: {
  subjects: SubjectOption[];
  assignment?: AssignmentInitial;
  triggerLabel?: string;
  size?: "sm" | "md" | "lg" | "icon";
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [initialDue, setInitialDue] = useState("");
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveAssignment, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกงานแล้ว");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const openModal = () => {
    setInitialDue(
      assignment?.due_date
        ? toDateTimeInput(assignment.due_date)
        : toDateTimeInput(new Date(Date.now() + 86400000)),
    );
    setNonce((value) => value + 1);
    setOpen(true);
  };

  return (
    <>
      <Button type="button" size={size} variant={variant} onClick={openModal} title={triggerLabel}>
        <Plus className="size-4" />
        {iconOnly ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={assignment ? "แก้ไขงาน" : "มอบหมายงานใหม่"}
        description="นักเรียนทุกคนในห้องเรียนจะได้รับการแจ้งเตือนอัตโนมัติ"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          {assignment ? <input type="hidden" name="id" value={assignment.id} /> : null}

          <Field label="ชื่องาน" htmlFor="title" required error={state && !state.ok ? state.fieldErrors?.title : undefined}>
            <Input id="title" name="title" defaultValue={assignment?.title} placeholder="เช่น แบบฝึกหัดบทที่ 3" maxLength={160} required />
          </Field>

          <Field
            label="วิชา"
            htmlFor="subject_id"
            required
            hint="ห้องเรียนจะถูกกำหนดตามวิชาที่เลือก"
            error={state && !state.ok ? state.fieldErrors?.subject_id : undefined}
          >
            <Select id="subject_id" name="subject_id" defaultValue={assignment?.subject_id ?? ""} required>
              <option value="">เลือกวิชา</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code} · {subject.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="กำหนดส่ง"
            htmlFor="due_date"
            required
            hint="เวลาอ้างอิงเขตเวลา Asia/Bangkok"
            error={state && !state.ok ? state.fieldErrors?.due_date : undefined}
          >
            <Input id="due_date" name="due_date" type="datetime-local" defaultValue={initialDue} required />
          </Field>

          <Field label="รายละเอียด" htmlFor="description" hint="อธิบายสิ่งที่ต้องส่ง เกณฑ์การให้คะแนน หรือหมายเหตุ">
            <Textarea
              id="description"
              name="description"
              defaultValue={assignment?.description ?? ""}
              placeholder="รายละเอียดของงาน…"
              rows={5}
            />
          </Field>

          {state && !state.ok ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {state.message}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <CalendarClock className="size-3.5" />
              {assignment ? dueMeta(assignment.due_date).label : "แจ้งเตือนนักเรียนทันทีหลังสร้างงาน"}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
                ยกเลิก
              </Button>
              <SubmitButton pendingText={assignment ? "กำลังบันทึก…" : "กำลังสร้าง…"}>
                {assignment ? "บันทึกการแก้ไข" : "สร้างงาน"}
              </SubmitButton>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
