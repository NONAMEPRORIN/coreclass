"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/types";

type Action = (formData: FormData) => Promise<ActionResult | void>;

export function ActionButton({
  action,
  payload = {},
  children,
  variant = "secondary",
  size = "sm",
  className,
  confirmTitle,
  confirmDescription,
  confirmLabel = "ยืนยัน",
  successMessage,
  icon,
  title,
}: {
  action: Action;
  payload?: Record<string, string | number | undefined>;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "soft" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  className?: string;
  confirmTitle?: string;
  confirmDescription?: string;
  confirmLabel?: string;
  successMessage?: string;
  icon?: ReactNode;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const run = () => {
    startTransition(async () => {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined) formData.set(key, String(value));
      });
      try {
        const result = await action(formData);
        if (result && !result.ok) {
          toast.error(result.message);
          return;
        }
        toast.success(successMessage ?? result?.message ?? "ดำเนินการสำเร็จ");
        setOpen(false);
        router.refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "เกิดข้อผิดพลาด กรุณาลองใหม่");
      }
    });
  };

  if (!confirmTitle) {
    return (
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={pending}
        onClick={run}
        title={title}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : icon}
        {children}
      </Button>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
        title={title}
      >
        {icon}
        {children}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={confirmTitle} description={confirmDescription} size="sm">
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
            ยกเลิก
          </Button>
          <Button type="button" variant="danger" onClick={run} disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </div>
      </Modal>
    </>
  );
}
