"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveSubject } from "@/lib/actions/subjects";
import type { ActionResult } from "@/types";

type SubjectInitial = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  class_id: string | null;
  teacher_id: string | null;
  color: string;
};

export function SubjectForm({
  classes,
  teachers,
  subject,
  isAdmin,
  triggerLabel = "เพิ่มวิชา",
  variant = "primary",
  size = "md",
  iconOnly = false,
}: {
  classes: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
  subject?: SubjectInitial;
  isAdmin: boolean;
  triggerLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveSubject, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกวิชาแล้ว");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => {
          setNonce((value) => value + 1);
          setOpen(true);
        }}
        title={triggerLabel}
      >
        {subject ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {iconOnly ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={subject ? "แก้ไขรายวิชา" : "เพิ่มรายวิชาใหม่"}
        description="วิชาจะผูกกับห้องเรียนและครูผู้สอนหนึ่งคน"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          {subject ? <input type="hidden" name="id" value={subject.id} /> : null}

          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Field label="ชื่อวิชา" htmlFor="name" required error={state && !state.ok ? state.fieldErrors?.name : undefined}>
              <Input id="name" name="name" defaultValue={subject?.name} placeholder="เช่น คณิตศาสตร์พื้นฐาน" required />
            </Field>
            <Field label="รหัสวิชา" htmlFor="code" required error={state && !state.ok ? state.fieldErrors?.code : undefined}>
              <Input id="code" name="code" defaultValue={subject?.code} placeholder="MATH101" className="uppercase" required />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ห้องเรียน" htmlFor="class_id" required error={state && !state.ok ? state.fieldErrors?.class_id : undefined}>
              <Select id="class_id" name="class_id" defaultValue={subject?.class_id ?? ""} required>
                <option value="">เลือกห้องเรียน</option>
                {classes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </Select>
            </Field>

            {isAdmin ? (
              <Field label="ครูผู้สอน" htmlFor="teacher_id" required error={state && !state.ok ? state.fieldErrors?.teacher_id : undefined}>
                <Select id="teacher_id" name="teacher_id" defaultValue={subject?.teacher_id ?? ""} required>
                  <option value="">เลือกครูผู้สอน</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <Field label="ครูผู้สอน" hint="ระบบกำหนดเป็นบัญชีของคุณอัตโนมัติ">
                <Input value="ฉัน (ครูผู้สอน)" disabled />
              </Field>
            )}
          </div>

          <Field label="สีประจำวิชา" htmlFor="color">
            <input
              id="color"
              name="color"
              type="color"
              defaultValue={subject?.color ?? "#6366f1"}
              className="h-11 w-20 cursor-pointer rounded-xl border border-line bg-white p-1"
            />
          </Field>

          <Field label="คำอธิบายรายวิชา" htmlFor="description">
            <Textarea
              id="description"
              name="description"
              defaultValue={subject?.description ?? ""}
              placeholder="เนื้อหาสาระสำคัญของรายวิชา…"
              rows={3}
            />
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
            <SubmitButton pendingText="กำลังบันทึก…">{subject ? "บันทึกการแก้ไข" : "เพิ่มวิชา"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
