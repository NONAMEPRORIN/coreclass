"use client";

import { Trash2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { SubjectForm } from "@/components/subjects/subject-form";
import { deleteSubject } from "@/lib/actions/subjects";

export function SubjectActions({
  subject,
  classes,
  teachers,
  isAdmin,
}: {
  subject: {
    id: string;
    name: string;
    code: string;
    description: string | null;
    class_id: string | null;
    teacher_id: string | null;
    color: string;
  };
  classes: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
  isAdmin: boolean;
}) {
  return (
    <div className="flex items-center gap-0.5">
      <div className="[&_button]:!gap-0 [&_button]:!px-0">
        <SubjectForm
          classes={classes}
          teachers={teachers}
          subject={subject}
          isAdmin={isAdmin}
          triggerLabel="แก้ไขวิชา"
          variant="ghost"
          size="icon"
          iconOnly
        />
      </div>
      <ActionButton
        action={deleteSubject}
        payload={{ id: subject.id }}
        confirmTitle="ยืนยันการลบวิชา"
        confirmDescription={`ลบวิชา ${subject.name} (${subject.code}) ออกจากระบบหรือไม่`}
        confirmLabel="ลบวิชา"
        variant="ghost"
        size="icon"
        className="text-muted hover:bg-rose-50 hover:text-rose-600"
        icon={<Trash2 className="size-4" />}
        successMessage="ลบวิชาเรียบร้อยแล้ว"
        title="ลบวิชา"
      >
        <span className="sr-only">ลบวิชา</span>
      </ActionButton>
    </div>
  );
}
