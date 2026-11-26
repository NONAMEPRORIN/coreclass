"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Save, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { changePassword, saveProfile } from "@/lib/actions/profile";
import type { ActionResult } from "@/types";

export function ProfileForm({
  profile,
}: {
  profile: { full_name: string; avatar_url: string | null; email: string };
}) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveProfile, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกโปรไฟล์แล้ว");
      router.refresh();
    } else if (state && !state.ok) toast.error(state.message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <Field label="ชื่อ-นามสกุล" htmlFor="full_name" required error={state && !state.ok ? state.fieldErrors?.full_name : undefined}>
        <Input id="full_name" name="full_name" defaultValue={profile.full_name} required />
      </Field>

      <Field label="อีเมล" htmlFor="email" hint="อีเมลใช้สำหรับเข้าสู่ระบบ ไม่สามารถแก้ไขได้">
        <Input id="email" defaultValue={profile.email} disabled />
      </Field>

      <Field
        label="ลิงก์รูปโปรไฟล์"
        htmlFor="avatar_url"
        hint="ใส่ URL รูปภาพ (http/https) หากต้องการแสดงรูปจริง"
        error={state && !state.ok ? state.fieldErrors?.avatar_url : undefined}
      >
        <Input id="avatar_url" name="avatar_url" type="url" defaultValue={profile.avatar_url ?? ""} placeholder="https://…" />
      </Field>

      {state && !state.ok ? (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        {pending ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(changePassword, null);
  const toast = useToast();

  useEffect(() => {
    if (state?.ok) toast.success(state.message ?? "เปลี่ยนรหัสผ่านแล้ว");
    else if (state && !state.ok) toast.error(state.message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <Field label="รหัสผ่านปัจจุบัน" htmlFor="current_password" required>
        <Input id="current_password" name="current_password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="รหัสผ่านใหม่" htmlFor="new_password" required hint="อย่างน้อย 8 ตัวอักษร มีตัวอักษรและตัวเลข">
          <Input id="new_password" name="new_password" type="password" autoComplete="new-password" required />
        </Field>
        <Field label="ยืนยันรหัสผ่านใหม่" htmlFor="confirm_password" required>
          <Input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" required />
        </Field>
      </div>

      {state && !state.ok ? (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      ) : null}

      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
        {pending ? "กำลังเปลี่ยน…" : "เปลี่ยนรหัสผ่าน"}
      </Button>
    </form>
  );
}

export function SignOutButton({ action }: { action: () => Promise<void> }) {
  const [pending, setPending] = useState(false);
  return (
    <form action={action}>
      <Button
        type="submit"
        variant="danger"
        disabled={pending}
        onClick={() => setPending(true)}
        className="w-full sm:w-auto"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        ออกจากระบบ
      </Button>
    </form>
  );
}
