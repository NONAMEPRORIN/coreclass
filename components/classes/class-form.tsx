"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveClass } from "@/lib/actions/classes";
import type { ActionResult } from "@/types";

type ClassInitial = {
  id: string;
  name: string;
  grade_level: string;
  room: string | null;
  description: string | null;
  homeroom_teacher_id: string | null;
};

const GRADES = [
  "ประถมศึกษาปีที่ 1",
  "ประถมศึกษาปีที่ 2",
  "ประถมศึกษาปีที่ 3",
  "ประถมศึกษาปีที่ 4",
  "ประถมศึกษาปีที่ 5",
  "ประถมศึกษาปีที่ 6",
  "มัธยมศึกษาปีที่ 1",
  "มัธยมศึกษาปีที่ 2",
  "มัธยมศึกษาปีที่ 3",
  "มัธยมศึกษาปีที่ 4",
  "มัธยมศึกษาปีที่ 5",
  "มัธยมศึกษาปีที่ 6",
];

export function ClassForm({
  teachers,
  room,
  triggerLabel = "สร้างห้องเรียน",
  variant = "primary",
  size = "md",
  iconOnly = false,
}: {
  teachers: { id: string; full_name: string }[];
  room?: ClassInitial;
  triggerLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveClass, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกห้องเรียนแล้ว");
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
        {room ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {iconOnly ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={room ? "แก้ไขห้องเรียน" : "สร้างห้องเรียนใหม่"}
        description="กำหนดชื่อห้อง ระดับชั้น และครูประจำชั้น"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          {room ? <input type="hidden" name="id" value={room.id} /> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ชื่อห้องเรียน" htmlFor="name" required error={state && !state.ok ? state.fieldErrors?.name : undefined}>
              <Input id="name" name="name" defaultValue={room?.name} placeholder="เช่น ม.1/1" required />
            </Field>
            <Field label="ระดับชั้น" htmlFor="grade_level" required error={state && !state.ok ? state.fieldErrors?.grade_level : undefined}>
              <Select id="grade_level" name="grade_level" defaultValue={room?.grade_level ?? GRADES[6]} required>
                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ห้องเรียนทางกายภาพ" htmlFor="room" hint="เช่น 101, อาคาร 2">
              <Input id="room" name="room" defaultValue={room?.room ?? ""} placeholder="ระบุห้อง" />
            </Field>
            <Field label="ครูประจำชั้น" htmlFor="homeroom_teacher_id">
              <Select id="homeroom_teacher_id" name="homeroom_teacher_id" defaultValue={room?.homeroom_teacher_id ?? ""}>
                <option value="">ยังไม่กำหนด</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.full_name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="คำอธิบาย" htmlFor="description">
            <Textarea id="description" name="description" defaultValue={room?.description ?? ""} placeholder="ข้อมูลเพิ่มเติมของห้องเรียน" rows={3} />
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
            <SubmitButton pendingText="กำลังบันทึก…">{room ? "บันทึกการแก้ไข" : "สร้างห้องเรียน"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
