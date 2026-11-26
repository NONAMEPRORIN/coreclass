"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { sendAnnouncement } from "@/lib/actions/notifications";
import type { ActionResult } from "@/types";

export function AnnouncementForm() {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(sendAnnouncement, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "ส่งประกาศแล้ว");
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
        <Megaphone className="size-4" /> ส่งประกาศ
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="ส่งประกาศถึงสมาชิก"
        description="ประกาศจะแสดงในการแจ้งเตือนของผู้รับที่เลือก"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          <Field label="หัวข้อประกาศ" htmlFor="title" required error={state && !state.ok ? state.fieldErrors?.title : undefined}>
            <Input id="title" name="title" placeholder="เช่น ประกาศตารางสอบกลางภาค" required />
          </Field>
          <Field label="รายละเอียด" htmlFor="body" required>
            <Textarea id="body" name="body" rows={4} placeholder="รายละเอียดของประกาศ…" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ผู้รับ" htmlFor="audience">
              <Select id="audience" name="audience" defaultValue="all">
                <option value="all">ทุกคน</option>
                <option value="students">นักเรียน</option>
                <option value="teachers">ครูผู้สอน</option>
              </Select>
            </Field>
            <Field label="ลิงก์ปลายทาง" htmlFor="link">
              <Select id="link" name="link" defaultValue="/dashboard">
                <option value="/dashboard">แดชบอร์ด</option>
                <option value="/assignments">งานที่ได้รับมอบหมาย</option>
                <option value="/timetable">ตารางเรียน</option>
                <option value="/subjects">รายวิชา</option>
              </Select>
            </Field>
          </div>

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
            <SubmitButton pendingText="กำลังส่ง…">ส่งประกาศ</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
