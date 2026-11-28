"use client";

import Link from "next/link";
import { Eye, Trash2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { AssignmentForm } from "@/components/assignments/assignment-form";
import { deleteAssignment } from "@/lib/actions/assignments";

export function AssignmentActions({
  assignment,
  subjects,
}: {
  assignment: {
    id: string;
    title: string;
    description: string | null;
    subject_id: string;
    due_date: string;
  };
  subjects: { id: string; name: string; code: string; class_id: string | null }[];
}) {
  return (
    <div className="flex items-center gap-0.5">
      <Link
        href={`/assignments/${assignment.id}`}
        className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-brand-soft hover:text-ink"
        aria-label="ดูรายละเอียด"
        title="ดูรายละเอียด"
      >
        <Eye className="size-4" />
      </Link>
      <div className="[&_button]:!gap-0 [&_button]:!px-0 [&_button]:size-9">
        <AssignmentForm
          subjects={subjects}
          assignment={assignment}
          triggerLabel="แก้ไขงาน"
          variant="ghost"
          size="icon"
          iconOnly
        />
      </div>
      <ActionButton
        action={deleteAssignment}
        payload={{ id: assignment.id }}
        confirmTitle="ยืนยันการลบงาน"
        confirmDescription={`งาน "${assignment.title}" และความคืบหน้าของนักเรียนทั้งหมดจะถูกลบอย่างถาวร`}
        confirmLabel="ลบงาน"
        variant="ghost"
        size="icon"
        className="text-muted hover:bg-rose-50 hover:text-rose-600"
        icon={<Trash2 className="size-4" />}
        successMessage="ลบงานเรียบร้อยแล้ว"
        title="ลบงาน"
      >
        <span className="sr-only">ลบงาน</span>
      </ActionButton>
    </div>
  );
}

