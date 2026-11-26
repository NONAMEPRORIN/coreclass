"use client";

import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { MemberForm } from "@/components/members/member-form";
import { deleteMemberData, toggleMemberStatus } from "@/lib/actions/members";

export function MemberActions({
  member,
  classes,
}: {
  member: { id: string; full_name: string; role: string; status: string; class_id: string | null };
  classes: { id: string; name: string }[];
}) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <div className="[&_button]:!gap-0 [&_button]:!px-0">
        <MemberForm member={member} classes={classes} triggerLabel="แก้ไขสมาชิก" variant="ghost" size="icon" iconOnly />
      </div>
      <ActionButton
        action={toggleMemberStatus}
        payload={{ id: member.id }}
        confirmTitle={member.status === "active" ? "ปิดใช้งานบัญชี" : "เปิดใช้งานบัญชี"}
        confirmDescription={`ต้องการ${member.status === "active" ? "ปิด" : "เปิด"}ใช้งานบัญชีของ ${member.full_name} หรือไม่`}
        confirmLabel={member.status === "active" ? "ปิดใช้งาน" : "เปิดใช้งาน"}
        variant="ghost"
        size="icon"
        className={member.status === "active" ? "text-muted hover:bg-amber-50 hover:text-amber-600" : "text-muted hover:bg-emerald-50 hover:text-emerald-600"}
        icon={member.status === "active" ? <Ban className="size-4" /> : <CheckCircle2 className="size-4" />}
      >
        <span className="sr-only">เปลี่ยนสถานะ</span>
      </ActionButton>
      <ActionButton
        action={deleteMemberData}
        payload={{ id: member.id }}
        confirmTitle="ลบบัญชีสมาชิก"
        confirmDescription={`ลบบัญชีของ ${member.full_name} อย่างถาวรหรือไม่? ข้อมูลงานและความคืบหน้าจะถูกลบด้วย`}
        confirmLabel="ลบบัญชี"
        variant="ghost"
        size="icon"
        className="text-muted hover:bg-rose-50 hover:text-rose-600"
        icon={<Trash2 className="size-4" />}
      >
        <span className="sr-only">ลบ</span>
      </ActionButton>
    </div>
  );
}
