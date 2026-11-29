"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, TriangleAlert } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { signUp } from "@/lib/actions/auth";
import type { RegistrationClassOption } from "@/lib/queries/registrations";
import type { ActionResult } from "@/types";

const INPUT =
  "h-11 w-full rounded-md border-2 border-ink/50 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-muted/65 hover:border-ink focus:border-ink focus:ring-2 focus:ring-brand";

export function RegisterForm({ classes }: { classes: RegistrationClassOption[] }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(signUp, null);
  const [showPassword, setShowPassword] = useState(false);

  if (state?.ok) {
    return (
      <div className="animate-fade-up border-[3px] border-ink bg-white p-6 text-center shadow-[6px_6px_0_#111111]">
        <span className="mx-auto flex size-11 items-center justify-center border-2 border-ink bg-brand">
          <CheckCircle2 className="size-5 text-ink" />
        </span>
        <h2 className="mt-3 text-xl font-bold text-ink">สมัครสมาชิกสำเร็จ</h2>
        <p className="mt-1.5 text-[13px] leading-6 text-muted">{state.message}</p>
        <Link href="/login" className={buttonStyles({ className: "mt-5" })}>
          ไปหน้าเข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-up border-[3px] border-ink bg-white p-6 shadow-[6px_6px_0_#111111] sm:p-7">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Student registration</p>
      <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-ink">สมัครสมาชิก</h2>
      <p className="mt-1.5 text-[13px] leading-5 text-muted">สร้างบัญชีนักเรียนเพื่อเริ่มติดตามงานและตารางเรียน</p>

      <div className="mt-5 border-l-[3px] border-ink bg-brand-soft p-3 text-[11.5px] leading-5 text-ink">
        บัญชีที่สมัครผ่านหน้านี้จะเป็น <strong>นักเรียน</strong> โดยอัตโนมัติ
        หากต้องการบัญชีครูหรือผู้ดูแลระบบ กรุณาติดต่อผู้ดูแลสถานศึกษา
      </div>

      {state && !state.ok ? (
        <div className="mt-4 flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-[12px] text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="full_name" className="text-xs font-bold text-ink">
            ชื่อ-นามสกุล
          </label>
          <input id="full_name" name="full_name" required placeholder="เช่น สมชาย ใจดี" className={INPUT} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-bold text-ink">
            อีเมล
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@school.ac.th" className={INPUT} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="class_id" className="text-xs font-bold text-ink">
            ห้องเรียนที่ต้องการ
          </label>
          <select id="class_id" name="class_id" defaultValue="" className={INPUT}>
            <option value="">ยังไม่ระบุ (ให้ผู้ดูแลจัดห้องให้)</option>
            {classes.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
                {room.grade_level ? ` · ${room.grade_level}` : ""}
              </option>
            ))}
          </select>
          <p className="text-[11px] leading-5 text-muted">
            หากเลือกห้อง ครูประจำชั้นของห้องนั้นจะได้รับแจ้งเตือนเพื่อตรวจสอบคำขอ
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-bold text-ink">
              รหัสผ่าน
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                placeholder="อย่างน้อย 8 ตัวอักษร"
                className={`${INPUT} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-transparent p-1.5 text-muted hover:border-ink/20 hover:bg-surface-muted"
                aria-label="แสดงรหัสผ่าน"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="confirm_password" className="text-xs font-bold text-ink">
              ยืนยันรหัสผ่าน
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              placeholder="กรอกรหัสผ่านอีกครั้ง"
              className={INPUT}
            />
          </div>
        </div>

        <p className="text-xs leading-5 text-muted">
          รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร และประกอบด้วยตัวอักษรกับตัวเลข
        </p>

        <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full" })}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? "กำลังสร้างบัญชี…" : "สร้างบัญชี"}
        </button>
      </form>

      <p className="mt-5 border-t border-line pt-4 text-center text-[12px] text-muted">
        มีบัญชีอยู่แล้ว?{" "}
        <Link href="/login" className="font-bold text-ink underline underline-offset-4">
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
