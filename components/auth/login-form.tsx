"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole, Mail, TriangleAlert } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { signIn } from "@/lib/actions/auth";
import type { ActionResult } from "@/types";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(signIn, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="animate-fade-up border-[3px] border-ink bg-white p-6 shadow-[6px_6px_0_#111111] sm:p-7">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Member access</p>
      <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-ink">ยินดีต้อนรับกลับมา</h2>
      <p className="mt-1.5 text-[13px] leading-5 text-muted">เข้าสู่ระบบเพื่อดูงานและความคืบหน้าของคุณ</p>

      {initialError === "inactive" ? (
        <div className="mt-5 flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-[12px] text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ
        </div>
      ) : null}

      {state && !state.ok ? (
        <div className="mt-5 flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-[12px] text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-bold text-ink">
            อีเมล
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@school.ac.th"
              className="h-11 w-full rounded-md border-2 border-ink/50 bg-white pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/65 hover:border-ink focus:border-ink focus:ring-2 focus:ring-brand"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-bold text-ink">
            รหัสผ่าน
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-md border-2 border-ink/50 bg-white pl-10 pr-10 text-sm text-ink outline-none transition placeholder:text-muted/65 hover:border-ink focus:border-ink focus:ring-2 focus:ring-brand"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-transparent p-1.5 text-muted transition hover:border-ink/20 hover:bg-surface-muted hover:text-ink"
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className={buttonStyles({ className: "w-full" })}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
        </button>
      </form>

      <p className="mt-5 border-t border-line pt-4 text-center text-[12px] text-muted">
        ยังไม่มีบัญชี?{" "}
        <Link href="/register" className="font-bold text-ink underline underline-offset-4">
          สมัครสมาชิก
        </Link>
      </p>
    </div>
  );
}
