import Link from "next/link";
import { ClipboardList, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { SubjectActions } from "@/components/subjects/subject-actions";
import { canManageSubject } from "@/lib/permissions";
import { subjectColor } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";
import type { SubjectRow } from "@/types";

export function SubjectCard({
  subject,
  user,
  classes,
  teachers,
}: {
  subject: SubjectRow;
  user: SessionUser;
  classes: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
}) {
  const canManage = canManageSubject(user, subject);

  return (
    <div className="group relative overflow-hidden border-[3px] border-ink bg-surface transition hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#111111]">
      <div className="h-1.5 w-full border-b border-ink" style={{ backgroundColor: subjectColor(subject.color) }} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <span
            className="flex size-10 items-center justify-center border-2 border-ink text-[11px] font-bold"
            style={{ backgroundColor: `${subjectColor(subject.color)}18`, color: "#111111" }}
          >
            {subject.code.slice(0, 4)}
          </span>
          {canManage ? <SubjectActions subject={subject} classes={classes} teachers={teachers} isAdmin={user.role === "admin"} /> : null}
        </div>

        <Link href={`/subjects/${subject.id}`} className="mt-3 block">
          <h3 className="truncate text-[15px] font-semibold text-ink transition group-hover:underline group-hover:underline-offset-4">{subject.name}</h3>
          <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-muted">{subject.description || "ยังไม่มีคำอธิบายรายวิชา"}</p>
        </Link>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <div className="flex min-w-0 items-center gap-2">
            {subject.teacher ? (
              <>
                <Avatar name={subject.teacher.full_name} src={subject.teacher.avatar_url} size="xs" />
                <span className="truncate text-xs font-medium text-ink-soft">{subject.teacher.full_name}</span>
              </>
            ) : (
              <Badge tone="warning">ยังไม่กำหนดครู</Badge>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" />
              {subject.class?.name ?? "-"}
            </span>
            <span className="inline-flex items-center gap-1">
              <ClipboardList className="size-3.5" />
              {subject.assignment_count}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
