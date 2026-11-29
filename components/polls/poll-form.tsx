"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { createPoll } from "@/lib/actions/polls";
import { toDateTimeInput } from "@/lib/utils";
import type { ActionResult } from "@/types";

export function PollForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [options, setOptions] = useState(["", ""]);
  const [closesAt, setClosesAt] = useState("");
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(createPoll, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "สร้างโพลแล้ว");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const openForm = () => {
    setOptions(["", ""]);
    setClosesAt(toDateTimeInput(new Date(Date.now() + 7 * 86400000)));
    setNonce((value) => value + 1);
    setOpen(true);
  };

  const updateOption = (index: number, value: string) => {
    setOptions((current) => current.map((option, position) => (position === index ? value : option)));
  };

  const addOption = () => {
    if (options.length >= 8) return;
    setOptions((current) => [...current, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((current) => current.filter((_, position) => position !== index));
  };

  return (
    <>
      <Button type="button" onClick={openForm}>
        <Plus className="size-4" /> สร้างโพล
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="สร้างโพลห้องเรียน"
        description="ถามความคิดเห็นนักเรียนในห้องแบบเลือกได้หนึ่งคำตอบ"
        size="lg"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ห้องเรียน" htmlFor="poll-class" required error={state && !state.ok ? state.fieldErrors?.class_id : undefined}>
              <Select id="poll-class" name="class_id" defaultValue={classes[0]?.id ?? ""} required>
                {classes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="ปิดรับโหวต" htmlFor="poll-closes" required error={state && !state.ok ? state.fieldErrors?.closes_at : undefined}>
              <Input
                id="poll-closes"
                name="closes_at"
                type="datetime-local"
                value={closesAt}
                onChange={(event) => setClosesAt(event.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="คำถาม" htmlFor="poll-title" required error={state && !state.ok ? state.fieldErrors?.title : undefined}>
            <Input id="poll-title" name="title" placeholder="เช่น อยากไปทัศนศึกษาที่ไหน" maxLength={160} required />
          </Field>

          <Field label="รายละเอียด (ไม่บังคับ)" htmlFor="poll-description">
            <Textarea id="poll-description" name="description" rows={2} placeholder="บริบทหรือเงื่อนไขเพิ่มเติม" maxLength={2000} />
          </Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-ink">ตัวเลือก (2–8 ข้อ)</p>
              <Button type="button" variant="ghost" size="sm" onClick={addOption} disabled={options.length >= 8}>
                <Plus className="size-3.5" /> เพิ่มตัวเลือก
              </Button>
            </div>
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  name="options"
                  value={option}
                  onChange={(event) => updateOption(index, event.target.value)}
                  placeholder={`ตัวเลือกที่ ${index + 1}`}
                  maxLength={120}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeOption(index)}
                  disabled={options.length <= 2}
                  aria-label={`ลบตัวเลือกที่ ${index + 1}`}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            {state && !state.ok && state.fieldErrors?.options ? (
              <p className="text-xs font-medium text-rose-600">{state.fieldErrors.options}</p>
            ) : null}
          </div>

          <label className="flex items-center gap-2 border border-line bg-surface-muted px-3 py-2.5 text-xs font-semibold text-ink-soft">
            <input type="checkbox" name="is_anonymous" value="1" className="size-4 accent-[#111111]" />
            โหวตแบบไม่ระบุตัวตน (ระบบไม่เปิดเผยผู้โหวต)
          </label>

          {state && !state.ok ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {state.message}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <SubmitButton pendingText="กำลังสร้าง…">
              <BarChart3 className="size-4" /> สร้างโพล
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
