"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveMember } from "@/lib/actions/members";
import type { ActionResult } from "@/types";

export function MemberForm({
  member,
  classes,
  triggerLabel = "แก้ไขสมาชิก",
  variant = "secondary",
  size = "sm",
  iconOnly = false,
}: {
  member: { id: string; full_name: string; role: string; status: string; class_id: string | null };
  classes: { id: string; name: string }[];
  triggerLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveMember, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกข้อมูลแล้ว");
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
        <Pencil className="size-4" />
        {iconOnly ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="แก้ไขข้อมูลสมาชิก"
        description="บทบาทและห้องเรียนถูกบังคับใช้ทั้งในระบบและฐานข้อมูล"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          <input type="hidden" name="id" value={member.id} />

          <Field label="ชื่อ-นามสกุล" htmlFor="full_name" required error={state && !state.ok ? state.fieldErrors?.full_name : undefined}>
            <Input id="full_name" name="full_name" defaultValue={member.full_name} required />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="บทบาท" htmlFor="role" required>
              <Select id="role" name="role" defaultValue={member.role} required>
                <option value="student">นักเรียน</option>
                <option value="teacher">ครูผู้สอน</option>
                <option value="school_staff">เจ้าหน้าที่โรงเรียน</option>
                <option value="canteen_vendor">ผู้ค้าโรงอาหาร</option>
                <option value="admin">ผู้ดูแลระบบ</option>
              </Select>
            </Field>
            <Field label="สถานะบัญชี" htmlFor="status" required>
              <Select id="status" name="status" defaultValue={member.status} required>
                {member.status === "pending" ? <option value="pending">รออนุมัติ</option> : null}
                <option value="active">ใช้งาน</option>
                <option value="inactive">ปิดใช้งาน</option>
              </Select>
            </Field>
          </div>

          <Field label="ห้องเรียน" htmlFor="class_id" hint="ใช้กับนักเรียนเป็นหลัก">
            <Select id="class_id" name="class_id" defaultValue={member.class_id ?? ""}>
              <option value="">ไม่ระบุห้องเรียน</option>
              {classes.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </Select>
          </Field>

          {state && !state.ok ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {state.message}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <SubmitButton pendingText="กำลังบันทึก…">บันทึก</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
