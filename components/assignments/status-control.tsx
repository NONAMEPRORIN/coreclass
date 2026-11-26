"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleDashed, Loader2, Timer } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { updateAssignmentStatus } from "@/lib/actions/assignments";
import { ASSIGNMENT_STATUS_META, cn } from "@/lib/utils";
import type { AssignmentStatus } from "@/types";

const ORDER: AssignmentStatus[] = ["pending", "in_progress", "completed"];
const ICONS = { pending: CircleDashed, in_progress: Timer, completed: Check } as const;

export function StatusControl({
  assignmentId,
  current,
  disabled,
}: {
  assignmentId: string;
  current: AssignmentStatus;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const change = (status: AssignmentStatus) => {
    if (status === current || pending) return;
    startTransition(async () => {
      const formData = new FormData();
      formData.set("id", assignmentId);
      formData.set("status", status);
      const result = await updateAssignmentStatus(formData);
      if (!result.ok) toast.error(result.message);
      else {
        toast.success(result.message ?? "อัปเดตสถานะแล้ว");
        router.refresh();
      }
    });
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-white p-1" role="group" aria-label="สถานะงาน">
      {ORDER.map((status) => {
        const meta = ASSIGNMENT_STATUS_META[status];
        const Icon = ICONS[status];
        const active = status === current;
        return (
          <button
            key={status}
            type="button"
            onClick={() => change(status)}
            disabled={disabled || pending}
            aria-pressed={active}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition disabled:opacity-50",
              active ? "bg-brand-soft text-brand" : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {pending && active ? <Loader2 className="size-3 animate-spin" /> : <Icon className="size-3.5" />}
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
