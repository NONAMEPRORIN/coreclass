"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, TriangleAlert } from "lucide-react";
import { signUp } from "@/lib/actions/auth";
import type { ActionResult } from "@/types";

const INPUT =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm shadow-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(signUp, null);
  const [showPassword, setShowPassword] = useState(false);

  if (state?.ok) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center animate-fade-up">
        <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
        <h2 className="mt-3 text-lg font-bold text-ink">สมัครสมาชิกสำเร็จ</h2>
        <p className="mt-1.5 text-sm text-emerald-800">{state.message}</p>
        <Link
          href="/login"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-brand"
        >
          ไปหน้าเข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <h2 className="text-2xl font-bold tracking-tight text-ink">สมัครสมาชิก</h2>
      <p className="mt-1.5 text-sm text-muted">สร้างบัญชีนักเรียนเพื่อเริ่มติดตามงานและตารางเรียน</p>

      <div className="mt-5 rounded-xl border border-indigo-200 bg-brand-soft/60 p-3 text-xs leading-5 text-indigo-800">
        บัญชีที่สมัครผ่านหน้านี้จะเป็น <strong>นักเรียน</strong> โดยอัตโนมัติ
        หากต้องการบัญชีครูหรือผู้ดูแลระบบ กรุณาติดต่อผู้ดูแลสถานศึกษา
      </div>

      {state && !state.ok ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="full_name" className="text-[13px] font-semibold text-ink-soft">
            ชื่อ-นามสกุล
          </label>
          <input id="full_name" name="full_name" required placeholder="เช่น สมชาย ใจดี" className={INPUT} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-[13px] font-semibold text-ink-soft">
            อีเมล
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@school.ac.th" className={INPUT} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-[13px] font-semibold text-ink-soft">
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
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:bg-canvas"
                aria-label="แสดงรหัสผ่าน"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="confirm_password" className="text-[13px] font-semibold text-ink-soft">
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

        <button
          type="submit"
          disabled={pending}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-brand transition hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? "กำลังสร้างบัญชี…" : "สร้างบัญชี"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        มีบัญชีอยู่แล้ว?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
