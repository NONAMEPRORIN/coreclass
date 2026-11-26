"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/types";

type Action = (formData: FormData) => Promise<ActionResult>;

/**
 * ฟอร์มในหน้าต่าง modal ที่เรียก server action โดยตรง
 * ใช้กับทุกธุรกรรมเงินของกองทุนห้องเรียน (ตรวจสิทธิ์ซ้ำที่ฐานข้อมูลเสมอ)
 */
export function ActionModal({
  action,
  title,
  description,
  trigger,
  children,
  submitLabel = "ยืนยัน",
  pendingLabel = "กำลังบันทึก…",
  triggerVariant = "primary",
  triggerSize = "md",
  triggerClassName,
  triggerIcon,
  size = "md",
}: {
  action: Action;
  title: string;
  description?: string;
  trigger: ReactNode;
  children: ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  triggerVariant?: "primary" | "secondary" | "ghost" | "danger" | "soft" | "dark";
  triggerSize?: "sm" | "md" | "lg" | "icon";
  triggerClassName?: string;
  triggerIcon?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      try {
        const result = await action(formData);
        if (!result.ok) {
          setError(result.message);
          toast.error(result.message);
          return;
        }
        toast.success(result.message ?? "ดำเนินการสำเร็จ");
        setOpen(false);
        router.refresh();
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "เกิดข้อผิดพลาด กรุณาลองใหม่";
        setError(message);
        toast.error(message);
      }
    });
  };

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        size={triggerSize}
        className={triggerClassName}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {triggerIcon}
        {trigger}
      </Button>

      <Modal
        open={open}
        onClose={() => (pending ? undefined : setOpen(false))}
        title={title}
        description={description}
        size={size}
      >
        <form onSubmit={submit} className="space-y-4">
          {children}
          {error ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {pending ? pendingLabel : submitLabel}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-start gap-3 rounded-xl border border-line bg-canvas/40 p-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 rounded border-slate-300 text-brand focus:ring-brand/30"
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}
