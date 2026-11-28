import Link from "next/link";
import { BookOpen, CalendarClock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AssignmentActions } from "@/components/assignments/assignment-actions";
import { StatusControl } from "@/components/assignments/status-control";
import { ASSIGNMENT_STATUS_META, dueMeta, formatDateTime, percent, subjectColor, truncate } from "@/lib/utils";
import type { UserRole } from "@/types";
import type { AssignmentListItem } from "@/lib/queries/assignments";

export function AssignmentCard({
  row,
  role,
  canManage,
  subjects,
}: {
  row: AssignmentListItem;
  role: UserRole;
  canManage: boolean;
  subjects: { id: string; name: string; code: string; class_id: string | null }[];
}) {
  const due = dueMeta(row.due_date);
  const status = ASSIGNMENT_STATUS_META[row.my_status];
  const summary = row.progress_summary;
  const completion = percent(summary.completed, summary.total);
  const color = subjectColor(row.subject?.color);

  return (
    <article className="group relative flex gap-4 border-b border-line/70 px-4 py-4 transition last:border-0 hover:bg-surface-muted sm:px-5">
      <div
        className="mt-0.5 flex size-10 shrink-0 items-center justify-center border-2 border-ink"
        style={{ backgroundColor: `${color}16`, color: "#111111" }}
      >
        <BookOpen className="size-5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/assignments/${row.id}`} className="group/link inline-flex min-w-0 items-center gap-2">
              <h3 className="truncate text-[15px] font-semibold text-ink transition group-hover/link:underline group-hover/link:underline-offset-4">
                {row.title}
              </h3>
              {row.my_status === "completed" && role === "student" ? (
                <Badge tone="success">เสร็จแล้ว</Badge>
              ) : null}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
              <span className="font-semibold text-ink">
                {row.subject?.code ?? "—"}
              </span>
              <span className="text-line">•</span>
              <span>{row.subject?.name ?? "ไม่ระบุวิชา"}</span>
              <span className="text-line">•</span>
              <span className="inline-flex items-center gap-1">
                <Users className="size-3" />
                {row.class?.name ?? "—"}
              </span>
              {row.creator ? (
                <>
                  <span className="text-line">•</span>
                  <span>โดย {row.creator.full_name}</span>
                </>
              ) : null}
            </div>
          </div>

          {canManage ? <AssignmentActions assignment={row} subjects={subjects} /> : null}
        </div>

        {row.description ? (
          <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-muted">{truncate(row.description, 160)}</p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-semibold ${
              due.tone === "danger"
                ? "border-coral/50 bg-coral-soft text-rose-700"
                : due.tone === "warning"
                  ? "border-ink/20 bg-brand-soft text-ink"
                  : "border-line bg-surface-muted text-ink-soft"
            }`}
          >
            <CalendarClock className="size-3.5" />
            {formatDateTime(row.due_date)}
            <span className="opacity-60">· {due.label}</span>
          </span>

          {role === "student" ? (
            <StatusControl assignmentId={row.id} current={row.my_status} />
          ) : (
            <div className="flex min-w-[170px] flex-1 items-center gap-2 sm:max-w-[240px]">
              <Progress value={completion} tone={completion >= 80 ? "emerald" : completion >= 40 ? "sky" : "amber"} />
              <span className="shrink-0 text-[11px] font-semibold text-ink-soft">
                {summary.completed}/{summary.total} คน
              </span>
            </div>
          )}

          {role !== "student" ? (
            <span className="ml-auto text-[11px] text-muted">
              สถานะโดยรวม:{" "}
              <span className="font-semibold text-ink-soft">{status.label}</span>
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
