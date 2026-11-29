"use client";

import { useActionState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { Input, Field } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { searchStudentById, verifyStudentQr } from "@/lib/actions/student-identity";
import type { ActionResult } from "@/types";

function value(row: Record<string, unknown> | undefined, keys: string[]) {
  if (!row) return "";
  for (const key of keys) {
    const entry = row[key];
    if (typeof entry === "string" || typeof entry === "number") return String(entry);
  }
  return "";
}

function StudentResult({ row }: { row: Record<string, unknown> }) {
  const name = value(row, ["full_name", "student_name", "name"]);
  const studentId = value(row, ["student_id", "student_no", "code"]);
  const className = value(row, ["class_name", "class", "room"]);
  return (
    <div className="rounded-md border-2 border-ink bg-brand-soft px-3 py-2 text-xs text-ink">
      {name ? <p className="text-sm font-bold">{name}</p> : null}
      {studentId ? <p>รหัสนักเรียน: {studentId}</p> : null}
      {className ? <p>ห้องเรียน: {className}</p> : null}
      {!name && !studentId ? <p>พบข้อมูลผู้ถือบัตร แต่ไม่มีข้อมูลที่แสดงได้</p> : null}
    </div>
  );
}

export function StudentSearchForm() {
  const [state, formAction] = useActionState<ActionResult<Record<string, unknown>> | null, FormData>(searchStudentById, null);
  return (
    <form action={formAction} className="space-y-3">
      <Field label="รหัสนักเรียน" htmlFor="search-student-id" required>
        <Input id="search-student-id" name="student_id" placeholder="เช่น 26001001" required />
      </Field>
      <SubmitButton pendingText="กำลังค้นหา…">
        <Search className="size-4" /> ค้นหา
      </SubmitButton>
      {state && !state.ok ? <p className="text-xs font-medium text-rose-700">{state.message}</p> : null}
      {state?.ok && state.data ? <StudentResult row={state.data} /> : null}
    </form>
  );
}

export function StudentVerifyForm() {
  const [state, formAction] = useActionState<ActionResult<Record<string, unknown>> | null, FormData>(verifyStudentQr, null);
  return (
    <form action={formAction} className="space-y-3">
      <Field label="Token จาก QR" htmlFor="verify-token" required>
        <Input id="verify-token" name="token" placeholder="วางข้อความจาก QR" required />
      </Field>
      <SubmitButton pendingText="กำลังตรวจสอบ…">
        <ShieldCheck className="size-4" /> ตรวจสอบ QR
      </SubmitButton>
      {state && !state.ok ? <p className="text-xs font-medium text-rose-700">{state.message}</p> : null}
      {state?.ok && state.data ? <StudentResult row={state.data} /> : null}
    </form>
  );
}