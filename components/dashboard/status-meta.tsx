import { Badge } from "@/components/ui/badge";
import { ASSIGNMENT_STATUS_META, dueMeta } from "@/lib/utils";
import type { AssignmentStatus } from "@/types";

export function AssignmentStatusMeta({ status, dueDate }: { status: AssignmentStatus; dueDate: string }) {
  const due = dueMeta(dueDate);
  const meta = ASSIGNMENT_STATUS_META[status];
  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Badge tone={meta.tone}>{meta.label}</Badge>
      <span
        className={`text-[10px] font-medium ${
          due.tone === "danger" ? "text-rose-600" : due.tone === "warning" ? "text-amber-600" : "text-muted"
        }`}
      >
        {due.label}
      </span>
    </div>
  );
}
