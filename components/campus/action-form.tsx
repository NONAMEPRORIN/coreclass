"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/types";

type Action = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

export function ActionForm({
  action,
  children,
  submitLabel = "บันทึก",
  pendingText,
  className,
  resetOnSuccess = false,
  footer,
}: {
  action: Action;
  children: ReactNode;
  submitLabel?: string;
  pendingText?: string;
  className?: string;
  resetOnSuccess?: boolean;
  footer?: ReactNode;
}) {
  const [state, formAction] = useActionState<ActionResult | null, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message ?? "บันทึกเรียบร้อยแล้ว");
      if (resetOnSuccess) formRef.current?.reset();
      router.refresh();
    } else {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className={className}>
      {children}
      {state && !state.ok ? (
        <p className="flex items-start gap-2 rounded-md border border-coral/50 bg-coral-soft px-3 py-2 text-xs font-medium text-rose-700">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton pendingText={pendingText ?? "กำลังบันทึก…"}>{submitLabel}</SubmitButton>
        {footer}
      </div>
    </form>
  );
}