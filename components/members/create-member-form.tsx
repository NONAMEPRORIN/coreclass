"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert, UserPlus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { createMember } from "@/lib/actions/members";
import type { ActionResult } from "@/types";

export function CreateMemberForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(createMember, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "สร้างบัญชีแล้ว");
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
        onClick={() => {
          setNonce((value) => value + 1);
          setOpen(true);
        }}
      >
        <UserPlus className="size-4" /> เพิ่มสมาชิก
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="เพิ่มสมาชิกใหม่"
        description="สร้างบัญชีผู้ใช้ใหม่และกำหนดบทบาททันที"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          <Field label="ชื่อ-นามสกุล" htmlFor="new_full_name" required error={state && !state.ok ? state.fieldErrors?.full_name : undefined}>
            <Input id="new_full_name" name="full_name" placeholder="เช่น สมชาย ใจดี" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="อีเมล" htmlFor="new_email" required error={state && !state.ok ? state.fieldErrors?.email : undefined}>
              <Input id="new_email" name="email" type="email" placeholder="user@school.ac.th" required />
            </Field>
            <Field label="รหัสผ่านชั่วคราว" htmlFor="new_password" required error={state && !state.ok ? state.fieldErrors?.password : undefined}>
              <Input id="new_password" name="password" type="text" placeholder="อย่างน้อย 8 ตัวอักษร" required />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="บทบาท" htmlFor="new_role" required>
              <Select id="new_role" name="role" defaultValue="student" required>
                <option value="student">นักเรียน</option>
                <option value="teacher">ครูผู้สอน</option>
                <option value="school_staff">เจ้าหน้าที่โรงเรียน</option>
                <option value="canteen_vendor">ผู้ค้าโรงอาหาร</option>
                <option value="admin">ผู้ดูแลระบบ</option>
              </Select>
            </Field>
            <Field label="ห้องเรียน" htmlFor="new_class_id" error={state && !state.ok ? state.fieldErrors?.class_id : undefined}>
              <Select id="new_class_id" name="class_id" defaultValue="">
                <option value="">ไม่ระบุห้องเรียน</option>
                {classes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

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
            <SubmitButton pendingText="กำลังสร้างบัญชี…">สร้างบัญชี</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
