"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Link2, Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveResource } from "@/lib/actions/resources";
import type { ActionResult } from "@/types";

type SubjectOption = { id: string; name: string; code: string; class_id: string | null };

export function ResourceForm({
  classes,
  subjects,
  isAdmin,
}: {
  classes: { id: string; name: string }[];
  subjects: SubjectOption[];
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState("");
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveResource, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "เพิ่มแหล่งเรียนรู้แล้ว");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const openForm = () => {
    setClassId(classes[0]?.id ?? "");
    setSubjectId("");
    setNonce((value) => value + 1);
    setOpen(true);
  };

  const subjectOptions = subjects.filter((subject) => subject.class_id === classId);

  return (
    <>
      <Button type="button" onClick={openForm}>
        <Plus className="size-4" /> เพิ่มแหล่งเรียนรู้
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="เพิ่มแหล่งเรียนรู้"
        description="อัปโหลดไฟล์หรือแนบลิงก์ภายนอกให้ห้องเรียน/รายวิชา ไฟล์จะถูกเก็บแบบ private"
        size="lg"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          <Field label="ชื่อแหล่งเรียนรู้" htmlFor="resource-title" required error={state && !state.ok ? state.fieldErrors?.title : undefined}>
            <Input id="resource-title" name="title" placeholder="เช่น สรุปบทที่ 3 / แบบฝึกหัดทบทวน" maxLength={160} required />
          </Field>

          <Field label="รายละเอียด (ไม่บังคับ)" htmlFor="resource-description">
            <Textarea id="resource-description" name="description" rows={2} placeholder="คำอธิบาย เนื้อหา หรือวิธีใช้" maxLength={2000} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ห้องเรียน" htmlFor="resource-class" error={state && !state.ok ? state.fieldErrors?.class_id : undefined}>
              <Select
                id="resource-class"
                name="class_id"
                value={classId}
                onChange={(event) => {
                  setClassId(event.target.value);
                  setSubjectId("");
                }}
              >
                {isAdmin ? <option value="">ทั้งสถานศึกษา</option> : null}
                {classes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="รายวิชา (ไม่บังคับ)" htmlFor="resource-subject">
              <Select
                id="resource-subject"
                name="subject_id"
                value={subjectId}
                onChange={(event) => setSubjectId(event.target.value)}
                disabled={!classId || subjectOptions.length === 0}
              >
                <option value="">ไม่ระบุวิชา</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} · {subject.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="ไฟล์แนบ"
              htmlFor="resource-file"
              hint="PDF, Word, Excel, PowerPoint, TXT, CSV, รูปภาพ — ไม่เกิน 20 MB"
              error={state && !state.ok ? state.fieldErrors?.file : undefined}
            >
              <div className="flex h-11 items-center rounded-md border-2 border-ink/55 bg-white px-3">
                <input
                  id="resource-file"
                  name="file"
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.webp,.gif"
                  className="w-full text-xs text-ink-soft file:mr-3 file:rounded file:border file:border-ink/30 file:bg-surface-muted file:px-2 file:py-1 file:text-[11px] file:font-semibold file:text-ink"
                />
              </div>
            </Field>
            <Field
              label="หรือแนบลิงก์ภายนอก"
              htmlFor="resource-link"
              hint="Google Drive, YouTube, เว็บไซต์บทเรียน ฯลฯ"
              error={state && !state.ok ? state.fieldErrors?.external_url : undefined}
            >
              <Input id="resource-link" name="external_url" type="url" placeholder="https://…" />
            </Field>
          </div>

          <p className="flex items-start gap-2 border border-line bg-surface-muted p-3 text-[11px] leading-5 text-muted">
            <FileUp className="mt-0.5 size-3.5 shrink-0" />
            เลือกอย่างใดอย่างหนึ่ง: ไฟล์แนบหรือลิงก์ ระบบตรวจชนิดไฟล์ ขนาด และสิทธิ์การเข้าถึงที่ฝั่งเซิร์ฟเวอร์
            <Link2 className="mt-0.5 size-3.5 shrink-0" />
          </p>

          {state && !state.ok ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {state.message}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <SubmitButton pendingText="กำลังบันทึก…">บันทึกแหล่งเรียนรู้</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
