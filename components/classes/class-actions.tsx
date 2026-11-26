"use client";

import { Trash2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { ClassForm } from "@/components/classes/class-form";
import { deleteClass } from "@/lib/actions/classes";

export function ClassActions({
  room,
  teachers,
}: {
  room: {
    id: string;
    name: string;
    grade_level: string;
    room: string | null;
    description: string | null;
    homeroom_teacher_id: string | null;
  };
  teachers: { id: string; full_name: string }[];
}) {
  return (
    <div className="flex items-center gap-0.5">
      <div className="[&_button]:!gap-0 [&_button]:!px-0">
        <ClassForm teachers={teachers} room={room} triggerLabel="แก้ไขห้องเรียน" variant="ghost" size="icon" iconOnly />
      </div>
      <ActionButton
        action={deleteClass}
        payload={{ id: room.id }}
        confirmTitle="ยืนยันการลบห้องเรียน"
        confirmDescription={`ลบห้องเรียน ${room.name} หรือไม่? ระบบจะไม่อนุญาตหากยังมีสมาชิกหรืองานอยู่ในห้อง`}
        confirmLabel="ลบห้องเรียน"
        variant="ghost"
        size="icon"
        className="text-muted hover:bg-rose-50 hover:text-rose-600"
        icon={<Trash2 className="size-4" />}
        successMessage="ลบห้องเรียนเรียบร้อยแล้ว"
      >
        <span className="sr-only">ลบห้องเรียน</span>
      </ActionButton>
    </div>
  );
}
